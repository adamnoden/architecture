"""Source-fed option drawing; A3 landscape. --check verifies exact SVG bytes."""
import sys,json,math,html
from pathlib import Path
from hashlib import sha256
p=Path(__file__).parent
layout_bytes=(p/'court-east-anchor-cage-layout.json').read_bytes()
L=json.loads(layout_bytes)
base=json.loads((p/'court-east-restraint-replay.json').read_bytes())
old=json.loads((p/'court-east-mechanical-replay.json').read_bytes())
current=json.loads((p/'court-east-anchor-cage-replay.json').read_bytes())
rooms={r['id']:r['rect'] for r in current['source']['roomStock']}
rear=rooms['rear-east']; west=rooms['loggia-east-weather']
a=L['anchor'];ring=L['ring'];bars=L['bars'];recv=base['checks']['receiver']
centre=base['candidate']['receiver']['headCentreXYMm']
axis=a['axisXYMm']; plate=a['plateBoxXYZXYZMm']; duct=a['upperDuctBoxXYZXYZMm']; neck=a['lowerDuctBoxXYZXYZMm']
nut1=a['upperNutBoxXYZXYZMm'];nut2=a['lowerNutBoxXYZXYZMm']
headz=ring['barHeads'][0]['zMm'];capz=old['checks']['lowerCapture']['capZ']
cap=recv['proposedHeadRect'];p30=recv['existingP30Rect'];cross=recv['crossBeamPlan']
old_d=old['checks']['groundCut']['plan'];old_n=old['checks']['groundCut']['lowerPlan'];old_p=old['checks']['lowerCapture']['plate']
S=['<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1680 1188">', '''<style>text{font-family:Arial,sans-serif;fill:#172d38;font-size:15px} .title{font-size:28px;font-weight:700} .sub{font-size:18px;font-weight:700} .small{font-size:13px} .tiny{font-size:12px} .dim{font-size:14px;fill:#203a48} .host{fill:#e9e8e3;stroke:#51616a;stroke-width:1.4} .beam{fill:#d9d9d2;stroke:#777;stroke-width:1.1} .old{stroke:#a8472f;stroke-width:1.5;fill:none;stroke-dasharray:6 4} .h22{stroke:#174d69;fill:none;stroke-linecap:round;stroke-width:2.5} .h8{stroke:#477e92;fill:none;stroke-width:1.5} .h12{stroke:#277a66;fill:none;stroke-width:1.8} .plate{stroke:#183947;fill:#365866;stroke-width:1.5} .nut{stroke:#5b4424;fill:#aa926a;stroke-width:1.5} .void{stroke:#285773;fill:#c7e5f3;stroke-width:1.3} .neck{stroke:#285773;fill:#b4d5e4;stroke-width:1.2} .setting{stroke:#805e2b;fill:none;stroke-width:1.4;stroke-dasharray:3 3} .ref{stroke:#8b9295;stroke-width:1;stroke-dasharray:3 3} .dimline{stroke:#324c5a;stroke-width:1;fill:none} .cut{stroke:#eee;stroke-width:1}.dryface{stroke:#803d83;stroke-width:1.5;fill:none;stroke-dasharray:9 3 2 3}</style>''','<rect width="1680" height="1188" fill="white"/>']
def esc(t):return html.escape(str(t))
def txt(x,y,t,cls='',anchor='start',extra=''): S.append(f'<text x="{x:.3f}" y="{y:.3f}" class="{cls}" text-anchor="{anchor}" {extra}>{esc(t)}</text>')
def line(x1,y1,x2,y2,cls='',extra=''):S.append(f'<line x1="{x1:.3f}" y1="{y1:.3f}" x2="{x2:.3f}" y2="{y2:.3f}" class="{cls}" {extra}/>')
def rect(x,y,w,h,cls='',extra=''):S.append(f'<rect x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" class="{cls}" {extra}/>')
def circ(x,y,r,cls='',extra=''):S.append(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r:.3f}" class="{cls}" {extra}/>')
def poly(points,cls='',extra=''):S.append('<polyline points="'+ ' '.join(f'{x:.3f},{y:.3f}' for x,y in points)+f'" class="{cls}" {extra}/>')
def dimh(x1,x2,y,label):
    line(x1,y-8,x1,y+8,'dimline');line(x2,y-8,x2,y+8,'dimline');line(x1,y,x2,y,'dimline');txt((x1+x2)/2,y-5,label,'dim','middle')
