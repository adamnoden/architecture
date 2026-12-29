"""Diagnostic builds only. Retain unmodified bytes, never issue a reusable proof."""
from datetime import datetime, timezone
import gzip
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import time
import zlib

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'cold-health'))
import cold
from cold import need, sha, provider

HERE = Path('scripts/site-search')
SITE = Path('.vitepress/dist')
HOME = Path('node_modules/.cache/ovids-house/homepage-proof')
ROLES = ('control', 'ordered-a', 'ordered-b')
QUERIES = ['study','family bath','lighti','strucure','house house','FAÇADE','qzzxyyplk']
cold.WORKFLOW = '.github/workflows/shadow-site-search.yml'
cold.PINS = {
  "scripts/build-site.mjs": "2742a6152fa27c15762f3d716d78f12fc87ae0cd",
  "package.json": "dd0b72626dc9d3ec9c110dd699dca007dad18449",
  "package-lock.json": "26468c355e680d8b25d5e8047813014225976ab4",
  ".vitepress/config.ts": "4f95cc30b14df19917d6c6753b9ecb91920b6a0c",
  ".github/workflows/validate-pr.yml": "c58a1674a980d20f34cf3c0c34dd7f3e7c185c47",
  ".github/workflows/shadow-cold-health.yml": "68d8935a07a7468b337be7c34739cdb2b689c5aa",
  ".github/workflows/docs-pages.yml": "ef9be92f78476facd49a1a8e2764e0fc04f99739",
  "scripts/cold-health/cold.py": "ad60097e634b5c7e1fda5b85e052b5312ecdef20",
  "scripts/validate-homepage.mjs": "1c9fe93af9ccd83241224129a26476fd48fa8732",
  "scripts/validate-workflows.test.mjs": "e4b313b164a553ad882517bc9f4f0518364dcc50"
}
PATCH = 'd6a085eeacd107f9afadb632891ff3c483782bbe4ac800f924eb73e14308d45e'
ORIGINAL = '07d45c356e7c850c2454904949f4b0b95c1d4a2d92119cbdaf4d419ae20dde98'
CONTROL = '9499f67c314bbf2effdc2e002e48176d48ee60108237623099e117eb823047aa'
ORDERED = 'cb6a01a59e8b257b2c742df160272719a3abc65a722af8b542f1c7b7d51e5175'
LIMIT = 128*1024*1024


def encode(obj):
    return json.dumps(obj, sort_keys=True, allow_nan=False, separators=(',',':')).encode()


def gather(root):
    need(root.resolve(strict=True)==root.absolute(), 'foreign directory')
    result = {}
    for p in sorted(root.rglob('*')):
        need(not p.is_symlink(), 'link in output')
        if not p.is_dir():
            need(p.is_file() and p.stat().st_nlink==1, 'aliased output')
            result[str(p.relative_to(root))] = p.read_bytes()
    return result


def pack(report, files):
    entries = [[p,len(raw),sha(raw)] for p,raw in sorted(files.items())]
    return gzip.compress(encode([report,entries])+b'\n'+b''.join(files[p] for p,_,_ in entries))


def unpack(raw):
    need(0<len(raw)<=16*1024*1024, 'member size')
    decoder = zlib.decompressobj(31)
    stream = decoder.decompress(raw,LIMIT+1)
    need(len(stream)<=LIMIT and decoder.eof and not decoder.unused_data, 'bad envelope')
    header, sep, body = stream.partition(b'\n')
    report, entries = provider.strict_json(header)
    need(sep and 0<len(entries)<=10000, 'inventory size')
    files = {}
    offset = 0
    last = ''
    for p,n,digest in entries:
        need(p>last and (p.startswith(('site/','home/')) or p=='ade/reference.html') and not set(p.split('/'))&{'','.','..'}
             and '\\' not in p and not any(ord(c)<32 for c in p), 'invalid path')
        need(type(n) is int and 0<=n<=len(body)-offset, 'length')
        data = body[offset:offset+n]
        need(sha(data)==digest, 'raw mismatch')
        files[p] = data
        offset += n
        last = p
    need(offset==len(body), 'unclaimed bytes')
    return report,files


