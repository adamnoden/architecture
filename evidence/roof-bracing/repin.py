import argparse
import hashlib
import json
from pathlib import Path
import subprocess

account = Path('project/ccr/studies/source-coverage.json')
working = Path('project/ccr/studies/working-house-comparison.json')
adapter = Path('compiler/reference-house/current-design/structural-interfaces.ts')
legacy = Path('project/str/studies/current-house-roof-bracing.py')
result = legacy.with_name('roof_bracing_result.py')
methods = tuple(legacy.with_name(name) for name in (
    'current-house-roof-route.py', 'current-house-roof-stiffness.py',
    'current-house-membrane-reactions.py',
))
documents = (
    working, Path('project/ias/studies/removable-study-bay/request.json'),
    *(Path('project/had/studies/plant-exchange-operation') / (name+'.document.json')
      for name in ('existing', 'wider', 'failing')),
    *(Path('project/rwt/studies/failure-replay') / (name+'.json')
      for name in ('existing', 'higher-rims', 'low-rims')),
)
discipline = 'str-conditional-interface'


def git(*args):
    return subprocess.check_output(['git', *args])


def original(path):
    return git('show', 'HEAD:' + path.as_posix())


def git_blob(path):
    return git('hash-object', path.as_posix()).decode().strip()


def replace_once(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f'Expected unambiguous source record: {before}')
    return text.replace(before, after, 1)


def sources():
    for path in (legacy, legacy.with_name('current-house-coupled-arches.py'),
                 legacy.with_name('current-house-rafter-service.py'),
                 *(p.with_suffix('.json') for p in methods)):
        if path.read_bytes() != original(path):
            raise ValueError(f'The original source or numerical receipt changed: {path}')
    baseline = original(account).decode()
    original_blobs = json.loads(baseline)['gitBlobs']
    replacement = baseline
    for path in (*methods, adapter):
        key = path.as_posix()
        replacement = replace_once(replacement, f'"{key}": "{original_blobs[key]}"', f'"{key}": "{git_blob(path)}"')
    add_after = methods[2].as_posix()
    replacement = replace_once(replacement, f'        "{add_after}",',
                               f'        "{add_after}",\n        "{result}",')
    anchor = f'    "{add_after}": "{git_blob(methods[2])}",'
    replacement = replace_once(replacement, anchor, f'{anchor}\n    "{result}": "{git_blob(result)}",')
    account.write_text(replacement)
    for path in (*methods, result, adapter):
        print(path, git_blob(path))


def plan_documents(fresh_path, output):
    canonical = json.loads(fresh_path.read_text())
    for path in documents:
        old_text = original(path).decode()
        old = json.loads(old_text)
        if old['design'] != canonical['design'] or path.read_text() != old_text:
            raise ValueError(f'Unexpected source design or present saved file at {path}')
        text = old_text
        for key, member in (('disciplines', discipline), ('implementations', adapter.as_posix())):
            before = old['bindings'][key][member]
            after = canonical['bindings'][key][member]
            if before == after:
                raise ValueError(f'Missing expected new identity for {member}')
            text = replace_once(text, f'"{member}": "{before}"', f'"{member}": "{after}"')
        proposed = json.loads(text)
        if proposed['bindings'] != canonical['bindings'] or proposed['stages'] != old['stages']:
            raise ValueError(f'Unexpected additional binding or stage change at {path}')
        staged_file = output / path
        staged_file.parent.mkdir(parents=True, exist_ok=True)
        staged_file.write_text(text)
        print(f'{path}  {hashlib.sha256(text.encode()).hexdigest()}')


def apply_documents(output):
    updates = [(path, (output / path).read_bytes()) for path in documents]
    for path, _ in updates:
        if path.read_bytes() != original(path):
            raise ValueError(f'Saved file changed since validation: {path}')
    old_blob = json.loads(original(account))['gitBlobs'][working.as_posix()]
    working_bytes = dict(updates)[working]
    new_blob = hashlib.sha1(b'blob ' + str(len(working_bytes)).encode() + b'\0' + working_bytes).hexdigest()
    text = replace_once(account.read_text(), f'"{working}": "{old_blob}"', f'"{working}": "{new_blob}"')
    for path, replacement in updates:
        path.write_bytes(replacement)
    account.write_text(text)


parser = argparse.ArgumentParser()
parser.add_argument('action', choices=('sources', 'plan-documents', 'apply-documents'))
parser.add_argument('--fresh', type=Path)
parser.add_argument('--output', type=Path)
args = parser.parse_args()
if args.action == 'sources':
    sources()
elif args.action == 'plan-documents':
    plan_documents(args.fresh, args.output)
else:
    apply_documents(args.output)