def dimv(x,y1,y2,label):
    line(x-8,y1,x+8,y1,'dimline');line(x-8,y2,x+8,y2,'dimline');line(x,y1,x,y2,'dimline');txt(x-5,(y1+y2)/2,label,'dim','middle',f'transform="rotate(-90 {x-5:.3f} {(y1+y2)/2:.3f})"')
def geom(q):
    out=[]
    for seg in q['segments']:
        A=seg['a'];B=seg['b']
        if seg['kind']=='line':out += [A,B]
        else:
            c=seg['centre'];v=[A[i]-c[i] for i in range(3)];n=seg['normal'];dv=sum(x*y for x,y in zip(n,v))
            w=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]]
            for k in range(33):
                s=seg['sweepRad']*k/32
                out.append([c[i]+v[i]*math.cos(s)+w[i]*math.sin(s)+n[i]*dv*(1-math.cos(s)) for i in range(3)])
    return out
def fmt(v):return f'{v:g}'
txt(36,42,'STR-FLOOR-PORTAL   |   P37 joined cage / twin-face anchor','title')
txt(1644,42,'A3   •   mm, native /10 datum','sub','end')
txt(36,68,'Candidate geometric study — not a specified cage, complete structural load path or construction detail.','sub')
line(36,80,1644,80,'dimline')
# PLAN at 0.6px/mm; y north up.
s=.58; X=lambda x:60+(x-7200)*s; Y=lambda y:520-(y-7725)*s
def planbox(r,c,ex=''):rect(X(r[0]),Y(r[3]),(r[2]-r[0])*s,(r[3]-r[1])*s,c,ex)
def xy(b):return [b[0],b[1],b[3],b[4]]
txt(36,105,'01   Cap / reinforcement plan   |   1:6.9','sub');txt(36,126,'Projected steel paths (four duct rings coincide in plan); old straight ring dashed.','small')
planbox(p30,'host');planbox(cap,'host');planbox(cross,'beam','fill-opacity=".3"')
circ(X(7500),Y(8050),200*s,'ref','fill="none"');circ(X(centre[0]),Y(centre[1]),200*s,'ref','fill="none"')
# bars and old ring
for i in range(8):
    t=math.radians(22.5+45*i);circ(X(centre[0]+ring['sourceChallengeRadiusMm']*math.cos(t)),Y(centre[1]+ring['sourceChallengeRadiusMm']*math.sin(t)),11*s,'old')
for q in bars:
    if q['kind']=='starter' and q.get('headId')=='P30':
        x,y,_=q['segments'][0]['a'];circ(X(x),Y(y),11*s,'old')
    elif q['id'] in ('P37-H12-duct-edge-0','P37-H12-cap-upper','P37-H8-link-0','P37-H8-link-7'):
        poly([(X(x),Y(y)) for x,y,z in geom(q)],'h8' if q['kind']=='hoop' else 'h12')
for q in ring['barHeads']:
    x,y=q['xyMm'];circ(X(x),Y(y),q['diameterMm']*s/2,'h22','fill="#e3eff2"')
