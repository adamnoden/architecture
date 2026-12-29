"""Dry Pages assembly at PR merge source. No upload to Pages or deployment."""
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
    cold.inventory(cold.tracked(source['tree']))
    report['start'] = now()
    with (TEMP/'initial.json').open('xb') as f:
        f.write(encode(report))


def finish():
    end = now()
    report = provider.strict_json((TEMP/'initial.json').read_bytes())
    need(report['source']==cold.event() and report['runtime']==runtime(), 'Pages drift')
    report.update(end=end, installed=installation(ORDERED), prepared=libraries())
    gate = runpy.run_path('scripts/assemble-family-bath-pages.py')
    gate['require_reference_house_link'](SITE,True)
    files = gather(SITE)
    report['manifest'] = {k:[len(v),sha(v)] for k,v in files.items()}
    # PDF bytes stay in this disposable worker. Commit to them after all real
    # assembly checks. Retain raw static output, including data plate and Bath.
    for k in PDF:
        need(files.pop(k).startswith(b'%PDF-'), 'missing PDF')
    subprocess.run(['node','scripts/validate-homepage.mjs'],check=True,timeout=240)
    report['browser'] = provider.strict_json(subprocess.check_output(
        ['node',str(HERE/'browser.mjs'),str(SITE)],timeout=180))
    need(report['source']==cold.event() and report['installed']==installation(ORDERED), 'final drift')
    payload = {'site/'+k:v for k,v in files.items()}
    payload.update({'home/'+k:v for k,v in gather(HOME).items()})
    raw = pack(report,payload)
    need(unpack(raw)==(report,payload),'Pages round trip')
    with (TEMP/'cold.json').open('xb') as f:
        f.write(raw)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('member='+sha(raw)+'-'+str(len(raw)),file=f)


def validate(pair, reports):
    r, files = pair
    control = reports['control'][0]
    candidate = reports['ordered-a'][0]
    need(r['role']=='pages' and r['decision']=='FULL_COLD' and r['source']==control['source']
         and r['admission']=='true' and provider.valid_digest(r['boot'])
         and all(r['boot']!=other['boot'] for other,_ in reports.values())
         and r['original']==control['patch']['original'] and r['installed']==candidate['patch']['installed']
         and r['upstream']==control['upstream'] and r['prepared']==candidate['prepared'],
         'Pages source or package drift')
    for key in ('node','npm','python','image','imageVersion','kernel'):
        need(r['runtime'][key]==control['runtime'][key], 'Pages runtime')
    need(r['runtime']['binaries']==control['runtime']['binaries'][:4], 'Pages executables')
    validate_ui(r['browser'],files)
    need(r['browser']['binary']==control['browser']['binary'], 'browser drift')
    home = provider.strict_json(files['home/review.json'])
    need(home['result']=='PASS' and home['errors']==[] and home['buildCommit']==r['source']['merge'],
         'Pages homepage review')
    manifest = r['manifest']
    actual = {p[5:]:[len(b),sha(b)] for p,b in files.items() if p.startswith('site/')}
    need(set(manifest)==set(actual)|PDF and all(manifest[p]==v for p,v in actual.items())
         and 'dataplate.json' in actual and all(provider.posid(manifest[p][0]) and
         provider.valid_digest(manifest[p][1]) for p in PDF), 'Pages assembly manifest')
    for path,digest in runpy.run_path('scripts/assemble-family-bath-pages.py')['PINS'].items():
        need(actual[str(path)][1]==digest,'Family Bath artifact')
    return dict(site=sha(encode(manifest)),index=r['browser']['hash'],admission=r['admission'],
                result='DRY_ONLY', start=r['start'],end=r['end'])


if __name__=='__main__':
    need(os.environ['GITHUB_JOB']=='pages' and os.environ['RUNNER_ENVIRONMENT']=='github-hosted',
         'dry worker only')
    {'begin':begin, 'finish':finish}[sys.argv[1]]()
