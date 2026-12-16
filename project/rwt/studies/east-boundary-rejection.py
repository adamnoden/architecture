#!/usr/bin/env python3
"""Private rejection plate. Reads owning house JSON; never invents downstream terrain.
Historical diagnostic hypothesis (NOT a design input/adoption): divider crest Z-1740,
shared stage Z-1739, drawn at schematic X beyond current receiving face.
"""
import argparse, hashlib, html, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);p.add_argument('--out',type=Path,default=Path(__file__).parent/'.private'/'east-receiving-boundary.svg');p.add_argument('--downstream',type=Path);p.add_argument('--evidence',type=Path,required=True);p.add_argument('--check',action='store_true');a=p.parse_args()
a.downstream=a.downstream or a.repo/'project/rwt/studies/east-ground-downstream.json'
evidence_bytes=a.evidence.read_bytes();evidence=json.loads(evidence_bytes);downstream_bytes=a.downstream.read_bytes();downstream=json.loads(downstream_bytes)
def git_blob(data): return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
assert evidence['schema']=='rwt-east-ground-downstream-failure-sweep/1'
for path,expected in evidence['inputs'].items():
 data=downstream_bytes if path.endswith('east-ground-downstream.json') else (a.repo/path).read_bytes()
 assert git_blob(data)==expected, f'Stale failure evidence for {path}'