planbox(xy(plate),'plate','fill-opacity=".58"');planbox(xy(duct),'void','fill-opacity=".82"');planbox(xy(neck),'neck','fill-opacity=".72"')
planbox(old_d,'old');planbox(old_n,'old');planbox(old_p,'old')
planbox([plate[0]-20,plate[1]-20,plate[3]+20,plate[4]+20],'setting')
line(X(max(rear[0],cap[0]-200)),Y(rear[1]),X(min(rear[2],cap[2])),Y(rear[1]),'dryface')
line(X(west[2]),Y(max(west[1],cap[1])),X(west[2]),Y(min(west[3],cap[3])),'dryface')
txt(X(7580),Y(rear[1])-8,'Rear-east dry face','tiny')
txt(X(west[2])-5,Y(8300),'West dry face','tiny','end')
circ(X(axis[0]),Y(axis[1]),a['rodDiameterMm']*s/2,'plate')
line(X(axis[0])-35,Y(axis[1]),X(axis[0])+35,Y(axis[1]),'ref')
line(X(axis[0]),Y(axis[1])-35,X(axis[0]),Y(axis[1])+35,'ref')
txt(X(7500),Y(7800),'P30: retained cap / historic bars only','small','middle');txt(X(centre[0]),Y(8335),'P37 proposed cap, Ø400 shaft','small','middle')
dimh(X(cap[0]),X(cap[2]),537,f'P37 {fmt(cap[2]-cap[0])}');dimh(X(p30[0]),X(p30[2]),560,f'P30 {fmt(p30[2]-p30[0])}')
dimv(44,Y(cap[3]),Y(cap[1]),f'{fmt(cap[3]-cap[1])}')
# dimension tie and cage by coordinate labels rather than crowded tiny scaled dimensions.
txt(36,591,f'Tie axis X{fmt(axis[0])} Y{fmt(axis[1])}; shaft axis X{fmt(centre[0])} Y{fmt(centre[1])}; cap overlap {fmt(recv["capOverlapRect"][2]-recv["capOverlapRect"][0])} wide.','small')
txt(36,610,f'Plate {fmt(plate[3]-plate[0])}×{fmt(plate[4]-plate[1])}; upper duct {fmt(duct[3]-duct[0])}×{fmt(duct[4]-duct[1])}; neck {fmt(neck[3]-neck[0])}×{fmt(neck[4]-neck[1])}.','small')
loop=next(q for q in bars if q['id']=='P37-H12-duct-edge-0'); lp=geom(loop); bx=[min(v[0] for v in lp),min(v[1] for v in lp),max(v[0] for v in lp),max(v[1] for v in lp)]
txt(36,629,f'Four H12 duct loops X{fmt(bx[0])}…{fmt(bx[2])} / Y{fmt(bx[1])}…{fmt(bx[3])}; west bypass uses monolithic cap/beam union.','small')
# X–Z elevation / projected cage. Native x axis.
s2=.57;XX=lambda x:822+(x-7200)*s2; ZZ=lambda z:156-z*s2
def xzbox(xlo,zlo,xhi,zhi,cl,extra=''):rect(XX(xlo),ZZ(zhi),(xhi-xlo)*s2,(zhi-zlo)*s2,cl,extra)
txt(780,105,'02   X–Z section through tie; projected bars   |   1:7','sub')
txt(780,126,'Cage projection retains actual bar elevations; linework is not material section/capacity.','small')
xzbox(p30[0],capz[0],p30[2],capz[1],'host')
xzbox(cap[0],capz[0],cap[2],capz[1],'host')
xzbox(cross[0],-630,cross[2],-180,'beam','fill-opacity=".3"')
xzbox(centre[0]-200,ring['lowerContinuationZ'],centre[0]+200,capz[0],'host')
xzbox(p30[0]+100,ring['lowerContinuationZ'],p30[2]-100,capz[0],'host')
xzbox(duct[0],duct[2],duct[3],duct[5],'void')
xzbox(neck[0],neck[2],neck[3],neck[5],'neck')
xzbox(plate[0],plate[2],plate[3],plate[5],'plate')
for nu in [nut1,nut2]:xzbox(nu[0],nu[2],nu[3],nu[5],'nut')
line(XX(axis[0]),ZZ(-580),XX(axis[0]),ZZ(0),'h22','stroke-width="4"')
# old projected west bar + old duct positions
oldx=centre[0]-ring['sourceChallengeRadiusMm']*math.cos(math.radians(22.5))
line(XX(oldx),ZZ(-1005),XX(oldx),ZZ(-240),'old');xzbox(old_d[0],-380,old_d[2],0,'old');xzbox(old_p[0],-495,old_p[2],-475,'old')
for q in bars:
    if q['headId']!='P37':continue
    if q['kind']=='starter' and q['index'] in [0,1,2,3]:
        poly([(XX(x),ZZ(z)) for x,y,z in geom(q)],'h22')
    elif q['kind'] in ('hoop','chord','trimmer') and q['id']!='P37-H12-vertical-east':
        poly([(XX(x),ZZ(z)) for x,y,z in geom(q)],'h8' if q['kind']=='hoop' else 'h12','opacity=".62"')
