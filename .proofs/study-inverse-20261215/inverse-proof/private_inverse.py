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
