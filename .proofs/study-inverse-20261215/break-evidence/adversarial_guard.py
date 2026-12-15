from pathlib import Path
import importlib.util, tempfile, json, hashlib
ROOT=Path('/workspace/scratch/80d276af2f8c/break-work')
spec=importlib.util.spec_from_file_location('guard',ROOT/'scripts/assemble-study-room-use-pages.py')
g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
def inv(p): return {str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in p.rglob('*') if x.is_file()}
results=[]
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);off=t/'off.json';off.write_text('{"admitted":false}')
 def fixture(name):
  p=t/name;(p/'assets').mkdir(parents=True);(p/'reference-house').mkdir();(p/'reference-house/index.html').write_text('<a href="/architecture/door.html">Bath</a>');(p/'ovids-house.pdf').write_bytes(b'pdf-witness');return p
 def reject(label,p,fn):
  before=inv(p)
  try:fn()
  except ValueError as e:results.append({'test':label,'result':'rejected','error':str(e)})
  else:raise AssertionError(label+' unexpectedly passed')
  assert inv(p)==before,label+' mutation'
 for i,name in enumerate(['room-use.html','room-use','assets/room-use-stale.js','assets/room-use-stale.css','assets/room-use-unexpected.txt']):
  p=fixture('stale'+str(i));(p/name).write_text('stale')
  reject('off admission rejects leftover '+name,p,lambda:g.assemble(p,off))
 for i,href in enumerate(['/architecture/room-use.html?old=1','#/architecture/room-use.html',' /architecture/room-use.html ','/architecture/%72oom-use.html','/architecture/room-use','/architecture/room-use/']):
  p=fixture('links'+str(i));(p/'reference-house/index.html').write_text(f'<a href="{href}">stale</a>')
  if href.startswith('#'):continue # local fragment is not an HTTP route
  reject('off admission rejects link '+href,p,lambda:g.assemble(p,off))
 # Distinct mixed-byte controls. Synthetic files test guard only; no release-byte claim.
 review=t/'review';(review/'assets').mkdir(parents=True)
 paths=['room-use.html','assets/room-use-abc.js','assets/room-use-def.css']
 for name in paths:(review/name).write_text(name)
 g.PINS={Path(n):hashlib.sha256((review/n).read_bytes()).hexdigest() for n in paths}
 for i,name in enumerate(paths):
  original=(review/name).read_bytes();(review/name).write_bytes(original+b'stale')
  p=fixture('mixed'+str(i));reject('mixed build '+name,p,lambda:g.stage(review,p));(review/name).write_bytes(original)
 p=fixture('good');before=inv(p);g.stage(review,p);assert set(inv(p))-set(before)==set(paths)
 results.append({'test':'exact three synthetic files stage without unrelated mutation','result':'pass'})
out={'head':'fda670ed47e294da8ea867d44df5e65084cbd9ef','scope':'Guard adversarial fixtures, synthetic asset bytes; does not prove release assets or browser behaviour','results':results}
Path('/workspace/scratch/80d276af2f8c/break-evidence/adversarial-guard.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