for h in ring['barHeads']:
    if int(h['id'].split('-')[-1]) not in [0,1,2,3]:continue
    x,y=h['xyMm'];d=h['diameterMm'];z0,z1=h['zMm'];xzbox(x-d/2,z0,x+d/2,z1,'plate')
for z in [0,-180,-380,-400,plate[5],plate[2],nut2[2],capz[0],ring['bendStartZ'],ring['lowerContinuationZ']]:
    line(XX(8370),ZZ(z),XX(8370)+12,ZZ(z),'dimline')
    # tight nearby datums detailed in 03, don't overprint
    if z not in (-400,plate[2],nut2[2]):txt(XX(8370)+17,ZZ(z)+4,fmt(z),'small')
dimh(XX(centre[0]-200),XX(centre[0]+200),ZZ(-1005)+18,'Ø400 casing')
dimv(XX(8370)+90,ZZ(ring['bendEndZ']),ZZ(ring['bendStartZ']),f'{ring["bendEndZ"]-ring["bendStartZ"]} rise')
txt(XX(7500)-60,ZZ(-890),f'8 H22: R{fmt(ring["trialRadiusMm"])} lower','small')
txt(XX(7500)-60,ZZ(-860),f'2 offsets +{fmt(ring["offsetXmm"])} X','small')
txt(XX(7500)-60,ZZ(-830),f'R{fmt(ring["bendRadiusMm"])} / slope {ring["slope"]:.4f}','small')
txt(XX(centre[0])-80,ZZ(-205),f'Head Ø{fmt(ring["barHeads"][0]["diameterMm"])}×{headz[1]-headz[0]}','small')
txt(XX(centre[0])-80,ZZ(-227),f'Z{headz[0]}…{headz[1]}','small')
txt(780,761,'Continuation of shaft steel/site resistance below this detail is unqualified.','small')
# enlarged anchor Y–Z section to left at lower panel
txt(36,646,f'Occupied faces X{fmt(west[2])} / Y{fmt(rear[1])}; adverse plate N {fmt(rear[1]-plate[4]-20)}, duct N {fmt(rear[1]-duct[4]-20)}, duct W {fmt(duct[0]-west[2]-20)} mm.','small')
line(36,654,750,654,'dimline');txt(36,676,'03   Y–Z anchor detail   |   1:3.3','sub')
s3=1.22;YY=lambda y:45+(y-7900)*s3; Z3=lambda z:698+(-350-z)*s3
def yzbox(b,cl):rect(YY(b[1]),Z3(b[5]),(b[4]-b[1])*s3,(b[5]-b[2])*s3,cl)
rect(YY(7900),Z3(-350),400*s3,350*s3,'host')
yzbox(neck,'neck')
# Only visible portion of upper duct (upper edge beyond cut)
yzbox([duct[0],duct[1],duct[2],duct[3],duct[4],-350],'void')
yzbox(plate,'plate');yzbox(nut1,'nut');yzbox(nut2,'nut')
line(YY(axis[1]),Z3(-580),YY(axis[1]),Z3(-350),'h22','stroke-width="5"')
for q in bars:
    if q['id'] in ['P37-H12-cap-upper','P37-H12-cap-lower','P37-H12-vertical-east']:
        poly([(YY(y),Z3(z)) for x,y,z in geom(q)],'h12')
