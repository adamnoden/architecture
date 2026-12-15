# Private Study inverse

Candidate: `fda670ed47e294da8ea867d44df5e65084cbd9ef` (PR1789), not a released Study head. Main observed `5c3633b0a45061d7a59423e16f4c57b0ec621a04`. Both tracked candidate admission and production pins remain false/empty. There is no source inverse to apply against this actual off head.

Minimal hypothetical admitted-source inverse is one Boolean, `project/ade/room-use-pages-admission.json`: `admitted:true` → `admitted:false`. Do not revert the whole Study PR: that could disturb independent later changes. Keep the reviewed pins and source code inert; remove the route and its assets by assembling a **fresh** ordinary Pages output. The assembler intentionally refuses an old output containing a Study route or reserved assets. It does not delete them in place.

## Reproduce privately

Use an independent clone at the exact candidate and locked dependencies. Build the actual stage without changing a source gate:

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 node --max-old-space-size=768 node_modules/vite/bin/vite.js build --config project/ade/browser-editor/vite.room-use.config.ts --outDir /absolute/private/study-stage
python /absolute/private/private_inverse.py /absolute/checkout /absolute/private/study-stage /absolute/private/proof --render
```

The helper imports the exact candidate guard and injects only the freshly built stage pins in its private Python process. The rendered on/off reader outputs use environment flags; no tracked gate is changed. It writes manifests and the exact delta to `inverse-receipt.json`.

The helper runs the unchanged Family Bath assembler against both fresh outputs and compares the exact files. Browser proof must cover normal reader → Study, direct link, retained tab, reload, real stored draft and re-admission; then Family Bath save/reload with its actual bytes.

## Expected inverse and limits

The Reference House Study entry disappears. `/room-use.html`, `/room-use/`, and `assets/room-use-*` are absent from fresh output. No saved browser data is cleared by assembly. Returning the same admitted assets can recover the same Study draft; newer source identities must hold older drafts according to the existing application contract. Family Bath has a distinct draft namespace and admission.

The loaded old tab still has its JavaScript and may save a draft after withdrawal. A reload/direct navigation reaches the absent route on the inverse server. Static withdrawal cannot revoke already loaded code or guarantee cache eviction. No private pass establishes production operator authority.

Technical Edition and Primer bytes require independent actual PDF readback; this helper never substitutes sentinels. A new candidate SHA or asset bytes requires stage/native identity, inverse manifest, saved-state and Chrome proofs again. A change only to the handoff requires cold reproduction again.

## Private helper (copy as private_inverse.py)

```python
"""Private only: exact-head Study on/off assembly; never alters tracked admission.

Run: python private_inverse.py CHECKOUT STUDY_STAGE OUTPUT [--render]
Dependencies: the checkout's locked npm tooling. --render runs ordinary VitePress
twice into fresh directories. No PDF is fabricated, downloaded, or published.
"""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys

HEAD = 'fda670ed47e294da8ea867d44df5e65084cbd9ef'
root, stage, output = map(lambda x: Path(x).resolve(), sys.argv[1:4])
assert subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip() == HEAD
assert subprocess.check_output(['git', 'diff', '--name-only'], cwd=root, text=True).strip() == ''
assert json.loads((root/'project/ade/room-use-pages-admission.json').read_text()) == {'admitted': False}
output.mkdir(parents=True, exist_ok=True)
def inventory(folder):
    return {p.relative_to(folder).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(folder.rglob('*')) if p.is_file()}
