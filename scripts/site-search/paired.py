"""Within-worker measurements only. Separate-boot equivalence is a distinct question."""
from contextlib import chdir
from datetime import datetime
import os
from pathlib import Path
import platform
import subprocess
import tempfile

from run import (cold, provider, HERE, SITE, HOME, ORIGINAL, CONTROL, ORDERED,
                 need, sha, encode, gather, now, libraries, validate_ui)


def tracked(source):
    # Check each real blob, mode and link count, including ignored-by-index tricks.
    rows = cold.tracked(source['tree'])
    cold.inventory(rows)
    return sha(encode(rows))


def manifest(files):
    return {k: [len(v), sha(v)] for k, v in files.items()}


def binding():
    return dict(boot=sha(Path('/proc/sys/kernel/random/boot_id').read_bytes()),
                job=os.environ['GITHUB_JOB'], runner=os.environ['RUNNER_NAME'],
                machine=platform.machine(), admission=os.getenv('OVID_FAMILY_BATH_PAGES_ADMITTED'),
                root=str(Path.cwd()))


def browser():
    return provider.strict_json(subprocess.check_output(
        ['node', str(HERE/'browser.mjs'), str(SITE)], timeout=180))


def pristine():
    need(not any(os.path.lexists(p) for p in (SITE, HOME, '.vitepress/cache')), 'warm outputs')


def reference(source, runtime):
    """Original CLI in a new checkout with a private npm install, no job spoofing."""
    primary = Path.cwd()
    env = binding()
    need(str(primary) == os.environ['GITHUB_WORKSPACE'] and
         os.environ['RUNNER_ENVIRONMENT'] == 'github-hosted', 'wrong workspace')
    with tempfile.TemporaryDirectory(dir=os.environ['RUNNER_TEMP']) as tmp:
        root = Path(tmp)/'reference'
        # Share only immutable Git objects. Never share index, installed packages or outputs.
        subprocess.run(['git','clone','--shared','--no-checkout',str(primary),str(root)],check=True)
        with chdir(root):
            subprocess.run(['git','checkout','--detach',source['merge']],check=True)
            pristine()
            need(not os.path.lexists('node_modules') and cold.event()==source, 'dirty reference')
            before = tracked(source)
            subprocess.run(['npm','ci','--no-audit','--no-fund'],check=True,timeout=300)
            pristine()
            need(cold.event()==source and tracked(source)==before, 'installation drift')
            ref = dict(source=source, binding=binding(), runtime=runtime(), tracked=before,
                       upstream=libraries(), role='serial', decision='FULL_COLD')
            js = """import {prepare} from './scripts/site-search/install.mjs'
console.log(JSON.stringify(prepare(process.cwd(),'control')))"""
            ref['patch'] = provider.strict_json(subprocess.check_output(
                ['node','--input-type=module','-e',js]))
            cli = Path('node_modules/vitepress/bin/vitepress.js').absolute()
            need(cli.resolve(strict=True)==cli and cli.stat().st_nlink==1 and
                 cold.file_hash(cli)=='e31a81290d3be87ff6ee5709c560083ac6fde9ef01b9036d3407fee5edb7d01d',
                 'reference CLI')
            ref['prepared'] = libraries()
            ref['start'] = now()
            subprocess.run(['node',str(cli),'build','.'],check=True,timeout=360)
            ref['end'] = now()
            site = gather(SITE)
            ref['browser'] = browser()
            need(site==gather(SITE) and ref['prepared']==libraries() and ref['runtime']==runtime()
                 and cold.event()==source and ref['binding']==binding() and tracked(source)==before,
                 'serial changed during review')
            ref['manifest'] = manifest(site)
    need(binding()==env, 'workspace drift')
    return ref, site


def same_pair(r, site, role):
    s = r['serial']
    b, a = r['binding'], s['binding']
    need(b['root']!=a['root'] and b==dict(a,root=b['root']) and b['job']==role
         and b['admission']==('true' if role=='pages' else None)
         and b['boot']==r['boot'] and provider.valid_digest(b['boot']) and b['runner']
         and r['role']==role and s['role']=='serial' and s['decision']==r['decision']=='FULL_COLD',
         'pair identity')
    need(all(s[k]==r[k] for k in ('source','runtime','tracked','upstream','browser'))
         and r['runtime']['kernel'] and r['runtime']['node']=='v24.24.0'
         and provider.valid_digest(r['tracked']) and r['tracked']==r['finalTracked']
         and s['manifest']==manifest(site), 'pair source, kernel, browser or output drift')
    need(datetime.fromisoformat(s['start']) < datetime.fromisoformat(s['end'])
         <= datetime.fromisoformat(r['start']) < datetime.fromisoformat(r['end']), 'pair chronology')
    for info, host, install, expected in ((s,a,s['patch'],CONTROL),(r,b,r['patch'],ORDERED)):
        orig = install['original']
        url = (Path(host['root'])/'node_modules/minisearch/dist/es/index.js').as_uri()
        need(orig==dict(r['patch']['original'],url=url) and orig['hashes'][-1]==ORIGINAL
             and install['installed']==dict(orig,hashes=orig['hashes'][:-1]+[expected])
             and info['prepared']!=info['upstream'], 'wrong transform')
    ui = r['browser']
    validate_ui(ui, {'site/'+k:v for k,v in site.items()})
    tied = ui['tied']
    rank, score = (325,3.5712853524733577) if role=='pages' else (324,3.571230282318774)
    need(tied==[dict(id='/architecture/computational/g01-cases/'+prefix+'#architectural-grammar-moved',
                     rank=rank+i,score=score) for i,prefix in enumerate(('76-dean-street',''))],
         'unexpected tie')
    return dict(role=role, kernel=r['runtime']['kernel'], files=len(site), index=ui['hash'],
                ranking=sha(encode(ui['results'])), site=sha(encode(s['manifest'])))
