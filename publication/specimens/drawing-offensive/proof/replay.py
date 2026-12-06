#!/usr/bin/env python3
"""Check repeated export's visible result; timestamps are not drawing identity."""
import argparse,hashlib,json,subprocess,tempfile
from pathlib import Path
import fitz
p=argparse.ArgumentParser();p.add_argument('svg',type=Path);p.add_argument('pdf',type=Path);a=p.parse_args()
def signature(path):
 doc=fitz.open(path); page=doc[0]
 return {'pages':len(doc),'rect':list(page.rect),'text':page.get_text(),'raster150Sha256':hashlib.sha256(page.get_pixmap(dpi=150,alpha=False).samples).hexdigest()}
with tempfile.TemporaryDirectory() as d:
 fresh=Path(d)/'replay.pdf'
 subprocess.run(['inkscape',str(a.svg.resolve()),'--export-type=pdf','--export-area-page','--export-filename='+str(fresh)],check=True,capture_output=True)
 expected,actual=signature(a.pdf),signature(fresh)
 print(json.dumps({'match':expected==actual,'reference':expected,'replay':actual,'limits':'Visual raster/text/page determinism; PDF timestamps and object numbering excluded.'},indent=2))
 if expected!=actual:raise SystemExit('Repeated export differs')
