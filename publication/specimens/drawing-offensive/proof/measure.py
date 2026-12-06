#!/usr/bin/env python3
"""Measure exported vector shell against independently supplied world span."""
import argparse,json
import fitz
p=argparse.ArgumentParser(); p.add_argument('pdf');p.add_argument('--shell-mm',nargs=4,type=float,required=True,metavar=('X','Y','WIDTH','HEIGHT'));p.add_argument('--world-mm',type=float,default=12000);p.add_argument('--scale',type=int,required=True);p.add_argument('--side',choices=['left','right']); a=p.parse_args()
k=72/25.4;page=fitz.open(a.pdf)[0];x,y,w,h=a.shell_mm
rect=fitz.Rect(x*k,y*k,(x+w)*k,(y+h)*k)
# Read actual PDF path bounds; ignore SVG metadata and text.
bounds=[d['rect'] for d in page.get_drawings() if d['rect'].intersects(rect)]
xs=[v/k for r in bounds for v in [r.x0,r.x1] if x-.02<=v/k<=x+w+.02]
ys=[v/k for r in bounds for v in [r.y0,r.y1] if y-.02<=v/k<=y+h+.02]
measure={'xSpanMm':max(xs)-min(xs),'ySpanMm':max(ys)-min(ys),'expectedSpanMm':a.world_mm/a.scale,'boundsMm':[min(xs),min(ys),max(xs),max(ys)],'pathCount':len(bounds)}
measure['scalePass']=all(abs(measure[s]-a.world_mm/a.scale)<.03 for s in ['xSpanMm','ySpanMm'])
if a.side: measure['shellGutterClearanceMm']=page.rect.width/k-(x+w) if a.side=='left' else x
print(json.dumps(measure,indent=2))
if not measure['scalePass']:raise SystemExit('Actual exported vector extent fails expected architectural scale')
