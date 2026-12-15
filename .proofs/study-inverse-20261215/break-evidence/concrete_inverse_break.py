from pathlib import Path
import tempfile, subprocess, shutil, json, importlib.util, hashlib
root=Path('/workspace/scratch/80d276af2f8c/break-work'); proof=root.parent/'inverse-proof'; evidence=root.parent/'break-evidence'
def run(*args,cwd):return subprocess.check_output(args,cwd=cwd,text=True).strip()
def inv(path):return {str(p.relative_to(path)):hashlib.sha256(p.read_bytes()).hexdigest() for p in path.rglob('*') if p.is_file()}
spec=importlib.util.spec_from_file_location('guard',root/'scripts/assemble-study-room-use-pages.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
receipt=json.loads((proof/'inverse-receipt.json').read_text());g.PINS={Path(p):v for p,v in receipt['stagePins'].items()}
results=[]
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);src=t/'source';src.mkdir();run('git','init','-q',cwd=src)
 for name in ['project/ade/room-use-pages-admission.json','scripts/assemble-study-room-use-pages.py','README.md']:
  p=src/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/name,p)
 gate=src/'project/ade/room-use-pages-admission.json';gate.write_text(gate.read_text().replace('false','true'))
 run('git','add','.',cwd=src);run('git','-c','user.name=Private','-c','user.email=private@example.invalid','commit','-qm','Hypothetical admitted source',cwd=src)
 gate.write_text(gate.read_text().replace('true','false'));patch=run('git','diff','--full-index','--binary',cwd=src)+'\n';(evidence/'minimal-hypothetical-inverse.patch').write_text(patch);run('git','checkout','--','.',cwd=src)
 # Concurrent unrelated source changes remain, including same assembler file retained pins/source.
 for name in ['README.md','scripts/assemble-study-room-use-pages.py']:
  p=src/name;p.write_text(p.read_text()+'\n# independent unrelated change witness\n')
 before={name:hashlib.sha256((src/name).read_bytes()).hexdigest() for name in ['README.md','scripts/assemble-study-room-use-pages.py']}
 subprocess.run(['git','apply','--check',str(evidence/'minimal-hypothetical-inverse.patch')],cwd=src,check=True);subprocess.run(['git','apply',str(evidence/'minimal-hypothetical-inverse.patch')],cwd=src,check=True)
 assert json.loads(gate.read_text())=={'admitted':False}
 assert before=={name:hashlib.sha256((src/name).read_bytes()).hexdigest() for name in before}
 assert run('git','diff','--name-only',cwd=src).splitlines()==['README.md','project/ade/room-use-pages-admission.json','scripts/assemble-study-room-use-pages.py']
 results.append({'test':'one-Boolean full-index inverse preserves unrelated README and assembler source bytes','result':'pass','preserved':before})
 # Actual candidate-stage bytes copied from assembled on output; independent byte-failure tests.
 stage=t/'stage';(stage/'assets').mkdir(parents=True)
 for name in receipt['stagePins']:shutil.copyfile(proof/'on-site'/name,stage/name)
 for i,name in enumerate(receipt['stagePins']):
  p=stage/name;original=p.read_bytes();p.write_bytes(original+b'\n/* mixed build witness */')
  site=t/('mixed'+str(i));(site/'assets').mkdir(parents=True);prior=inv(site)
  try:g.stage(stage,site)
  except ValueError as error:assert 'digest differs' in str(error)
  else:raise AssertionError('mixed build accepted '+name)
  assert inv(site)==prior;p.write_bytes(original);results.append({'test':'actual mixed artifact '+name,'result':'rejected without mutation'})
 # Exact live output copied unchanged; off switch may NOT be used as destructive cleanup.
 stale=shutil.copytree(proof/'on-site',t/'stale');prior=inv(stale);off=t/'off.json';off.write_text('{"admitted":false}')
 try:g.assemble(stale,off)
 except ValueError as error:assert 'reserved Study room-use route' in str(error)
 else:raise AssertionError('off silently accepted live output')
 assert inv(stale)==prior;results.append({'test':'off assembly rejects actual on-output unchanged, requires clean rebuild','result':'pass'})
out={'candidate':receipt['head'],'patchScope':'Hypothetical true->false only; actual candidate already false','actualStagePins':receipt['stagePins'],'results':results}
(evidence/'concrete-inverse-break.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
