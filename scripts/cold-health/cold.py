"""Non-gating cold observations. No output of one worker is input to another."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'affected-proof'))
import provider
from pilot import git, need, output, sha

WORKFLOW = '.github/workflows/shadow-cold-health.yml'
ROLES = ('health-core', 'health-rh', 'ordinary-oracle')
RH = 'npm run test:rh-c1'
# #1913 actual Node spec name/status multiset, including the 20 suite labels.
ROSTER = '59302005550fbac86e98c0013561892305e9306c11adefd6475f16dce25fa0cd'
ALL_NAMES = '98865a1e14f41bdfc626c8a92f9e94da612dacf5f07a6627d90b9ce42471759d'
FILES = '92fdbf5755031ec36e8c0f9a6a4e5de5460cac94df6b3588bb3ff278bc7b7fb6'
PINS = {
    'package.json': 'e26920dd2c4f54ee65ecbf5ccaae62c29bc31064',
    'package-lock.json': '26468c355e680d8b25d5e8047813014225976ab4',
    '.github/workflows/validate-pr.yml': 'c58a1674a980d20f34cf3c0c34dd7f3e7c185c47',
    'scripts/validate-workflows.test.mjs': 'e4b313b164a553ad882517bc9f4f0518364dcc50',
}
PROJECTIONS = ('STATUS.md', 'project/workstream-codes.md', 'project/control/graph.md',
               'docs/project/graph-source.ts', 'docs/project/dependency-graph.md')
ABSENT = ('NODE_OPTIONS STR_FLOOR_NATIVE_WORKERS STR_FINITE_MEMORY_TRACE STR_GROUND_POCKET_SAVED_CAPTURE '
          'PLANT_EXCHANGE_EVIDENCE_DIR STR_FINITE_CONTOUR_SAVED_PROBE STR_GROUND_POCKET_NATIVE '
          'STR_LOWER_MASONRY_NATIVE STR_WET_BEAM_END_NATIVE NODE_TEST_CONTEXT NODE_V8_COVERAGE').split()


def source(base, head, merge, branch, pr, run, attempt):
    need(all(provider.valid_sha(x) for x in (base, head, merge)) and
         all(provider.posid(x) for x in (pr, run, attempt)), 'invalid source tuple')
    need(git('rev-parse', 'HEAD') == merge and git('show', '-s', '--format=%P', merge) == base+' '+head
         and git('merge-base', base, head) == base and git('rev-parse', head+'^{tree}') ==
         git('rev-parse', merge+'^{tree}') == git('write-tree'), 'wrong merge, parents or tree')
    for path, oid in PINS.items():
        need(git('hash-object', path) == oid, 'unreviewed dependency or protected workflow')
    return dict(base=base, head=head, merge=merge, tree=git('write-tree'), branch=branch,
                pr=pr, run=run, attempt=attempt, workflow=git('rev-parse', merge+':'+WORKFLOW))


def event():
    e = os.environ
    data = provider.strict_json(Path(e['GITHUB_EVENT_PATH']).read_bytes())
    p = data['pull_request']
    repo = 'adamnoden/architecture'
    for r in (data['repository'], p['base']['repo'], p['head']['repo']):
        need(r['id'] == 1400806405 and r['full_name'] == repo, 'foreign source')
    need(e['GITHUB_EVENT_NAME'] == 'pull_request' and p['base']['ref'] == 'main' and
         e['GITHUB_REF'] == f"refs/pull/{p['number']}/merge" and e['GITHUB_SHA'] == e['GITHUB_WORKFLOW_SHA']
         and e['GITHUB_WORKFLOW_REF'] == repo+'/'+WORKFLOW+'@'+e['GITHUB_REF'], 'wrong event')
    return source(p['base']['sha'], p['head']['sha'], e['GITHUB_SHA'], p['head']['ref'],
                  p['number'], int(e['GITHUB_RUN_ID']), int(e['GITHUB_RUN_ATTEMPT']))


def plan():
    script = """import {planHealth} from './scripts/ci-health-cold-fanout.mjs';
    import {readFileSync} from 'node:fs';
    console.log(JSON.stringify(planHealth(readFileSync('package.json')).roles))"""
    roles = json.loads(output('node', '--input-type=module', '-e', script))
    return {k: [x['command'] for x in roles[k]] for k in ROLES}


def tracked(tree):
    need(git('rev-parse', 'HEAD^{tree}') == tree == git('write-tree') and
         all(s.startswith('H ') for s in git('ls-files', '-v', '-z').split('\0') if s)
         and not git('status', '--porcelain', '--untracked-files=no'), 'tracked checkout drift')
    rows = git('ls-files', '-s').splitlines()
    tests = [r for r in rows if re.search(r'\tcompiler/reference-house/[^/]+\.test\.ts$', r)]
    need(len(tests) == 262 and sha(('\n'.join(tests)+'\n').encode()) == FILES, 'RH inventory drift')
    need(sorted(str(p) for p in Path('compiler/reference-house').glob('*.test.ts')) ==
         [r.split('\t')[1] for r in tests], 'untracked RH test')
    return rows


def file_hash(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def inventory(rows):
    # No traversal of links. Bind ignored and untracked paths without publishing their names.
    indexed = {}
    for r in rows:
        meta, path = r.split('\t', 1)
        mode, oid, stage = meta.split()
        need(stage == '0' and mode in ('100644', '100755'), 'unsupported entry')
        indexed[path] = (oid, mode)
    groups = {}
    for root, dirs, files in os.walk('.', onerror=lambda e: (_ for _ in ()).throw(e)):
        if root == '.':
            dirs.remove('.git')
        for f in dirs + files:
            p = Path(root)/f
            s = p.lstat()
            k = str(p)
            if stat.S_ISLNK(s.st_mode):
                digest = sha(os.fsencode(os.readlink(p)))
            elif stat.S_ISDIR(s.st_mode):
                digest = None
            else:
                need(stat.S_ISREG(s.st_mode), 'special file in workspace')
                if k in indexed:
                    raw = p.read_bytes()
                    oid = hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()
                    need(indexed.pop(k) == (oid, oct(s.st_mode)[2:]) and s.st_nlink == 1, 'source drift')
                    continue
                digest = file_hash(p)
            group = ('preview' if k.startswith('.vitepress/dist/') else
                     'browser' if k.startswith('node_modules/.cache/ovids-house/homepage-proof/') else
                     'cache' if k.startswith('node_modules/.cache/') else
                     'installed' if k.startswith('node_modules/') else 'other')
            groups.setdefault(group, []).append((k, s.st_mode, s.st_nlink, digest))
    need(not indexed, 'missing tracked bytes')
    return {k: [len(v), sha(json.dumps(sorted(v)).encode())] for k,v in groups.items()}


def snapshot(tree):
    root = Path.cwd()
    need((root/'.git').is_dir() and not (root/'.git').is_symlink()
         and Path(git('rev-parse','--absolute-git-dir')) == root/'.git'
         and git('rev-parse','--is-shallow-repository') == 'false', 'isolated full checkout required')
    for name in ('node_modules', '.vitepress/dist/index.html',
                 'node_modules/.cache/ovids-house/homepage-proof/review.json', *PROJECTIONS):
        path = root/name
        need(path.resolve(strict=True) == path, 'missing or external prelude path')
    return inventory(tracked(tree))


def runtime():
    e = os.environ
    need(e['RUNNER_ENVIRONMENT'] == 'github-hosted' and all(k not in e for k in ABSENT) and e['OPENBLAS_NUM_THREADS'] == e['OMP_NUM_THREADS'] == '1',
         'environment overrides')
    finite = e['STR_FINITE_SOLID_PYTHON']
    need(Path(finite) == Path(e['RUNNER_TEMP'])/'str-finite-joint/bin/python', 'foreign finite runtime')
    versions = output(finite, '-B', '-c', 'import numpy,scipy,skfem; print(numpy.__version__,scipy.__version__,skfem.__version__)')
    need(versions == '2.3.5 1.17.0 12.0.2' and sys.version_info[:2] == (3,12), 'runtime drift')
    node = output('node', '-v')
    need(node.startswith('v24.'), 'wrong Node')
    return dict(node=node, npm=output('npm', '-v'), python=sys.version, finite=versions,
                binaries=[file_hash(Path(shutil.which(k))) for k in ('node','npm','python','python3',finite)],
                image=e['ImageOS'], imageVersion=e['ImageVersion'],
                browser=output(str(Path(e['RUNNER_TEMP'])/'ground-support-browser/bin/python'),
                               '-B','-m','playwright','--version'))


def resource_state():
    # Whole visible cgroup, not per-process attribution or a proof of containment.
    group = Path('/sys/fs/cgroup')
    def read(name):
        p = group/name
        return p.read_text().strip() if p.is_file() else None
    return {k: read(k) for k in ('memory.events','memory.max','memory.peak','cpu.max','memory.current')}


def execute(command):
    argv = command.split()
    need(re.fullmatch(r'npm run [a-z0-9:-]+', command) or command in
         ('npx tsx scripts/validate-project-control.ts',
          'npx tsx scripts/validate-public-nomenclature.ts --source'), 'unexpected invocation')
    started = time.monotonic()
    peak = 0
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        p = subprocess.Popen(argv, stdout=out, stderr=err, stdin=subprocess.DEVNULL, start_new_session=True)
        try:
            while p.poll() is None:
                rss = 0
                for file in Path('/proc').glob('[0-9]*/stat'):
                    try:
                        fields = file.read_text().rsplit(')',1)[1].split()
                        if int(fields[3]) == p.pid:
                            rss += int(fields[21])*os.sysconf('SC_PAGE_SIZE')
                    except (OSError, UnicodeError, IndexError, ValueError):
                        continue
                peak = max(peak, rss)
                need(time.monotonic()-started < 9000, 'role command timeout')
                try:
                    p.wait(timeout=.25 if peak else .01)
                except subprocess.TimeoutExpired:
                    pass
        finally:
            if p.poll() is None:
                os.killpg(p.pid, signal.SIGKILL)
                p.wait()
        seconds = time.monotonic()-started
        need(p.returncode == 0 and seconds < 9000 and max(out.tell(),err.tell()) < 8*1024*1024,
             'command failed, timed out or oversized: '+command)
        out.seek(0)
        err.seek(0)
        stdout, stderr = out.read(), err.read()
        print(command, round(seconds,3), peak, flush=True)
        # No environment, stderr text, or arbitrary command output in public artifacts.
        lines = [s for s in stdout.decode('utf8').splitlines()
                 if s.strip().startswith(('✔ ', '﹣ ')) or TOTAL.fullmatch(s.strip())]
        return dict(command=command, exit=0, seconds=seconds, peakSessionRSS=peak,
                    stdoutSHA256=sha(stdout), stderrSHA256=sha(stderr), rows=lines)


TOTAL = re.compile(r'ℹ (?:tests|suites|pass|fail|cancelled|skipped|todo) [0-9]+')


def outcomes(rows):
    names = [re.sub(r' \([\d.]+ms\)(?= # SKIP$|$)', '', s.strip())
             for s in rows if s.strip().startswith(('✔ ', '﹣ '))]
    return sorted(names)


def rh(rows):
    summary = [s.strip() for s in rows if TOTAL.fullmatch(s.strip())]
    need(summary == ['ℹ tests 1185','ℹ suites 20','ℹ pass 1180','ℹ fail 0','ℹ cancelled 0',
                     'ℹ skipped 5','ℹ todo 0'], 'RH summary drift')
    names = outcomes(rows)
    need(sha(('\n'.join(names)+'\n').encode()) == ROSTER, 'RH name or disposition drift')
    return names


def measure(role):
    need(role in ROLES and os.environ['GITHUB_JOB'] == role, 'role mismatch')
    start = time.monotonic()
    identity = event()
    tree = identity['tree']
    rt = runtime()
    commands = plan()[role]
    result = dict(schema=1, role=role, source=identity, runtime=rt, before=resource_state(),
                  boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                  parallelism=int(output('node','-p','require("os").availableParallelism()')),
                  projections={k:file_hash(Path(k)) for k in PROJECTIONS},
                  initial=snapshot(tree), commands=[], decision='FULL_COLD')
    for i, command in enumerate(commands):
        if i == 21:
            result['prefix'] = snapshot(tree)
        result['commands'].append(execute(command))
        tracked(tree)
    result['final'] = snapshot(tree)
    need(identity == event() and rt == runtime(), 'source/runtime drift')
    result.update(after=resource_state(), seconds=time.monotonic()-start)
    raw = json.dumps(result, ensure_ascii=False, allow_nan=False).encode()
    need(len(raw) < 8*1024*1024, 'oversized report')
    with (Path(os.environ['RUNNER_TEMP'])/'cold.json').open('xb') as f:
        f.write(raw)
    with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)), file=f)


def check_reports(reports, identity, commands):
    need(set(reports) == set(ROLES) and len({r['boot'] for r in reports.values()}) == 3,
         'missing roles or shared VM')
    serial = reports['ordinary-oracle']
    reference = {}
    costs = {}
    for role in reversed(ROLES):
        r = reports[role]
        need(provider.valid_digest(r['boot']) and provider.posid(r['parallelism'])
             and set(r['projections']) == set(PROJECTIONS)
             and all(provider.valid_digest(v) for v in r['projections'].values())
             and r['schema'] == 1 and r['decision'] == 'FULL_COLD' and r['source'] == identity
             and r['role'] == role and r['runtime'] == serial['runtime']
             and r['projections'] == serial['projections'], 'role, runtime, projections or source mismatch')
        need([c['command'] for c in r['commands']] == commands[role], 'omitted or reordered command')
        for row in r['commands']:
            name = row['command']
            need(type(row['exit']) is int and row['exit'] == 0 and 0 < row['seconds'] < 9000
                 and provider.posid(row['peakSessionRSS']) and provider.valid_digest(row['stdoutSHA256'])
                 and provider.valid_digest(row['stderrSHA256']), 'invalid command observation')
            case = rh(row['rows']) if name == RH else outcomes(row['rows'])
            if role == 'ordinary-oracle':
                reference[name] = case
            else:
                need(reference[name] == case, 'test name/status drift at '+name)
        need(0 < sum(c['seconds'] for c in r['commands']) <= r['seconds'] < 12600,
             'invalid worker duration')
        for phase in (['initial','final'] if role == 'health-rh' else ['initial','prefix','final']):
            groups = r[phase]
            need({'installed','preview','browser'} <= set(groups) <=
                 {'installed','preview','browser','cache','other'}
                 and all(provider.posid(n) and provider.valid_digest(d) for n,d in groups.values()),
                 'missing prelude or malformed inventory')
        costs[role] = dict(wall=r['seconds'], body=sum(c['seconds'] for c in r['commands']),
                           peakSessionRSS=max(c['peakSessionRSS'] for c in r['commands']))
    need(len(reference) == 54 and len(reference[RH]) == 1205, 'incomplete serial observation')
    names = sorted(n for case in reference.values() for n in case)
    need(sha(('\n'.join(names)+'\n').encode()) == ALL_NAMES, 'whole name or disposition drift')
    boundary = reports['health-rh']['initial']
    drift = sorted(k for k in set(boundary) | set(serial['prefix'])
                   if boundary.get(k) != serial['prefix'].get(k))
    return dict(disposition='FULL_COLD', promotionAllowed=False, closure='UNPROVEN',
                cost=costs, prefixDifferenceGroups=drift)


def aggregate():
    identity = event()
    jobs = provider.strict_json(os.environ['JOBS'].encode())
    need(set(jobs) == set(ROLES) | {'source-preflight'} and
         all(j['result'] == 'success' for j in jobs.values()), 'failed worker')
    reports = {}
    for role in ROLES:
        p = Path(os.environ['RUNNER_TEMP'])/role
        need(list(p.iterdir()) == [p/'cold.json'] and not (p/'cold.json').is_symlink(), 'foreign output')
        raw = (p/'cold.json').read_bytes()
        need(sha(raw)+'-'+str(len(raw)) == jobs[role]['outputs']['member'], 'member mismatch')
        reports[role] = provider.strict_json(raw)
    print(json.dumps(check_reports(reports, identity, plan()), indent=2))


if __name__ == '__main__':
    if sys.argv[1] == 'compare':
        aggregate()
    else:
        measure(sys.argv[1])
