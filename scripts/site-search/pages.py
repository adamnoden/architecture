"""Dry Pages assembly at PR merge source. No upload to Pages or deployment."""
import paired
import os
from pathlib import Path
import platform
import runpy
import shutil
import subprocess
import sys

from run import (cold, provider, sha, need, encode, gather, pack, unpack,
                 HERE, SITE, HOME, ORIGINAL, ORDERED, now, libraries, validate_ui)

TEMP = Path(os.environ.get('RUNNER_TEMP', '/tmp'))
PDF = {'ovids-house.pdf', 'ovids-house-primer.pdf', 'ovids-house-print-edition.pdf'}


def installation(expected):
    js = "import {inspect} from './scripts/site-search/install.mjs';" \
         "console.log(JSON.stringify(inspect(process.cwd(),process.argv[1])))"
    return provider.strict_json(subprocess.check_output(['node','--input-type=module','-e',js,expected]))


def runtime():
    return dict(node=cold.output('node','-v'),npm=cold.output('npm','-v'),python=sys.version,
                kernel=platform.release(),image=os.environ['ImageOS'],imageVersion=os.environ['ImageVersion'],
                binaries=[cold.file_hash(Path(shutil.which(k))) for k in ('node','npm','python','python3')])


def begin():
    need(not SITE.exists() and not Path('.vitepress/cache').exists(), 'prebuilt website')
    source = cold.event()
    report = dict(source=source, role='pages', runtime=runtime(), decision='FULL_COLD',
                  boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                  original=installation(ORIGINAL), upstream=libraries(),
                  admission=os.environ['OVID_FAMILY_BATH_PAGES_ADMITTED'])
    need(report['admission']=='true' and
         cold.output('python3','scripts/assemble-family-bath-pages.py','--print-admission')=='true',
         'missing real admission')
    report.update(binding=paired.binding(), tracked=paired.tracked(source))
    report['serial'], reference = paired.reference(source,runtime)
    paired.pristine()
    need(report['original']==installation(ORIGINAL) and report['upstream']==libraries(), 'primary changed')
    with (TEMP/'serial.gz').open('xb') as f:
        f.write(pack({}, {'site/'+k:v for k,v in reference.items()}))
    report['start'] = now()
    with (TEMP/'initial.json').open('xb') as f:
        f.write(encode(report))


def preassembly():
    end = now()
    report = provider.strict_json((TEMP/'initial.json').read_bytes())
    need(report['source']==cold.event() and report['runtime']==runtime(), 'Pages drift')
    report.update(end=end, installed=installation(ORDERED), prepared=libraries())
    before = gather(SITE)
    report.update(browser=paired.browser(),finalTracked=paired.tracked(report['source']),
                  patch=dict(original=report['original'],installed=report['installed']))
    files = gather(SITE)
    _, serial = unpack((TEMP/'serial.gz').read_bytes())
    need(before==files and serial=={'site/'+k:v for k,v in files.items()},'admitted raw drift')
    paired.same_pair(report,files,'pages')
    with (TEMP/'before-assembly.json').open('xb') as f:
        f.write(encode(report))


def finish():
    report = provider.strict_json((TEMP/'before-assembly.json').read_bytes())
    gate = runpy.run_path('scripts/assemble-family-bath-pages.py')
    gate['require_reference_house_link'](SITE,True)
    files = gather(SITE)
    report['manifest'] = paired.manifest(files)
    # PDF bytes stay in this disposable worker. Commit to them after all real
    # assembly checks. Retain raw static output, including data plate and Bath.
    for k in PDF:
        src = Path('publication/.proof/print-edition' if k.endswith('print-edition.pdf')
                   else 'publication/dist')/k
        need(files[k].startswith(b'%PDF-') and files[k]==src.read_bytes(), 'missing or stale PDF')
    subprocess.run(['node','scripts/validate-homepage.mjs'],check=True,timeout=240)
    report['assembledBrowser'] = paired.browser()
    need(gather(SITE)==files and report['assembledBrowser']==report['browser']
         and report['binding']==paired.binding() and report['runtime']==runtime()
         and report['finalTracked']==paired.tracked(report['source']) and report['prepared']==libraries(),
         'post-assembly drift')
    for k in PDF:
        files.pop(k)
    need(report['source']==cold.event() and report['installed']==installation(ORDERED), 'final drift')
    payload = {'site/'+k:v for k,v in files.items()}
    payload.update({'home/'+k:v for k,v in gather(HOME).items()})
    assembly(report,payload)
    raw = pack(report,payload)
    need(unpack(raw)==(report,payload),'Pages round trip')
    with (TEMP/'cold.json').open('xb') as f:
        f.write(raw)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)),file=f)


