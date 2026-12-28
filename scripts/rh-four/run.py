"""One complete RH invocation in a fresh hosted workspace. No proof reuse."""
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time

HERE = Path('scripts/rh-four')
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'cold-health'))
import cold
from cold import need, sha, provider

# Select this observer's workflow in this invocation only.
cold.WORKFLOW = '.github/workflows/shadow-rh-four.yml'
ROLES = ('oracle','rh-1','rh-2','rh-3','rh-4')
PINS = {
    'scripts/rh-four/files.json':'7cfd3aab9e321aebc6a75b57782ecfa57ec9493644e2b46200a543c0315ad0ce',
    'scripts/rh-four/native-identity-reporter.mjs':'3d200f00d3958322dd388d740f6ee7d4f54bdd505c696aa215bd7d3f01f8e72a',
    'scripts/cold-health/cold.py':'93ccf7c3373c13acf0a44c76db6f856115c032f827227c43583977892de77a64',
}


def partition(groups, files):
    need(tuple(groups) == ROLES[1:] and list(map(len,groups.values())) == [65,66,65,66]
         and all(v == sorted(set(v)) for v in groups.values())
         and sorted(sum(groups.values(),[])) == files == sorted(set(files)), 'role inventory mismatch')
    return {'oracle':files, **groups}


def plan(tree):
    for path, digest in PINS.items():
        need(cold.file_hash(Path(path)) == digest, 'unreviewed source')
    cold.tracked(tree)
    files = sorted(str(p) for p in Path('compiler/reference-house').glob('*.test.ts'))
    need(all(p.is_file() and not p.is_symlink() and p.stat().st_nlink == 1 for p in map(Path,files)),
         'nonregular RH entry')
    return partition(provider.strict_json((HERE/'files.json').read_bytes()),files)


def command(files):
    return ['node','--import','tsx','--test','--test-reporter=spec',
            '--test-reporter=./scripts/rh-four/native-identity-reporter.mjs',
            '--test-reporter-destination=stdout','--test-reporter-destination=$RUNNER_TEMP/native.ndjson',*files]


def samples(pid):
    rss = 0
    for file in Path('/proc').glob('[0-9]*/stat'):
        try:
            fields = file.read_text().rsplit(')',1)[1].split()
            if int(fields[3]) == pid:
                rss += int(fields[21])*os.sysconf('SC_PAGE_SIZE')
        except (OSError, UnicodeError, IndexError, ValueError):
            continue
    return rss


def execute(files, folder):
    dest = folder/'native.ndjson'
    need(not os.path.lexists(dest), 'preexisting output')
    argv = command(files)
    actual = [x.replace('$RUNNER_TEMP',str(folder)) for x in argv]
    peak = 0
    start = time.monotonic()
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        child = subprocess.Popen(actual,stdin=subprocess.DEVNULL,stdout=out,stderr=err,start_new_session=True)
        try:
            while child.poll() is None:
                peak = max(peak,samples(child.pid))
                need(time.monotonic()-start < 10800,'native timeout')
                try:
                    child.wait(timeout=.25)
                except subprocess.TimeoutExpired:
                    pass
        finally:
            if child.poll() is None:
                os.killpg(child.pid,signal.SIGKILL)
                child.wait()
        elapsed = time.monotonic()-start
        need(child.returncode == 0 and elapsed < 10800 and peak and not samples(child.pid),
             f'native exit {child.returncode}, deadline or residual session')
        need(dest.is_file() and not dest.is_symlink() and dest.stat().st_nlink == 1 and
             max(out.tell(),err.tell(),dest.stat().st_size) < 8*1024*1024,'invalid streams')
        out.seek(0)
        err.seek(0)
        stdout, stderr = out.read(), err.read()
    rows = [s for s in stdout.decode().splitlines()
            if s.strip().startswith(('✔ ','﹣ ')) or cold.TOTAL.fullmatch(s.strip())]
    raw = dest.read_bytes()
    return dict(argv=argv,exitCode=child.returncode,signal=None,timedOut=False,seconds=elapsed,
                peakSessionRSS=peak,stdoutSHA256=sha(stdout),stderrSHA256=sha(stderr),
                rows=rows,events=raw.decode(),eventSHA256=sha(raw))


