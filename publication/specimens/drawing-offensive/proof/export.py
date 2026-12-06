#!/usr/bin/env python3
"""Export frozen SVGs without fit-to-page; report PDF geometry and font evidence."""
import argparse, hashlib, json, re, subprocess, xml.etree.ElementTree as ET
from pathlib import Path
import fitz
P=argparse.ArgumentParser()
P.add_argument('sources',nargs='+',type=Path)
P.add_argument('--output',required=True,type=Path)
args=P.parse_args(); args.output.mkdir(parents=True,exist_ok=True)
MM=72/25.4

def mm(value):
 m=re.fullmatch(r'([\d.]+)mm',value or '')
 if not m: raise ValueError('Explicit mm SVG width and height required: '+str(value))
 return float(m[1])

pins={'Regular':'4644c81b86ec9caaa76b634889968ed3c4f4f52f054855933acc7c2b21e53b0f','Bold':'9214b9d95e4231c609802815c2646c98174e2102d0d37f88978a7f8e71006e6a'}
font_pins={}
for face,expected in pins.items():
 font=Path(subprocess.run(['fc-match','-f','%{file}',f'Source Sans 3:style={face}'],capture_output=True,text=True,check=True).stdout)
 actual=hashlib.sha256(font.read_bytes()).hexdigest()
 if actual!=expected: raise ValueError(f'Pinned SourceSans3 {face} unavailable or substituted: {font}')
 font_pins[face]={'path':str(font),'sha256':actual}
reports=[]
for src in args.sources:
 src=src.resolve(); tree=ET.parse(src).getroot()
 width,height=mm(tree.get('width')),mm(tree.get('height'))
 stem=src.stem; out=args.output/stem; out.mkdir(exist_ok=True)
 pdf=out/(stem+'.pdf')
 frozen=out/'frozen-source.svg'; frozen.write_bytes(src.read_bytes())
 subprocess.run(['inkscape',str(frozen),'--export-type=pdf','--export-area-page','--export-filename='+str(pdf)],check=True,capture_output=True)
 doc=fitz.open(pdf); page=doc[0]
 actual=[page.rect.width/MM,page.rect.height/MM]
 if len(doc)!=1 or max(abs(actual[i]-[width,height][i]) for i in range(2))>.02: raise ValueError('PDF page geometry changed')
 fonts=page.get_fonts(full=True)
 spans=[s for b in page.get_text('dict')['blocks'] if 'lines' in b for l in b['lines'] for s in l['spans'] if s['text'].strip()]
 tiny=[{'text':s['text'],'pt':s['size']} for s in spans if s['size']<6.49]
 outside=[s['text'] for s in spans if not page.rect.contains(fitz.Rect(s['bbox']))]
 strokes=sorted(set(round(d['width']/MM,4) for d in page.get_drawings() if d.get('width') and d.get('color') is not None))
 for dpi in [96,150]: page.get_pixmap(dpi=dpi,alpha=False).save(out/(stem+f'-{dpi}dpi.png'))
 # 100mm square centre crop at 300dpi, preserves physical magnification.
 cx,cy=page.rect.width/2,page.rect.height/2
 crop=fitz.Rect(max(0,cx-50*MM),max(0,cy-50*MM),min(page.rect.width,cx+50*MM),min(page.rect.height,cy+50*MM))
 page.get_pixmap(dpi=300,clip=crop,alpha=False).save(out/(stem+'-centre-300dpi.png'))
 if any('SourceSans3-' not in f[3] for f in fonts): raise ValueError('Unexpected fallback font in exported candidate PDF')
 font_evidence=subprocess.run(['pdffonts',str(pdf)],check=True,capture_output=True,text=True).stdout
 (out/'pdffonts.txt').write_text(font_evidence)
 r={'source':str(src),'sourceSha256':hashlib.sha256(frozen.read_bytes()).hexdigest(),'frozenSource':str(frozen),'pdf':str(pdf),'pdfSha256':hashlib.sha256(pdf.read_bytes()).hexdigest(),'pageMm':actual,'expectedPageMm':[width,height],'fontResources':fonts,'textSpanCount':len(spans),'minimumTextPt':min([s['size'] for s in spans],default=None),'typeBelow6_5pt':tiny,'textOutsidePage':outside,'pdfStrokeWidthsMm':strokes,'fontEvidence':font_evidence,'limits':'Digital proof only. Centre crop is a technical sample, not a whole-drawing visual verdict. Physical printing and intended binding not inspected.'}
 (out/'checks.json').write_text(json.dumps(r,indent=2)); reports.append(r)
(args.output/'manifest.json').write_text(json.dumps({'inkscape':subprocess.run(['inkscape','--version'],capture_output=True,text=True,check=True).stdout.strip(),'fontPins':font_pins,'inputs':reports},indent=2))
print(json.dumps([{'pdf':r['pdf'],'pageMm':r['pageMm'],'minimumTextPt':r['minimumTextPt'],'typeFailures':len(r['typeBelow6_5pt']),'outsideText':len(r['textOutsidePage'])} for r in reports],indent=2))
