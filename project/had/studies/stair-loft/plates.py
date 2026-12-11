"""Draw the private comparison from the exact verified trial results; no geometry is authored here."""
import json, math, pathlib
from html import escape
import sys
D=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else pathlib.Path(__file__).parent)
j=json.loads((D/'results.json').read_text())
native=json.loads((D/'basis.json').read_text())['lower']
plans={c['id']:c for c in j['cases']}
A=plans['A-west-stacked-rise-1950']; B=plans['B-gallery-rise-2100']; P=plans['A-fixed-eaves-pitch-71']
base=plans['A-retained-roof-adverse']
S=['''<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188" role="img" aria-labelledby="title desc"><title id="title">Ovid’s House, alternative loft stairs</title><desc id="desc">Two dimensioned plan and section studies compare a stacked west straight stair and a west gallery stair with different roof outlines. Neither route is an adopted design.</desc>
<defs><pattern id="cut" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M-2 2L2-2M0 9L9 0M7 11L11 7" stroke="#6a6761" stroke-width=".7"/></pattern></defs>
<style>
text{fill:#252821;font-family:"Liberation Sans",sans-serif;stroke:none;font-size:16px}
.title{font-family:"Liberation Serif",serif;font-size:47px}.chapter{font-weight:700;font-size:14px;letter-spacing:2px}.subtitle{font-size:19px}.name{font-family:"Liberation Serif",serif;font-size:28px}.label{font-size:14px}.small{font-size:12px}.note{font-size:17px}.quiet{fill:#5c645b}
.ink,.light,.fine,.walk,.hold,.roof,.base,.dimension,.edge{stroke:#282c23;stroke-width:2;fill:none;stroke-linecap:square;stroke-linejoin:miter}
.light{stroke:#9a9e94;stroke-width:1.3}.fine{stroke-width:1}.walk{stroke:#24604e;stroke-width:3}.hold{stroke:#9e503c;stroke-width:2.5}.roof{stroke-width:2.6}.base{stroke:#8b8e84;stroke-dasharray:8 5;stroke-width:1.4}.dimension{stroke-width:1;stroke:#505650}.edge{stroke:#282c23;stroke-width:2.5}.wash{fill:#e8eee8;stroke:#567269;stroke-width:1.1}.rose{fill:#f1e4de;stroke:#a36555;stroke-width:1}.floor{fill:url(#cut);stroke:#595e54;stroke-width:1}.paper{fill:#fbfaf6}.rule{stroke:#aaa99d;stroke-width:1}
</style><rect class="paper" width="1680" height="1188"/>''']
def n(x): return format(x,'.3f').rstrip('0').rstrip('.') if abs(x)>.0001 else '0'
def points(pl):return ' '.join(','.join(map(n,p)) for p in pl)
def txt(x,y,value,cls='',anchor='start'):
 S.append(f'<text class="{cls}" x="{n(x)}" y="{n(y)}" text-anchor="{anchor}">{escape(str(value))}</text>')
def poly(pl,cls):S.append(f'<polyline class="{cls}" points="{points(pl)}"/>')
def line(a,b,cls='ink'): poly([a,b],cls)
def rect(x,y,w,h,cls):S.append(f'<rect class="{cls}" x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}"/>')
def dot(x,y,color='#24604e'): S.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="4.2" fill="{color}"/>')
def pretty(value):return f'{value:,.0f}'
def label(x,y,name,detail):
 txt(x,y,name,'chapter');txt(x,y+24,detail,'label quiet')