def runtime():
    return dict(cold.runtime(), kernel=platform.release(), paths=[shutil.which(k) for k in
                ('node','npm','python','python3')])


def libraries():
    # Include every installed package, excluding transient top-level cache paths.
    root = Path('node_modules')
    rows = []
    for directory, dirs, files in os.walk(root, onerror=lambda e: (_ for _ in ()).throw(e)):
        if directory==str(root):
            dirs[:] = [d for d in dirs if d not in ('.cache','.vite','.vite-temp')]
        for name in dirs+files:
            p = Path(directory)/name
            s = p.lstat()
            data = os.readlink(p) if p.is_symlink() else None if p.is_dir() else cold.file_hash(p)
            rows.append([str(p),s.st_mode,s.st_nlink,data])
    return [len(rows),sha(encode(sorted(rows)))]


def now():
    return datetime.now(timezone.utc).isoformat()


def measure():
    e = os.environ
    identity = cold.event()
    tree = identity['tree']
    role = e['GITHUB_JOB']
    need(role in ROLES and cold.file_hash(HERE/'ordered.mjs')==PATCH and not any(
         k in e for k in ('DEBUG','NODE_PATH','PUPPETEER_EXECUTABLE_PATH')), 'environment or patch')
    need(not any(os.path.lexists(p) for p in (SITE,HOME,'.vitepress/cache')), 'warm outputs')
    report = dict(role=role,source=identity,decision='FULL_COLD',runtime=runtime(),
                  boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                  projections={p:cold.file_hash(Path(p)) for p in cold.PROJECTIONS},
                  initial=cold.inventory(cold.tracked(tree)),upstream=libraries())
    import paired
    report.update(binding=paired.binding(), tracked=paired.tracked(identity))
    if role != 'control':
        report['serial'], reference = paired.reference(identity,runtime)
        paired.pristine()
        from pages import installation
        original = installation(ORIGINAL)
    install = ['node',str(HERE/'install.mjs')]
    if role == 'control':
        report['patch'] = provider.strict_json(subprocess.check_output(install))
        report['prepared'] = libraries()
        rejected = subprocess.run(['npm','run','docs:build'], capture_output=True, timeout=30)
        need(rejected.returncode == 1 and b'unreviewed initial chunk (including serial control)' in rejected.stderr
             and not SITE.exists(), 'production accepted control or threw unrelated error')
        report['controlRejected'] = True
    cli = Path('node_modules/vitepress/bin/vitepress.js').absolute()
    need(cli.resolve(strict=True)==cli and cli.stat().st_nlink==1 and
         cold.file_hash(cli)=='e31a81290d3be87ff6ee5709c560083ac6fde9ef01b9036d3407fee5edb7d01d',
         'unreviewed reference CLI')
    # Read real UTC bounds around the uninstrumented config's new Date().
    # DEBUG would change Vue hydration flags. There is no timestamp hook.
    report['start'] = now()
    start = time.monotonic()
    command = ['node',str(cli),'build','.'] if role=='control' else ['npm','run','docs:build']
    subprocess.run(command,check=True,timeout=360)
    report['seconds'] = time.monotonic()-start
    report['end'] = now()
    site = gather(SITE)
    if role != 'control':
        report['patch'] = dict(original=original,installed=installation(ORDERED))
        report['prepared'] = libraries()
        need(site==reference,'serial/alias raw mismatch')
    subprocess.run(['node','scripts/validate-homepage.mjs'],check=True,timeout=240)
    report['browser'] = provider.strict_json(subprocess.check_output(
        ['node',str(HERE/'browser.mjs'),str(SITE)],timeout=180))
    if role != 'control':
        # Check the actual ADE override, including a directory containing spaces.
        output = Path(e['RUNNER_TEMP'])/'door ordinary site'
        admitted = role == 'ordered-a'
        need(not os.path.lexists(output), 'stale ADE output')
        subprocess.run(['npm','run','docs:build','--','--outDir',str(output)], check=True,
                       env=dict(e, OVID_FAMILY_BATH_PAGES_ADMITTED=str(admitted).lower()), timeout=360)
        import runpy
        gate = runpy.run_path('scripts/assemble-family-bath-pages.py')
        gate['require_reference_house_link'](output,admitted)
        page = output/gate['REFERENCE_HOUSE']
        report['ade'] = dict(admitted=admitted, page=cold.file_hash(page))
    report['final'] = cold.snapshot(tree)
    need(report['prepared']==libraries() and report['runtime']==runtime() and cold.event()==identity
         and report['patch']['installed']==provider.strict_json(subprocess.check_output(install+['verify']))
         and site==gather(SITE), 'changed during build/review')
    files = {'site/'+k:v for k,v in site.items()}
    files.update({'home/'+k:v for k,v in gather(HOME).items()})
    if role != 'control':
        files['ade/reference.html'] = page.read_bytes()
    report['finalTracked'] = paired.tracked(identity)
    need(report['binding']==paired.binding() and report['finalTracked']==report['tracked'], 'final binding')
    if role!='control':
        paired.same_pair(report,site,role)
    raw = pack(report,files)
    need(unpack(raw)==(report,files),'round trip')
    with (Path(e['RUNNER_TEMP'])/'cold.json').open('xb') as f:
        f.write(raw)
    with open(e['GITHUB_OUTPUT'],'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)),file=f)
    print(role,report['seconds'],len(site),report['browser']['hash'],len(raw))


def validate_ui(ui,files):
    key = 'site/'+ui['index']
    need([p for p in files if p.startswith('site/assets/chunks/@localSearchIndex')]==[key]
         and sha(files[key])==ui['hash'] and ui['documents']>2000 and ui['terms']>5000
         and ui['chrome'] and provider.valid_digest(ui['binary']) and ui['errors']==[], 'browser')
    results = ui['results']
    need([r['query'] for r in results]==QUERIES and results[-1]['count']==0
         and ui['keyboard']==results[0]['rows'][1][0] and ui['click']==results[0]['rows'][0][0],
         'queries or navigation')
    for r in results:
        need(provider.valid_digest(r['ranking']) and len(r['rows'])==min(16,r['count'])
             and (r is results[-1] or r['count']>=16)
             and all(href.startswith('/architecture/') and title for href,title in r['rows']), 'ranking')


def check(reports,identity):
    need(len({encode(r['runtime']) for r,_ in reports.values()})==1, 'origin drift')
    return common_checks(reports,identity)


def common_checks(reports,identity):
    need(set(reports)==set(ROLES) and len({r['boot'] for r,_ in reports.values()})==3, 'roles')
    base,original = reports['control']
    summary = {}
    for role in ROLES:
        r,files = reports[role]
        need(r['source']==identity and r['role']==role and r['decision']=='FULL_COLD'
             and provider.valid_digest(r['boot']) and r['runtime']['node']=='v24.24.0'
             and set(r['projections'])==set(cold.PROJECTIONS)
             and r['runtime']==dict(base['runtime'],kernel=r['runtime']['kernel'])
             and all(r[k]==base[k] for k in ('projections','upstream','browser')), 'origin drift')
        patch = r['patch']
        expected = CONTROL if role=='control' else ORDERED
        need(patch['original']==base['patch']['original'] and patch['original']['hashes'][-1]==ORIGINAL
             and patch['installed']==dict(patch['original'],hashes=patch['original']['hashes'][:-1]+[expected])
             and r['prepared']!=r['upstream'] and (role=='control' or
             r['prepared']==reports['ordered-a'][0]['prepared']), 'installation drift')
        home = provider.strict_json(files['home/review.json'])
        need(home['result']=='PASS' and home['errors']==[] and home['buildCommit']==identity['merge']
             and len([p for p in files if p.startswith('home/')])==9 and 'site/index.html' in files,
             'missing homepage proof')
        validate_ui(r['browser'],files)
        need(datetime.fromisoformat(r['start'])<datetime.fromisoformat(r['end'])
             and 0<r['seconds']<360, 'build clock')
        changes = sorted(p for p in set(files)|set(original) if p.startswith('site/')
                         and files.get(p)!=original.get(p))
        summary[role] = dict(seconds=r['seconds'],start=r['start'],end=r['end'],
            rawSiteDifferences=len(changes),changedPathsSHA256=sha(encode(changes)),
            siteSHA256=sha(encode(sorted((p,sha(b)) for p,b in files.items() if p.startswith('site/')))))
    return dict(decision='FULL_COLD',promotionAllowed=False,effects='UNPROVEN',builds=summary,
                index=base['browser']['hash'],ranking=sha(encode(base['browser']['results'])))


def adoption(reports):
    import runpy
    import tempfile
    gate = runpy.run_path('scripts/assemble-family-bath-pages.py')
    pair = reports['control'][0]['browser']['tied']
    need(len(pair)==2 and pair[0]['score']==pair[1]['score'] and pair[0]['rank']<pair[1]['rank']
         and [p['id'] for p in pair]==['/architecture/computational/g01-cases/'+prefix+
             '#architectural-grammar-moved' for prefix in ('76-dean-street','')], 'canonical tie')
    need(reports['control'][0]['controlRejected'] is True, 'missing control refusal')
    for role in ROLES[1:]:
        r, files = reports[role]
        raw = files['ade/reference.html']
        need(r['ade']==dict(admitted=role=='ordered-a',page=sha(raw)), 'ADE proof')
        with tempfile.TemporaryDirectory() as tmp:
            page = Path(tmp)/gate['REFERENCE_HOUSE']
            page.parent.mkdir()
            page.write_bytes(raw)
            gate['require_reference_house_link'](Path(tmp), role=='ordered-a')
        need({k:v for k,v in files.items() if k.startswith('site/')} ==
             {k:v for k,v in reports['control'][1].items() if k.startswith('site/')}, 'raw site drift')


def disposition(all_reports, identity):
    # Workers may qualify only their own within-boot comparisons. Retain the
    # original independent-host refusal as a separate, stricter result.
    import paired
    from pages import validate
    need(set(all_reports)==set(ROLES)|{'pages'},'unexpected job report')
    reports = {role:all_reports[role] for role in ROLES}
    adoption(reports)
    within = {}
    for role in ROLES:
        r, files = reports[role]
        need(r['binding']['job']==role and r['binding']['boot']==r['boot']
             and r['binding']['admission'] is None and r['finalTracked']==r['tracked']
             and provider.valid_digest(r['tracked']) and r['runtime']['kernel'], 'worker guard')
        if role=='control':
            continue
        within[role] = paired.same_pair(r,{k[5:]:v for k,v in files.items() if k.startswith('site/')},role)
    dry = validate(all_reports['pages'],reports,paired_only=True)
    common_checks(reports,identity)
    need(all(reports[k][0]['serial']['prepared']==reports['control'][0]['prepared']
             for k in ROLES[1:]), 'serial dependency drift')
    kernels = {role:r['runtime']['kernel'] for role,(r,_) in all_reports.items()}
    result = dict(scope='WITHIN_BOOT_PAIRS_ONLY',decision='FULL_COLD',promotionAllowed=False,effects='UNPROVEN',
                  withinBoot=within,pages=dry,kernels=kernels,
                  separateBoot='REFUSED_KERNEL_MISMATCH')
    if len(set(kernels.values()))==1:
        validate(all_reports['pages'],reports)
        result['separateBoot'] = check(reports,identity)
    return result


def compare():
    identity = cold.event()
    jobs = provider.strict_json(os.environ['JOBS'].encode())
    need(set(jobs)==set(ROLES)|{'source-preflight','pages'} and
         all(j['result']=='success' for j in jobs.values()),'failed worker')
    reports = {}
    for role in (*ROLES,'pages'):
        p=Path(os.environ['RUNNER_TEMP'])/role
        need(list(p.iterdir())==[p/'cold.json'] and not (p/'cold.json').is_symlink(),'foreign output')
        raw=(p/'cold.json').read_bytes()
        need(sha(raw)+'-'+str(len(raw))==jobs[role]['outputs']['member'],'upload mismatch')
        reports[role]=unpack(raw)
    print(json.dumps(disposition(reports,identity),indent=2))


if __name__=='__main__':
    {'measure':measure,'compare':compare}[sys.argv[1]]()