def measure():
    start = time.monotonic()
    role = os.environ['GITHUB_JOB']
    identity = cold.event()
    tree = identity['tree']
    inventory = plan(tree)
    rt = cold.runtime()
    need(rt['node']=='v24.24.0','unreviewed event format')
    folder = Path(os.environ['RUNNER_TEMP'])
    report = dict(role=role,source=identity,runtime=rt,decision='FULL_COLD',
                  boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                  parallelism=int(cold.output('node','-p','require("os").availableParallelism()')),
                  projections={k:cold.file_hash(Path(k)) for k in cold.PROJECTIONS},
                  initial=cold.snapshot(tree),before=cold.resource_state())
    report['native'] = execute(inventory[role],folder)
    report.update(after=cold.resource_state(),final=cold.snapshot(tree))
    need(identity==cold.event() and rt==cold.runtime() and inventory==plan(tree),'worker drift')
    report['wall'] = time.monotonic()-start
    raw = json.dumps(report,ensure_ascii=False,allow_nan=False).encode()
    need(len(raw)<8*1024*1024,'oversized report')
    with (folder/'cold.json').open('xb') as f:
        f.write(raw)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)),file=f)
    print(role,report['wall'],report['native']['seconds'],report['native']['peakSessionRSS'])


def match_spec(events, rows):
    labels = []
    for e in events:
        if e['kind']=='pass' and e['entry'] is not None:
            need(e['skip'] in (True,None) and e['todo'] is None,'unexpected disposition')
            labels.append('﹣ '+e['name']+' # SKIP' if e['skip'] else '✔ '+e['name'])
    need(sorted(labels)==cold.outcomes(rows),'native/spec mismatch')
    counts = events[-1]['counts']
    pairs = [('tests','tests'),('suites','suites'),('pass','passed'),('fail','failed'),
             ('cancelled','cancelled'),('skipped','skipped'),('todo','todo')]
    need([s.strip() for s in rows if cold.TOTAL.fullmatch(s.strip())]==
         [f'ℹ {k} {counts[v]}' for k,v in pairs], 'summary mismatch')


def check(reports, identity):
    inventory = plan(identity['tree'])
    need(set(reports)==set(ROLES) and len({r['boot'] for r in reports.values()})==5,'role/VM drift')
    oracle = reports['oracle']
    reference = cold.rh(oracle['native']['rows'])
    names, receipts, cost = [], [], {}
    for role in ROLES:
        r = reports[role]
        n = r['native']
        need(r['role']==role and provider.valid_digest(r['boot']) and r['source']==identity
             and r['decision']=='FULL_COLD' and r['runtime']==oracle['runtime']
             and r['runtime']['node']=='v24.24.0' and r['projections']==oracle['projections']
             and set(r['projections'])==set(cold.PROJECTIONS)
             and all(provider.valid_digest(v) for v in r['projections'].values())
             and r['parallelism']==oracle['parallelism'] and provider.posid(r['parallelism']),
             'different role, source, runtime or projections')
        need(n['argv']==command(inventory[role]) and type(n['exitCode']) is int and n['exitCode']==0
             and n['timedOut'] is False and n['signal'] is None and 0<n['seconds']<=r['wall']<12600
             and provider.posid(n['peakSessionRSS']) and provider.valid_digest(n['stdoutSHA256'])
             and provider.valid_digest(n['stderrSHA256']), 'invalid invocation')
        need(sha(n['events'].encode()) == n['eventSHA256'] and n['events'].endswith('\n'),'event drift')
        events = [provider.strict_json(s) for s in n['events'].encode().split(b'\n')[:-1]]
        match_spec(events,n['rows'])
        receipts.append(dict(id=role,events=events,**{k:n[k] for k in ('exitCode','timedOut','signal')}))
        if role!='oracle':
            names.extend(cold.outcomes(n['rows']))
        cost[role]=dict(wall=r['wall'],seconds=n['seconds'],peak=n['peakSessionRSS'],
                        changed=sorted(k for k in set(r['initial'])|set(r['final'])
                                       if r['initial'].get(k)!=r['final'].get(k)))
    need(sorted(names)==reference,'ordinary spec labels differ')
    result = subprocess.run(['node',str(HERE/'compare.mjs')],input=json.dumps(receipts).encode(),
                            stdout=subprocess.PIPE,check=True,timeout=60)
    return dict(disposition='FULL_COLD',promotionAllowed=False,effects='UNPROVEN',
                parity=provider.strict_json(result.stdout),cost=cost)


def compare():
    identity = cold.event()
    jobs = provider.strict_json(os.environ['JOBS'].encode())
    need(set(jobs)==set(ROLES)|{'source-preflight'} and
         all(j['result']=='success' for j in jobs.values()),'failed worker')
    reports = {}
    for role in ROLES:
        p=Path(os.environ['RUNNER_TEMP'])/role
        need(list(p.iterdir())==[p/'cold.json'] and not (p/'cold.json').is_symlink(),'foreign output')
        raw=(p/'cold.json').read_bytes()
        need(sha(raw)+'-'+str(len(raw))==jobs[role]['outputs']['member'],'upload mismatch')
        reports[role]=provider.strict_json(raw)
    print(json.dumps(check(reports,identity),indent=2))


if __name__=='__main__':
    {'measure':measure,'compare':compare}[sys.argv[1]]()