paths=['project/rwt/studies/east-ground-warning.json','project/rwt/studies/east-ground-warning-observation.json','project/had/studies/water-replan.json']
raw={x:(a.repo/x).read_bytes() for x in paths};g,o,h=[json.loads(raw[x]) for x in paths]
profile=g['highProfileXZMm'];start,z=profile[-1];cx,cy,cl,cw=g['chamber']['planMm'];lx,ly,ll,lw=g['ordinaryLanePlanMm'];hy0,hy1=g['highLaneYRangeMm'];xe=cx+cl
assert cx==start+g['extendedReach']['lengthMm'] and lx+ll==xe
mouth_y1=hy0+g['outletClearWidthMm']
assert hy0 < mouth_y1 <= hy1
assert evidence['mouths']['highY']==[hy0,mouth_y1], 'Failure evidence does not bind the finite outlet mouth'
crest=z-g['extendedReach']['lengthMm']/g['extendedReach']['fallDenominator'];bound=evidence['strictBounds']['highTerminalStageUpperExclusiveZMm']
assert evidence['request']['outlet']['crestZMm']==crest
trial_source=downstream['rejectedSensitivity'];stage=trial_source['sharedStageZMm'];trial=trial_source['dividerCrestZMm'];thickness=trial_source['dividerThicknessMm']
arch=h['model']['outerServiceArch'];opening=next(x for x in h['model']['openings']['GROUND'] if x['id']==arch['sourceOpening']);sill=opening.get('sill')
S=[]
def add(t):S.append(t)
def txt(x,y,t,size=14,c='#24323a',weight='normal'):add(f'<text x="{x}" y="{y}" font-size="{size}" fill="{c}" font-weight="{weight}">{html.escape(str(t))}</text>')
def line(x1,y1,x2,y2,c='#58666d',w=1,dash=''):add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{w}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def box(x,y,w,hh,fill='#fff',stroke='#b9c2c7',dash=''):add(f'<rect x="{x}" y="{y}" width="{w}" height="{hh}" fill="{fill}" stroke="{stroke}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def dim(x1,x2,y,t):line(x1,y,x2,y);line(x1,y-4,x1,y+4);line(x2,y-4,x2,y+4);txt((x1+x2)/2-30,y-8,t,12)
add('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1150" viewBox="0 0 1200 1150"><rect width="1200" height="1150" fill="#f8f7f2"/><g font-family="Arial, sans-serif">')
meta={'authority':'PRIVATE SOURCE-BOUND REJECTION COMPARISON; no adopted divider, terrain or site approval','sourceSHA256':{x:hashlib.sha256(raw[x]).hexdigest() for x in paths},'historicalHypothesis':{'dividerCrestZMm':trial,'sharedStageZMm':stage},'failureEvidenceSHA256':hashlib.sha256(evidence_bytes).hexdigest(),'downstreamSourceSHA256':hashlib.sha256(downstream_bytes).hexdigest()}
add('<metadata>'+html.escape(json.dumps(meta,sort_keys=True))+'</metadata>')
txt(45,46,'EAST RECEIVING BOUNDARY',27,weight='bold');txt(45,75,'Reject the shared destination. Two bands do not create two independent routes.',18)
txt(45,100,'Private source-bound comparison · house coordinates in mm · no terrain or final outfall is assumed',13)
line(45,119,1155,119)
txt(45,150,'01  PLAN — authored receiving face, downstream unknown',18,weight='bold')
# plan with north upwards, exact scale for geometry only
x0=start;sx=lambda x:95+(x-x0)/6;sy=lambda y:220+(8000-y)/6
for plan,color in [(g['ordinaryLanePlanMm'],'#e1e9ec'),(g['chamber']['planMm'],'#d8e8f0')]:
 x,y,w,hh=plan;box(sx(x),sy(y+hh),w/6,hh/6,color)
box(sx(start),sy(hy1),(cx-start)/6,(hy1-hy0)/6,'#d8e8f0')
line(sx(xe),sy(7900),sx(xe),sy(5800),'#24323a',2)
line(sx(xe),sy(hy0),sx(xe),sy(mouth_y1),'#1b6284',5);line(sx(xe),sy(ly),sx(xe),sy(ly+lw),'#566b74',5)
txt(95,206,f'X{start}');txt(sx(cx)-35,206,f'X{cx}');txt(sx(xe)-35,206,f'X{xe}')
txt(112,sy(ly+lw)+28,f'LOW · Y{ly}–{ly+lw} · {lw} clear',13)
txt(112,sy(hy1)+43,f'HIGH · Y{hy0}–{hy1} · {hy1-hy0} clear',13)
if mouth_y1!=hy1: txt(112,sy(hy1)+63,f'Terminal clear {g["outletClearWidthMm"]} · Y{hy0}–{mouth_y1}',12)
txt(sx(cx)+12,sy(cy)+23,f'Chamber {cl} × {cw}',13)
dim(sx(start),sx(cx),sy(cy)+55,f'{cx-start}');dim(sx(cx),sx(xe),sy(cy)+55,f'{cl}')
# dimension vertical gap with clear leader
xgap=sx(xe)+32;line(xgap,sy(mouth_y1),xgap,sy(ly));line(xgap-5,sy(mouth_y1),xgap+5,sy(mouth_y1));line(xgap-5,sy(ly),xgap+5,sy(ly));txt(xgap+10,(sy(mouth_y1)+sy(ly))/2,f'{ly-mouth_y1} gap',13);txt(xgap+10,(sy(mouth_y1)+sy(ly))/2+20,'NO SEPARATOR',12,'#973d30',weight='bold')
box(850,235,280,200,'#f2eee6','#9b9180','5 5');txt(869,266,'DOWNSTREAM NOT AUTHORED',14,'#973d30',weight='bold');txt(869,294,'No continuous divider or bottom seal');txt(869,319,'No bound ends or discharge routes');txt(869,344,'No surveyed terrain / receiving stage');txt(869,369,'First reconnection: unknown');txt(869,407,'This box is not a reserved footprint.',12)
for yy in [sy((hy0+hy1)/2),sy(ly+lw/2)]:line(sx(xe)+4,yy,835,yy,'#973d30',2,'6 5')
txt(95,sy(cy)+90,'Exact plan dimensions derive from current JSON. The dashed continuation marks missing evidence, not a proposed channel.',12)
# section 2 detail
line(45,650,1155,650);txt(45,682,'02  TERMINAL SECTION — level comparison; downstream X and extent unknown',18,weight='bold')
zs=lambda zz:730+(-1725-zz)*4
# detail separate hypothetical crest from high terminal
line(95,zs(crest),505,zs(crest),'#1b6284',3);txt(95,zs(crest)-10,f'High flush outlet crest Z{crest:g}',14,'#1b6284',weight='bold')
line(95,zs(bound),505,zs(bound),'#4d7675',1,'4 4');txt(95,zs(bound)+26,f'Free-discharge bound: downstream stage strictly below Z{bound:g}',13,'#4d7675')
line(95,zs(stage),1050,zs(stage),'#973d30',2);txt(95,zs(stage)-12,f'Shared flood stage Z{stage}  →  free-discharge margin {bound-stage:g} mm',14,'#973d30',weight='bold')
line(680,zs(trial),1045,zs(trial),'#9b9180',2,'6 5');txt(680,zs(trial)+23,f'Trial divider crest Z{trial} · overtopped {stage-trial} mm',13,'#973d30')
txt(680,903,f'{thickness} mm thickness hypothesis; no finite solid drawn.',12)
txt(680,927,'Historical hypothesis only; never adopted.',12);txt(680,946,'Divider base, ends and length are unbound.',12)
txt(95,935,'A higher divider cannot restore free discharge while both exits',13);txt(95,954,'remain connected to the same stage. Separate their receiving routes.',13)
# compact failure and warning callouts
line(45,977,1155,977);txt(45,1005,'03  FAILURE PATH / WARNING / ESCAPE',17,weight='bold')
box(45,1020,245,48,'#e1e9ec');txt(60,1049,'Low blocked / high operating',13)
box(334,1020,245,48,'#e1e9ec');txt(348,1049,'Shared downstream stage rises',13)
box(623,1020,245,48,'#f0dcd4');txt(638,1049,f'High free discharge lost at {bound:g}',13)
box(912,1020,243,48,'#f0dcd4');txt(927,1049,f'Trial overtopped above {trial:g}',13)
for x in [290,579,868]:line(x+5,1044,x+37,1044,'#973d30',2)
lip=profile[g['witnessLipProfileIndex']];feet=o['observer']['feet']
txt(45,1091,f'Existing witness: X{lip[0]}/Z{lip[1]}; observer ({feet[0]}, {feet[1]}, {feet[2]}). Optical/closed-floor comparison only.',12)
txt(45,1111,f'Opening {opening["id"]}: sill {"NOT AUTHORED" if sill is None else sill}; dry site exit and first harmful entry remain unbound.',12,'#973d30')
txt(45,1132,'Decision: physically separate receiving territories through verified outlets; preserve explicit unknowns until their complete geometry is bound.',12,weight='bold')
add('</g></svg>');rendered='\n'.join(S)+'\n'
if a.check:
 assert a.out.read_text()==rendered, f'Stale private plate: {a.out}'
 print(f'PASS deterministic private plate: {a.out}')
else:
 a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(rendered);print(a.out)
