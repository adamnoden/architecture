"""Non-gating integrated RH and core comparison. All evidence is fresh."""
from contextlib import nullcontext
import json
import os
from pathlib import Path
import sys
import re
import resources
import safety

import access
import boundary

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'rh-four'))
import run as rh
from run import cold, provider, need, sha
sys.path.insert(0,str(Path(__file__).resolve().parent))

cold.WORKFLOW = '.github/workflows/shadow-integrated-health.yml'
# Scope these expectations to this integrated experiment. Reconstruct all
# file identities, ordered commands and outcomes from each live checkout.
# #1929 changes the stair-route fixture and adds one STR worker test.
cold.ABSENT = (*cold.ABSENT, "STR_OUTWARD_WORKERS")
cold.FILES = '0fa1d8a85d355aed84f3e11dd30bafd1256229d8c2dcf2b20dc82642620d3431'
cold.ALL_NAMES = 'cca74d6edcc3542e831b779f289a2ccae60ea07c6c4d85e96583ba9440fdd471'
ROLES = ('oracle','core',*rh.ROLES[1:])
PINS = {
    'scripts/rh-four/run.py':'25f1211dc1203b842e1adee747c73335a6679295d00f285911c01e861c81691d',
    'scripts/rh-four/compare.mjs':'3437f496d558010c229e4e962d37eda2cc89ee230060737482dc843543ac824d',
    'scripts/ci-health-cold-fanout.mjs':'55ef560223ff16691e32f882807f995eb3d158e0a71d0ff69c8b3b29d3766500'
}


def plan(tree):
    for name,digest in PINS.items():
        need(cold.file_hash(Path(name))==digest,'observer source drift')
    native = rh.plan(tree)
    aliases = cold.plan()
    serial,core = aliases['ordinary-oracle'],aliases['health-core']
    need(len(serial)==len(set(serial))==54 and aliases['health-rh']==[cold.RH]
         and serial[21]==cold.RH and core==serial[:21]+serial[22:], 'command order')
    return native,core


def observe_native(report, paths, tracked, folder):
    root = Path.cwd()
    role = report['role']
    source = report['source']
    # The serial reference keeps the actual 21-command prefix in place.
    # Each independent shard hides all generated checkout entries, including
    # preview, captured browser output and caches, until its session exits.
    serial = role=='oracle'
    context = (nullcontext(report['state']['prefix']) if serial
               else boundary.isolated(root,tracked,folder,report["parked"]))
    with context as visible:
        cold.inventory(cold.tracked(source['tree']))
        report['state']['visible'] = visible
        if not serial:
            boundary.verify_visible(visible,tracked)
        with access.observe(root) as trace:
            report['native'] = rh.execute(paths,folder)
        report['access'] = trace
        need(boundary.collect(root,tracked)[1]==visible,'RH boundary changed')
        cold.inventory(cold.tracked(source['tree']))
    report['afterNative'] = cold.snapshot(source['tree'])
    need(report['afterNative']==report.get('prefix',report['initial']),'RH endpoint drift')


def measure():
    sample = resources.start()
    role = os.environ['GITHUB_JOB']
    root = Path.cwd()
    folder = Path(os.environ['RUNNER_TEMP'])
    need(role in ROLES and root==Path(os.environ['GITHUB_WORKSPACE'])
         and os.environ['RUNNER_ENVIRONMENT']=='github-hosted','hosted role only')
    physical = safety.physical(root)
    source = cold.event()
    tree = source['tree']
    native,commands = plan(tree)
    rt = cold.runtime()
    need(rt['node']=='v24.24.0','unreviewed event format')
    tracked = {x.split('\t')[1] for x in cold.tracked(tree)}
    roots, initial = boundary.collect(root,tracked)
    safety.verify(root,roots)
    need(len(roots)==3,'unreviewed prelude')
    report = dict(role=role,parked={},kernel=os.uname().release,source=source,runtime=rt,decision='FULL_COLD',
                  boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                  parallelism=int(cold.output('node','-p','require("os").availableParallelism()')),
                  projections={k:cold.file_hash(Path(k)) for k in cold.PROJECTIONS},
                  initial=cold.snapshot(tree),before=cold.resource_state(),commands=[],
                  state={'initial':initial})
    if role in ('oracle','core'):
        for i,command in enumerate(commands):
            if i==21:
                report['prefix'] = cold.snapshot(tree)
                roots, report['state']['prefix'] = boundary.collect(root,tracked)
                safety.verify(root,roots)
                if role=='oracle':
                    observe_native(report,native[role],tracked,folder)
                    report['commands'].append(cold.RH)
            report['commands'].append(cold.execute(command))
            cold.tracked(tree)
    else:
        observe_native(report,native[role],tracked,folder)
    report.update(after=cold.resource_state(),final=cold.snapshot(tree))
    need(source==cold.event() and rt==cold.runtime() and (native,commands)==plan(tree),'worker drift')
    need(safety.physical(root)==physical and os.uname().release==report['kernel'],'physical checkout drift')
    report['resources'] = resources.finish(sample)
    report['wall'] = report['resources']['elapsedSeconds']
    raw = json.dumps(report,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    need(len(raw)<8*1024*1024,'oversized observation')
    with (folder/'cold.json').open('xb') as f:
        f.write(raw)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)),file=f)
    print(role,report['wall'],report.get('native',{}).get('seconds'),len(raw))