def plan(c,left,top):
 sec=c['section']; gp=c['plan']; x0,x1=0,4600; y0,y1=2330,9390; k=.045
 def p(x,y):return(left+(x-x0)*k,top+(y1-y)*k)
 def b(q,cl):
  x,y,w,h=q; a=p(x,y+h); rect(a[0],a[1],w*k,h*k,cl)
 for w in gp['firstWalls']:
  x,y=w['a'];xx,yy=w['b']; t=w['thicknessMm']
  if x==xx and 0<=x<=x1:
   u=max(y0,min(y,yy));v=min(y1,max(y,yy))
   if u<v:b([x-t/2,u,t,v-u],'floor')
  elif y==yy and y0<=y<=y1:
   u=max(x0,min(x,xx));v=min(x1,max(x,xx))
   if u<v:
    cuts=[(u,v)]
    # The Bed 4 opening is drawn from the source-bound existing room path's x and native door width.
    openings=[o for o in json.loads((D/'north200.json').read_text())['stages']['stairRoute']['case']['openings'] if o['hostId']==w['id']]
    for o in openings:
     l=o['centreMm']-o['widthMm']/2;h=o['centreMm']+o['widthMm']/2
     cuts=[piece for a,z in cuts for piece in [(a,min(z,l)),(max(a,h),z)] if piece[0]<piece[1]]
    for a,z in cuts:b([a,y-t/2,z-a,t],'floor')
 for q in gp['firstStairOpening']: b(q,'base')
 x,y,w,run=gp['flight']
 b(gp['bottom'],'wash')
 b(gp['flight'],'wash' if c['geometryPass'] else 'rose')
 b(gp['opening'],'base')
 for yy,z in sec['stairTreads']:line(p(x,yy),p(x+w,yy),'fine')
 for q in gp['routeRects']: b(q,'light')
 poly([p(*q) for q in gp['fromLower']],'walk')
 path=[v for v in json.loads((D/'north200.json').read_text())['stages']['stairRoute']['case']['occupation']['routes'] if v['id']=='top-to-bed4-door'][0]['pointsXYMm']
 pp=[p(*q) for q in path]; poly(pp,'hold' if gp['blockedExistingPaths'] else 'light')
 for e in gp['blockedExistingPaths']:
  o=e['overlapXYWHMm']; q=p(o[0]+o[2]/2,o[1]+700);dot(*q,'#9e503c')
 x,y=p(x+w/2,y+run*.45);txt(x,y,'UP ↑','small','middle')
 y=p(0,9100)[1]+4; txt(left-20,y,'↑','small','middle');txt(left-20,y+16,'N','small','middle')
 # Indicative near-side only; the full outboard body is checked in plan before the aperture.
 a=p(300,2450); b2=p(1300,2450);line(a,b2);txt(b2[0]+8,b2[1]+4,'1 m','small')
def loftplan(c,left,top):
 gp=c['plan']; x0,x1=650,4050;y0,y1=7600,9410;k=.064
 def p(x,y):return(left+(x-x0)*k,top+(y1-y)*k)
 for q in sorted(gp['loftDeck'],key=lambda b:b[2],reverse=True):
  x,y,w,h=q;a=p(x,y+h);rect(*a,w*k,h*k,'wash')
 x,y,w,h=gp['opening']; tailY=max(y,7600);a=p(x,y+h);rect(*a,w*k,(y+h-tailY)*k,'base')
 poly([p(*q) for q in gp['loftRoute']],'walk')
 for x,y in gp['loftRoute']:dot(*p(x,y))
def exitplan(c,left,top):
 k=.025
 def p(x,y):return left+x*k,top+(4250-y)*k
 path=c['plan']['groundExit']
 a=p(0,0); b=p(7000,417.5); a0=p(0,417.5)
 rect(a[0],a0[1],b[0]-a0[0],a[1]-a0[1],'floor')
 # Mask the outer wall at the authored front-door opening.
 d=json.loads((D/'north200.json').read_text())['stages']['stairRoute']['case']
 o=next(o for o in d['openings'] if o['id']==c['plan']['frontExitId'])
 xx=p(o['centreMm']-o['widthMm']/2,417.5)
 rect(xx[0],xx[1]-.55,o['widthMm']*k,417.5*k+1.1,'paper')
 poly([p(*v) for v in path],'walk')
 dot(*p(*path[0]));txt(p(*path[0])[0]+7,p(*path[0])[1]+4,'South front door','small')
def section(c,left,top):
 sec=c['section']; x,yy,w,run=sec['flight']; G,F,C,L=sec['datumsMm']; y0,y1=2860,9100; z0,z1=-120,9610;k=.036
 def p(y,z):return(left+(y-y0)*k,top+(z1-z)*k)
 opening=sec['opening']; arrival=sec['arrival']; q=sec['roof']
 def roof(y):
  d=min(x,y,q['shell']-x,q['shell']-y)
  return q['eaves']+min(d,q['courtInset']-d)*math.tan(math.radians(q['pitchDeg']))-q['buildDepth']
 def worst(y):
  v=min(w/2+x,y1)
  # Endpoints and hips give extrema of the affine transverse underside over the entire flight.
  roofAt=lambda xx: q['eaves']+min((s:=min(xx,y,q['shell']-xx,q['shell']-y)),q['courtInset']-s)*math.tan(math.radians(q['pitchDeg']))-q['buildDepth']
  return min(roofAt(xx) for xx in (x,x+w,*[i for i in (y,q['shell']-y,q['ridgeInset']) if x<i<x+w]))
 ys=sorted(set([y0,y1,yy,yy+run,q['shell']-x,q['shell']-(x+w),x,x+w,q['ridgeInset']]))
 ys=[t for t in ys if y0<=t<=y1]
 poly([p(y,worst(y)) for y in ys],'roof')
 # Draw the original roof underside at these same strip extrema.
 poly([p(y,worst(y)-(q['eaves']-base['section']['roof']['eaves'])) for y in ys],'base')
 line(p(y0,F),p(y1,F),'light')
 if c['section']['stackedChecks']:
  old=[p(v['xyzMm'][1],v['xyzMm'][2]) for v in native['section']['noses'] if v['riser']<=native['stair']['risers']/2]
  m=native['section']['landing']; old.append(p(m['xywhMm'][1]+m['xywhMm'][3],m['zMm']))
  poly(old,'base')
  a=p(m['xywhMm'][1]-1180,1190);txt(a[0],a[1]+31,'Lower stair below','small quiet')
 line(p(y0,z0+120),p(y1,z0+120),'light')
 poly([p(y0,C),p(opening[1],C),p(opening[1],L)],'edge')
 line(p(y0,L),p(opening[1],L),'fine');line(p(arrival[1],L),p(arrival[1]+arrival[3],L),'edge')
 stair=sec['stairTreads']; pl=[p(yy,F)]
 for i,(y,z) in enumerate(stair):
  pl.append(p(y,z))
  if i+1<len(stair):pl.append(p(stair[i+1][0],z))
 poly(pl,'edge')
 line(p(yy,F+sec['riseMm']),p(yy+run,L),'walk')
 cutY=opening[1]; zAtLip=F+(1+(cutY-yy)/sec['goingMm'])*sec['riseMm']
 line(p(cutY,zAtLip),p(cutY,C),'dimension')
 for z in [zAtLip,C]:
  a=p(cutY,z);line((a[0]-4,a[1]),(a[0]+4,a[1]),'dimension')
 topLabel=p(cutY+92,(zAtLip+C)/2)
 txt(topLabel[0]-13,topLabel[1],pretty(sec['flatMin'])+' clear','small','end')
 for z,desc in [(F,'+3 450 first'),(L,'+6 712 deck')]:
  a=p(y1,z); txt(a[0]+9,a[1]+4,desc,'small')
 if c['plan']['blockedExistingPaths']:
  a=p(yy+250,F+200);dot(*a,'#9e503c'); txt(a[0]+15,a[1]+4,'Bed 4 path blocked','small')
