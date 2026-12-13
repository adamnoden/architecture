from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess


def original(path):
    return subprocess.check_output(['git', 'show', 'HEAD:' + path.as_posix()])


def exact_mutation(path, update):
    previous = json.loads(original(path))
    after = json.loads(path.read_bytes())
    expected = deepcopy(previous)
    update(expected, after)
    assert expected == after, f'Unexpected non-provenance delta in {path}'
    print(path)


def bind_digest(expected, after):
    before = expected['source']['savedDocumentDigest']
    observed = after['source']['savedDocumentDigest']
    assert before != observed
    expected['source']['savedDocumentDigest'] = observed


def bind_receipt(expected, after):
    path = Path('project/ccr/studies/working-house-comparison.json')
    key = path.as_posix()
    observed = sha256(path.read_bytes()).hexdigest()
    assert expected['inputs'][key] == sha256(original(path)).hexdigest()
    assert expected['inputs'][key] != observed
    expected['inputs'][key] = observed


def bind_replays(expected, after):
    path = Path('project/ccr/studies/working-house-comparison.json')
    observed = sha256(path.read_bytes()).hexdigest()
    after_cases = {row['liftMm']: row for row in after['cases']}
    assert set(after_cases) == {10, 12, 16}
    for row in expected['cases']:
        new = after_cases[row['liftMm']]
        assert row['sourceFileSha256'] == sha256(original(path)).hexdigest()
        row['sourceFileSha256'] = observed
        assert row['documentDigest'] != new['documentDigest']
        row['documentDigest'] = new['documentDigest']
        new_digests = {entry['stage']: entry['resultDigest'] for entry in new['manifest']}
        for stage in row['manifest']:
            if stage['stage'] in ('plans', 'distributedFloor'):
                stage['resultDigest'] = new_digests[stage['stage']]


for name in ('whole-cut', 'lining'):
    exact_mutation(Path(f'project/ias/studies/first-lighting-{name}.results.json'), bind_digest)
detail = Path('publication/specimens/drawing-offensive/detail')
exact_mutation(detail / 'source-receipt.json', bind_receipt)
exact_mutation(detail / 'sw200-replays.json', bind_replays)
witness = Path('project/ccr/studies/retained-component-contact.svg')
identity = rb' data-case="[0-9a-f]{64}"'
previous = original(witness)
updated = witness.read_bytes()
assert len(re.findall(identity, previous)) == len(re.findall(identity, updated)) == 1
assert re.sub(identity, b'', previous) == re.sub(identity, b'', updated)
print(witness)