def inventory(groups):
    need({'installed','preview','browser'}<=set(groups)<=
         {'installed','preview','browser','cache','other'} and
         all(provider.posid(n) and provider.valid_digest(h) for n,h in groups.values()),
         'incomplete workspace')


def core_rows(r,commands):
    order = r['commands']
    serial = r['role']=='oracle'
    if serial:
        need(order[21:22]==[cold.RH],'missing native boundary')
        order = order[:21]+order[22:]
    need(all(type(x) is dict for x in order) and [x['command'] for x in order]==commands,'missing or reordered command')
    for x in order:
        need(type(x['exit']) is int and x['exit']==0 and 0<x['seconds']<9000
             and provider.posid(x['peakSessionRSS']) and provider.valid_digest(x['stdoutSHA256'])
             and provider.valid_digest(x['stderrSHA256']),'invalid command evidence')
    total = sum(x['seconds'] for x in order)
    need(total+(r['native']['seconds'] if serial else 0)<=r['wall']<12600,'invalid elapsed')
    return [cold.outcomes(x['rows']) for x in order],total,max(x['peakSessionRSS'] for x in order)


def lighting_times(reports):
    label = "✔ only owning regeneration repairs a stale lighting receipt; ordinary consumers and unrelated authored sources stay strict"
    times = {}
    for role in rh.ROLES:
        for row in reports[role]['native']['rows']:
            if row.strip().startswith(label):
                match = re.fullmatch(re.escape(label)+r' [(]([0-9]+(?:[.][0-9]+)?)ms[)]', row.strip())
                need(match and role not in times and 0<float(match[1])<9000000,'invalid lighting observation')
                times[role] = float(match[1])/1000
    need(set(times)=={'oracle','rh-4'} and all(t<=reports[k]['native']['seconds'] for k,t in times.items()),'missing or repeated lighting observation')
    return times


def check(reports,identity):
    _,commands = plan(identity['tree'])
    need(set(reports)==set(ROLES) and len({r['boot'] for r in reports.values()})==6,'worker set')
    oracle,core = reports['oracle'],reports['core']
    for role,r in reports.items():
        need(role==r['role'] and r['source']==identity and provider.valid_digest(r['boot'])
             and r['runtime']==oracle['runtime'] and r['parallelism']==oracle['parallelism']
             and r['projections']==oracle['projections'] and r['decision']=='FULL_COLD','role drift')
        resources.validate(r['resources'])
        need(r['wall']==r['resources']['elapsedSeconds'] and
             type(r['kernel']) is str and re.fullmatch(r'[A-Za-z0-9._+-]{1,128}',r['kernel']),'role telemetry')
        expected = {'initial'}
        if role in ('core','oracle'):
            need(r['parked']=={},'parked serial or core')
            expected.add('prefix')
            inventory(r['prefix'])
        else:
            boundary.verify_receipt(r['state']['initial'],r['state']['visible'],r['parked'])
            need(r['commands']==[],'unexpected command')
        inventory(r['initial'])
        inventory(r['final'])
        if role!='core':
            expected.add('visible')
            need(r['afterNative']==r.get('prefix',r['initial']),'checkout mutation')
            access.validate(r['access'])
            need(r['access']['events']>0 and r['access']['reads'],'empty observer')
        need(set(r['state'])==expected,'missing paths')
        for snapshot in r['state'].values():
            boundary.validate(snapshot)
    outcome,elapsed,peak = core_rows(core,commands)
    ordinary,serial,_ = core_rows(oracle,commands)
    need(outcome==ordinary,'per-command spec drift')
    names = sorted(sum(outcome,[])+cold.rh(oracle['native']['rows']))
    need(len(names)==2898,'incomplete corpus')
    need(sha(('\n'.join(names)+'\n').encode())==cold.ALL_NAMES,'whole corpus drift')
    result = rh.check({k:reports[k] for k in rh.ROLES},identity)
    ref = oracle['state']['prefix']
    need(ref==oracle['state']['visible'],'oracle did not keep prefix')
    reads = set(oracle['access']['reads'])
    split = reports['rh-1']['state']['visible']
    need(all(v[1]=='d' for v in split.values()) and access.key('.vitepress/dist') not in split
         and access.key('node_modules/.cache') not in split,'unisolated namespace')
    boundary.verify_visible(split,{x.split('\t')[1] for x in cold.tracked(identity['tree'])})
    for role in ROLES[2:]:
        r = reports[role]
        need(r['state']['visible']==split and r['initial']==r['final'],'isolation drift')
        need(r['initial']['installed']==oracle['prefix']['installed'],'installed dependency drift')
    lights = lighting_times(reports)
    result.update(lightingSeconds=lights, lightingWithinLimit=all(t<120 for t in lights.values()),
                  kernelMatch=len({r['kernel'] for r in reports.values()})==1,
                  measured={k:r['resources'] for k,r in reports.items()},
                  coreSeconds=elapsed, corePeakRSS=peak, coreWall=core['wall'],
                  serialNonNativeSeconds=serial, specLabels=len(names),
                  serialPrefixDelta=boundary.delta(oracle['state']['initial'],ref,reads),
                  removedForShards=boundary.delta(ref,split,reads),
                  observations={k:dict(events=r['access']['events'],reads=len(r['access']['reads']),
                    writes=len(r['access']['writes']),gaps=len(r['access']['gaps']))
                    for k,r in reports.items() if k!='core'})
    # Retain diagnostics even for transient writes. Never call this effect closure.
    need(all(not r['access']['writes'] for k,r in reports.items() if k!='core'),
         'transient checkout writes observed')
    return result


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