def assembly(r,files):
    gate = runpy.run_path('scripts/assemble-family-bath-pages.py')
    extra = {str(k) for k in gate['PINS']} | {'dataplate.json'}
    site = {k[5:]:v for k,v in files.items() if k.startswith('site/')}
    before = r['serial']['manifest']
    need(not extra.intersection(before) and set(site)==set(before)|extra and
         not PDF.intersection(site) and r['browser']==r['assembledBrowser']
         and r['patch']==dict(original=r['original'],installed=r['installed']), 'unexpected assembly')
    plate = provider.strict_json(site['dataplate.json'])
    build = plate.pop('build')
    canonical = Path('project/dataplate.json').read_bytes()
    need(plate==provider.strict_json(canonical) and build['commit']==r['source']['merge']
         and build['tree']==r['source']['tree'] and build['canonicalPlate']['fingerprint']==sha(canonical),
         'stamp drift')
    return paired.same_pair(r, {k:site[k] for k in before}, 'pages')


def validate(pair, reports, *, paired_only=False):
    r, files = pair
    control = reports['control'][0]
    candidate = reports['ordered-a'][0]
    need(r['role']=='pages' and r['decision']=='FULL_COLD' and r['source']==control['source']
         and r['serial']['prepared']==control['prepared'] and r['admission']=='true' and provider.valid_digest(r['boot'])
         and all(r['boot']!=other['boot'] for other,_ in reports.values())
         and r['original']==control['patch']['original'] and r['installed']==candidate['patch']['installed']
         and r['upstream']==control['upstream'] and r['prepared']==candidate['prepared'],
         'Pages source or package drift')
    if not paired_only:
        need(r['runtime']['kernel']==control['runtime']['kernel'], 'Pages runtime')
    for key in ('node','npm','python','image','imageVersion'):
        need(r['runtime'][key]==control['runtime'][key], 'Pages runtime')
    need(r['runtime']['binaries']==control['runtime']['binaries'][:4], 'Pages executables')
    validate_ui(r['browser'],files)
    need(r['browser']['binary']==control['browser']['binary'], 'browser drift')
    home = provider.strict_json(files['home/review.json'])
    need(len([k for k in files if k.startswith('home/')])==9 and home['result']=='PASS' and home['errors']==[] and home['buildCommit']==r['source']['merge'],
         'Pages homepage review')
    manifest = r['manifest']
    actual = {p[5:]:[len(b),sha(b)] for p,b in files.items() if p.startswith('site/')}
    need(set(manifest)==set(actual)|PDF and all(manifest[p]==v for p,v in actual.items())
         and 'dataplate.json' in actual and all(provider.posid(manifest[p][0]) and
         provider.valid_digest(manifest[p][1]) for p in PDF), 'Pages assembly manifest')
    for path,digest in runpy.run_path('scripts/assemble-family-bath-pages.py')['PINS'].items():
        need(actual[str(path)][1]==digest,'Family Bath artifact')
    return dict(pair=assembly(r,files),pdfEvidence='DRY_ONLY_PDF_BYTES_UNINSPECTED',site=sha(encode(manifest)),index=r['browser']['hash'],admission=r['admission'],
                result='DRY_ONLY', start=r['start'],end=r['end'])


if __name__=='__main__':
    need(os.environ['GITHUB_JOB']=='pages' and os.environ['RUNNER_ENVIRONMENT']=='github-hosted',
         'dry worker only')
    {'begin':begin, 'preassembly':preassembly, 'finish':finish}[sys.argv[1]]()