def load(name):
    spec = importlib.util.spec_from_file_location(name, root/'scripts'/f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
guard = load('assemble-study-room-use-pages')
pins = inventory(stage)
guard.PINS = {Path(k): v for k, v in pins.items()}
guard.require_pins()
on, off = output/'on-site', output/'off-site'
if '--render' in sys.argv:
    for enabled, site in [(True,on),(False,off)]:
        assert not site.exists(), f'Fresh output required: {site}'
        subprocess.run(['npm','run','docs:build','--','--outDir',str(site)],cwd=root,check=True,
            env={**os.environ,'NODE_OPTIONS':'--max-old-space-size=1536',
                 'OVID_FAMILY_BATH_PAGES_ADMITTED':'true',
                 'OVID_STUDY_ROOM_USE_PAGES_ADMITTED':str(enabled).lower()})
assert on.is_dir() and off.is_dir()
family = load('assemble-family-bath-pages')
for site in (on, off):
    if not (site/'door.html').exists():
        family.assemble(site)
gate = output/'private-study-admission.json'
gate.write_text('{"admitted":true}\n')
guard.require_reference_house_link(on, True)
guard.stage(stage, on)
before = inventory(on)
# The inverse is exactly the Boolean change below. It is deliberately outside
# the tracked checkout; current production admission is already false.
gate.write_text('{"admitted":false}\n')
guard.assemble(off, gate)
after = inventory(off)
assert not any(p == 'room-use.html' or p.startswith('room-use/') or
               p.startswith('assets/room-use-') for p in after)
removed = sorted(set(before)-set(after))
added = sorted(set(after)-set(before))
changed = sorted(p for p in before.keys() & after.keys() if before[p]!=after[p])
assert all(before[p] == after[p] for p in before.keys() & after.keys()
           if p.startswith('assets/ade-door/') or p == 'door.html')
receipt = {'head':HEAD,'privateFixture':True,'productionAdmission':False,
           'stagePins':pins,'before':before,'after':after,'removed':removed,
           'added':added,'changed':changed,'pdfBuildNotRun':True,
           'inverse':'project/ade/room-use-pages-admission.json admitted:true -> false; fresh ordinary Pages build',
           'loadedTabLimitation':'Already loaded static JavaScript remains usable until navigation/reload; no revocation channel exists.'}
(output/'inverse-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps({k:v for k,v in receipt.items() if k not in ['before','after']},indent=2))
```

## Browser supplement (v2)

The assembly above is unchanged from v1. Run this supplement in an independent checkout/profile after reproducing the ordinary on/off assembly. The tested engine is Chromium 158.0.8127.0, through Playwright 1.62.0; report that exact engine, not a branded Google Chrome pass.

Create an isolated tools directory outside the source checkout; copy package.json and package-lock.json below into it, then:

```sh
npm ci --no-audit --no-fund
node --input-type=module -e "import chromium from '@sparticuz/chromium'; console.log(await chromium.executablePath());"
python -m pip install playwright==1.62.0
```

The extractor prints `/tmp/chromium` on this Linux executor. The lifecycle script below explicitly launches that extracted binary, uses a fresh context with service workers blocked, validates the actual asset receipt and serves both outputs at the same private origin under `/architecture/`. Run it with absolute paths:

```sh
python lifecycle.py --candidate /absolute/private/proof/on-site --inverse /absolute/private/proof/off-site --receipt /absolute/private/proof/inverse-receipt.json --out /absolute/private/browser-proof
```

The receipt is generated by your own independent assembly, not copied from another worker. Expected result is ten lifecycle checks, including actual Study and Bath saves, route404/reload, kept history on same-revision re-admission, stale-source hold and the adverse loaded-tab save. This supplemental test does not alone cover the normal reader link path; the separate browser lane owns that path and old VitePress tab routing.

### Tools package.json

```json
{
  "dependencies": {
    "@sparticuz/chromium": "^158.0.1"
  }
}
```

### Tools package-lock.json

```json
{
  "name": "chrome-tools",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "dependencies": {
        "@sparticuz/chromium": "^158.0.1"
      }
    },
    "node_modules/@sparticuz/chromium": {
      "version": "158.0.1",
      "resolved": "https://registry.npmjs.org/@sparticuz/chromium/-/chromium-158.0.1.tgz",
      "integrity": "sha512-Dke+49EVhHZTFiaNV65V7+U0WCQMvQp1cDSs14zy5lSPu5hQgkv0Z13L9JOCfTKMGImHEhN9R/BlOugLE+G5Vw==",
      "license": "MIT",
      "dependencies": {
        "modern-tar": "^0.8.7"
      },
      "engines": {
        "node": "^22.17.0 || ^24.0.0 || >=26.0.0"
      }
    },
    "node_modules/modern-tar": {
      "version": "0.8.7",
      "resolved": "https://registry.npmjs.org/modern-tar/-/modern-tar-0.8.7.tgz",
      "integrity": "sha512-q17gyzLiCw2wf/Rcl5c3EA5ynB2hOHb5+qMpbaILOQBaTiBx9bumfXC5sMk0wQrVoLtlBhW77dJTnLArlczsGg==",
      "license": "MIT",
      "engines": {
        "node": ">=18.0.0"
      }
    }
  }
}
```

### lifecycle.py

```python
"""Real Chrome same-origin Study withdrawal/readmission; never contacts production."""
import argparse, hashlib, http.server, json, shutil, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
p=argparse.ArgumentParser();p.add_argument('--candidate',type=Path,required=True);p.add_argument('--inverse',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
S='ovid-room-use-draft/1';D='ovid-family-bath-door-session/1'
receipt=json.loads(a.receipt.read_text());assert receipt['head']=='fda670ed47e294da8ea867d44df5e65084cbd9ef'
for relative,expected in receipt['stagePins'].items():
 assert hashlib.sha256((a.candidate/relative).read_bytes()).hexdigest()==expected
 assert not (a.inverse/relative).exists()
bath_pins={key:value for key,value in receipt['before'].items() if key=='door.html' or key.startswith('assets/ade-door/')}
assert len(bath_pins)==4
for relative,expected in bath_pins.items():
 for site in (a.candidate,a.inverse):assert hashlib.sha256((site/relative).read_bytes()).hexdigest()==expected

active=a.candidate.resolve()
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(active.parent),**kw)
 def translate_path(self,path):
  path=path.split('?',1)[0]
  if not path.startswith('/architecture/'):return str(active/'__missing__')
  return str(active/path[len('/architecture/'):])
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}/architecture/'
def raw(page,key):return page.evaluate('(k)=>localStorage.getItem(k)',key)
def digest(value):return hashlib.sha256(value.encode()).hexdigest()
def door_save(page,centre):
 page.locator('#edit-position').click();page.locator('#door-centre').fill(str(centre));page.locator('#review').click();expect(page.locator('#commit')).to_be_enabled();page.locator('#commit').click();page.wait_for_function('(k)=>localStorage.getItem(k)!==null',arg=D);expect(page.locator('#saved-position')).to_contain_text(str(centre));return raw(page,D)
