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