def profile(left,top):
 k=.053; n=4250
 def q(x,z):return left+x*k,top+(13250-z)*k
 for c,css in [(base,'base'),(A,'walk'),(P,'hold')]:
  s=c['section']['roof'];x=s['ridgeInset']; e=s['eaves'];r=c['section']['ridgeMm']
  poly([q(0,e),q(x,r),q(n,e)],css)
  a=q(n,e);txt(a[0]+11,a[1]+4,pretty(e),'small')
  a=q(x,r);txt(a[0]+8,a[1]-6,pretty(r),'small')
 a=q(0,6712);b=q(n,6712);line(a,b,'fine');txt(a[0],a[1]+16,'deck +6 712','small')
txt(70,58,'OVID’S HOUSE  /  NOMINAL DESIGN STUDY','chapter')
txt(70,110,'A permanent stair to the west loft','title')
txt(70,143,'Two geometries, one rejected route and no adopted change to the house.','subtitle quiet')
line((70,163),(1610,163),'rule')
for i,(c,name,desc) in enumerate([(A,'A   Above the lower stair','Roof raised 1 950 · first-floor gallery preserved'),(B,'B   Inside the west gallery','Roof raised 2 100 · route to Bedroom 4 severed')]):
 top=189+i*444
 txt(70,top+18,name,'name')
 txt(70,top+46,desc,'label quiet')
 label(105,top+76,'FIRST-FLOOR PLAN','Lower opening dashed; new stair shaded')
 plan(c,105,top+115)
 label(440,top+76,'LOFT ARRIVAL','Standing bay, landing and connector')
 loftplan(c,440,top+121)
 label(690,top+76,'LONGITUDINAL SECTION','Envelope across whole stair width; retained roof dashed')
 section(c,677,top+101)
 if i==0:
  label(440,top+269,'GROUND ROUTE','Open front door; plan trace only'); exitplan(c,440,top+309)
  label(1192,top+76,'ROOF COMPARISON','West ring, outer to courtyard eaves')
  profile(1194,top+133)
  txt(1435,top+155,'25° raised eaves','small quiet'); txt(1435,top+177,'71° fixed eaves','small quiet'); txt(1435,top+199,'25° retained roof','small quiet')
 else:
  label(1192,top+76,'DECISION','Keep B out of the next design study.')
  for q,msg in enumerate(['A shows a continuous route to a small standing bay.','A lower roof, a late ceiling cut and a missing deck','connection each revoke that finite result.','','The accepted roof cannot supply a 2 m destination at','the represented deck datum. The lower stair is still','a separate, unadopted source case.','', 'A drawn path to the open front door is not protected','escape. Support, guarding, services, assembly and','carrying are outside this comparison.']):txt(1192,top+121+q*24,msg,'label')
line((70,1108),(1610,1108),'rule')
txt(70,1145,'REFERENCE DESIGN ONLY · NOT FOR CONSTRUCTION','chapter')
txt(1610,1145,'RH-LAYOUT-REVISION-02  /  mm  /  '+j['main'][:8],'small quiet','end')
S.append('</svg>')
(D/'loft-route-comparison.svg').write_text('\n'.join(S)+'\n')