checks=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox']);context=browser.new_context(service_workers='block');study=context.new_page();door=context.new_page()
  study.goto(origin+'room-use.html');expect(study.locator('#plan svg')).to_be_visible();study.locator('#find-study').click();study.locator('#room-use').select_option('dry-reading-room');study.locator('#review').click();expect(study.locator('#commit')).to_be_enabled();study.locator('#commit').click();expect(study.locator('#plan-status')).to_have_attribute('data-mode','kept');study_raw=raw(study,S)
  study.reload();expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,S)==study_raw;checks.append('real-study-keep-and-reload')
  door.goto(origin+'door.html');expect(door.locator('#plan svg')).to_be_visible();door_raw=door_save(door,5700);assert raw(door,S)==study_raw;checks.append('family-bath-save-does-not-write-study-key')
  # A loaded tab remains resident. Preserve it separately while checking cold routes.
  resident=context.new_page();resident.goto(origin+'room-use.html');expect(resident.locator('#plan svg')).to_be_visible();active=a.inverse.resolve()
  cold=context.new_page();assert cold.goto(origin+'room-use.html').status==404;assert raw(cold,S)==study_raw;assert raw(cold,D)==door_raw;checks.append('rollback-direct404-preserves-both-byte-strings')
  assert study.reload().status==404;assert raw(study,S)==study_raw;checks.append('rollback-reload404-preserves-study-history')
  assert resident.locator('#plan svg').count()==1;checks.append('already-open-study-stays-resident-until-reload')
  door.reload();expect(door.locator('#saved-position')).to_contain_text('5700');assert raw(door,D)==door_raw;door_new=door_save(door,5800);door.reload();expect(door.locator('#saved-position')).to_contain_text('5800');assert raw(door,S)==study_raw;assert raw(door,D)==door_new;checks.append('family-bath-keep-and-reload-during-rollback')
  active=a.candidate.resolve();study.goto(origin+'room-use.html');expect(study.locator('#plan-status')).to_have_attribute('data-mode','kept');expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,S)==study_raw;assert raw(study,D)==door_new;checks.append('same-revision-readmission-restores-study-byte-identically')
  study.locator('#draft-undo').click();expect(study.locator('#plan-status')).to_have_attribute('data-use','study');study.locator('#draft-redo').click();expect(study.locator('#plan-status')).to_have_attribute('data-use','dry-reading-room');assert raw(study,D)==door_new;checks.append('study-undo-redo-history-survives-without-touching-family-bath')
  study.screenshot(path=str(a.out/'readmitted-study.png'));door.screenshot(path=str(a.out/'family-bath-after-rollback.png'))
  # Independent profile falsifier: static withdrawal cannot revoke resident code.
  independent=browser.new_context(service_workers='block');old=independent.new_page();old.goto(origin+'room-use.html');expect(old.locator('#plan svg')).to_be_visible();old.locator('#find-study').click();active=a.inverse.resolve();old.locator('#room-use').select_option('dry-reading-room');old.locator('#review').click();expect(old.locator('#commit')).to_be_enabled();old.locator('#commit').click();expect(old.locator('#plan-status')).to_have_attribute('data-mode','kept');assert raw(old,S) is not None;assert old.reload().status==404;checks.append('separate-profile-resident-tab-can-still-save-during-withdrawal');independent.close()
  # Corrupt only the saved revision as an adverse fixture, not the release head.
  active=a.candidate.resolve();stale=json.loads(study_raw);stale['sourceRevision']='0'*64;stale_raw=json.dumps(stale);study.evaluate('([k,v])=>localStorage.setItem(k,v)',[S,stale_raw]);study.reload();expect(study.locator('#draft-status')).to_contain_text('could not be verified');assert raw(study,S)==stale_raw;assert raw(study,D)==door_new;expect(study.locator('#export')).to_be_disabled();checks.append('stale-saved-source-held-without-overwriting-either-namespace')
  result={'head':'fda670ed47e294da8ea867d44df5e65084cbd9ef','chrome':browser.version,'stagePins':receipt['stagePins'],'familyBathPins':bath_pins,'inverseReceiptSha256':hashlib.sha256(a.receipt.read_bytes()).hexdigest(),'checks':checks,'study_checkpoint_sha256':digest(study_raw),'family_bath_before_sha256':digest(door_raw),'family_bath_after_sha256':digest(door_new),'limit':'Same-revision readmission. A changed sourceRevision rejects stale Study history without overwriting it. Resident loaded tabs remain usable until reload.'};(a.out/'results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2));browser.close()
finally:server.shutdown()
```