dimh(YY(plate[1]),YY(plate[4]),Z3(-610),f'{plate[4]-plate[1]:g} plate')
dimh(YY(neck[1]),YY(neck[4]),Z3(-418),f'{neck[4]-neck[1]:g} neck')
dimv(YY(8265),Z3(neck[2]),Z3(plate[5]),f'{neck[2]-plate[5]} concrete')
for z,label in [(-400,'duct base'),(plate[5],'plate top'),(plate[2],'plate base'),(nut1[5],'upper nut top'),(nut2[2],'lower nut base'),(-580,'stub tip')]:
    txt(YY(8150)+8,Z3(z)+4+(12 if z==-580 else 0),f'{fmt(z)} {label}','tiny')
txt(36,1151,f'Both captive Ø{a["nutCircumscribedDiameterMm"]:g} ×20 envelopes; Ø{a["plateHoleDiameterMm"]:g} plate hole, Ø{a["rodDiameterMm"]:g} rod; radial pilot ≤{a["rodPlateRadialOffsetMaxMm"]:g}.','small')
# Notes + legend below xz
line(780,782,1644,782,'dimline')
txt(780,809,'04   Positive geometry / independent setting','sub')
notes=[
 f'Anchor assembly and P37 cage each ±10 in X/Y/Z; opposing envelope ±20.',
 f'Plate-centred stub with opposed nut faces; contact topology, not thread or plate resistance.',
 f'Shaft links: R{ring["trialRadiusMm"]:g}+{ring["hoopCentrelineOffsetMm"]:g}+4 = {ring["trialRadiusMm"]+ring["hoopCentrelineOffsetMm"]+4:g} outer; radial locator ≤{L["shaftSetting"]["radialMm"]:g}; fabrication demand ≤1.',
 'Physical insertion: largest plate envelope lowers within cage; shaft cage separately fixed.',
 'Removable 100×100 dry shaft after union work; finish/renewal seal and access held.',
 'H12 rings: four duct elevations '+', '.join(fmt(q['segments'][0]['a'][2]) for q in bars if q['id'].startswith('P37-H12-duct-edge'))+'; no assumed retained mat lap.',
 'Closed H8/H12 paths require actual seam/closure detail, gauged assembly and lifting plan.',
 'Integral Ø60 heads are geometric comparators; no certified product or anchorage.',
 'Existing P30 bar ring is historical comparison only; no reused foundation reactions.',
 'Joined T-base and partial S bearing unchanged; reverse upper flange is NOT captured.'
]
for i,t in enumerate(notes):txt(780,834+i*21,t,'small')
line(780,1059,1644,1059,'dimline')
for i,(cl,t) in enumerate([('h22','H22 projected'),('h8','H8 link'),('h12','H12 loops'),('old','Rejected historic stock'),('setting','Opposing setting'),('dryface','Occupied dry face')]):
    x=780+(i%3)*276;y=1080+(i//3)*24;line(x,y-5,x+32,y-5,cl);txt(x+40,y,t,'small')
txt(780,1151,'Layout SHA256 '+sha256(layout_bytes).hexdigest()[:20]+'  •  prior exact replay geometry indexed','tiny')
S.append('</svg>')
output='\n'.join(S)+'\n'
out=p/'court-east-anchor-cage-section.svg'
if '--check' in sys.argv:
    assert out.read_text()==output, 'stale source-fed cage section'
else:out.write_text(output)
