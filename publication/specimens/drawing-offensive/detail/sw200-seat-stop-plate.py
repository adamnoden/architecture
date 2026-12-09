from pathlib import Path
from html import escape
import hashlib,json,subprocess,sys
repo=Path(sys.argv[1])
out=Path(sys.argv[2])
sha='6633220f88095bfebe4cd70b3718b2a0951491cb'
p='publication/specimens/drawing-offensive/detail/'
def source(path): return subprocess.check_output(['git','-C',str(repo),'show',sha+':'+path])
raw=source(p+'sw200-replays.json'); support=source(p+'source-receipt.json')
receipt=json.loads(raw); handoff=json.loads(support)
cases=receipt['cases']; c,plausible,adverse=cases
assert [r['liftMm'] for r in cases]==[10,12,16]
assert [r['releaseReserveMm'] for r in cases]==[5,3,-1]
assert c['releaseDrawing'] and plausible['releaseDrawing'] and adverse['releaseDrawing'] is None and not adverse['assemblySvgPresent']
assert [r['stockDigest'] for r in cases].count(c['stockDigest'])==len(cases)
assert [r['planDigest'] for r in cases].count(c['planDigest'])==len(cases)
source_path='project/ccr/studies/working-house-comparison.json'
assert {r['sourceFileSha256'] for r in cases}=={hashlib.sha256(source(source_path)).hexdigest()}
face=c['selectedFace']; f=c['releaseDrawing']['selectedFace']; trans=handoff['currentTransition']
assert face['id']==f['faceId']==handoff['selectedFace']['id']; assert not f['hardwareQualified']
assert face['supports']['method']=='two-independent-hard-lands' and face['supports']['capacity']=='unqualified'
assert f['fixedProtectivePlaneDisturbed'] is False
assert plausible['releaseDrawing']['selectedFace']['liftedNormalZMm'][3] == f['liftedNormalZMm'][3]+2
a,b,d,e=face['faceBox']; g=trans['grilleXZMm']
sweepClear=g[0]-d
assert abs(sweepClear-1278)<1e-7 and g[1]>f['drawnNormalZMm'][-1]
meta={'source':source_path,'base':sha,'selectedFace':f['faceId'],'ordinaryReplaySha256':hashlib.sha256(raw).hexdigest(),'supportReceiptSha256':hashlib.sha256(support).hexdigest(),'class':'B5 digital development specimen, normal section at 1:1 and south elevation at 1:40','exclusions':['no located seat or anchor','no stop profile','no loaded motion or first rest','no physical or owner approval']}
S=[]
def add(s): S.append(s)
def tx(x,y,t,cl='note',anchor='start'):
 add(f'<text x="{x}" y="{y}" class="{cl}" text-anchor="{anchor}">{escape(t)}</text>')
def ln(x,y,u,v,cl='secondary'):
 add(f'<line x1="{x}" y1="{y}" x2="{u}" y2="{v}" class="{cl}"/>')
def rect(x,y,w,h,cl='secondary',fill='white'):
 assert w>0 and h>0
 add(f'<rect x="{x:.6f}" y="{y:.6f}" width="{w:.6f}" height="{h:.6f}" class="{cl}" fill="{fill}"/>')
def label(x,y,*lines):
 for i,s in enumerate(lines): tx(x,y+4*i,s)
def dim(x,x2,y,s):
 ln(x,y,x2,y)
 ln(x-0.65,y+0.65,x+0.65,y-0.65); ln(x2-0.65,y+0.65,x2+0.65,y-0.65)
 tx((x+x2)/2,y-1.35,s,anchor='middle')
add('''<svg xmlns="http://www.w3.org/2000/svg" width="176mm" height="250mm" viewBox="0 0 176 250" role="img" aria-labelledby="title desc">
<title id="title">Study cassette: movement shown, hardware unresolved</title>
<desc id="desc">At actual B5, a normal section and a selected panel-and-grille position comparison keep the modelled cassette, service grille and missing hand and hardware evidence distinct. Other wall features, including the window, are omitted from the position comparison.</desc>
<defs><pattern id="reserve" width="1.7" height="1.7" patternUnits="userSpaceOnUse"><path d="M-0.2 1.9L1.9 -0.2" stroke="#525252" stroke-width=".18"/></pattern></defs>
<style>
text{font-family:'Source Sans 3';fill:#191919}.note{font-size:2.8px}.heading{font-size:3.65px;font-weight:bold}.title{font-size:5px;font-weight:bold}
line,rect{stroke-linecap:butt;stroke-linejoin:miter}.secondary{stroke:#595959;stroke-width:.18}.primary{stroke:#252525;stroke-width:.25}
.profile{stroke:#252525;stroke-width:.35}.cut{stroke:#252525;stroke-width:.5}.motion{stroke:#252525;stroke-width:.25;stroke-dasharray:1.25 .8}
</style><rect width="176" height="250" fill="white"/>''')
add('<metadata>'+escape(json.dumps(meta,sort_keys=True))+'</metadata>')
tx(24,19,'The Study cassette','title')
tx(24,26,'Occupied SW200 · digital development exemplar · B5 at 100%')
ln(24,33,153,33)
tx(24,41,'A  Head of the low cassette','heading')
tx(153,41,'Normal section 1:1',anchor='end')
X=lambda n: 26+n
Y=lambda z: 126-(z-840)
for ly in c['releaseDrawing']['normalLayers']:
 role=ly['role']
 if role=='complete-moving-face': continue
 gray={'fixed-air-plane':'#333333','fixed-correction':'white','fixed-mineral-backing':'#d9d6d1','local-hard-pack':'#9b9996'}.get(role,'url(#reserve)')
 rect(X(ly['fromMm']),Y(919),ly['toMm']-ly['fromMm'],Y(866)-Y(919),'secondary',gray)
inst=f['installedNormalZMm']
drawn=f['drawnNormalZMm']
def section(box,cl,fill):
 n,z,n2,z2=box; z=max(z,866); z2=min(z2,919)
 rect(X(n),Y(z2),n2-n,Y(z)-Y(z2),cl,fill)
section(inst,'cut','#d8d2c6')
section(f['liftedNormalZMm'],'motion','none')
section(drawn,'motion','none')
neighbour=inst[3]+f['upperFaceGapMm']
rect(X(inst[0]),Y(919),inst[2]-inst[0],Y(neighbour)-Y(919),'profile','#efede8')
dim(X(0),X(27),Y(866)+4.8,'27 mm finish datum')
dim(X(inst[2]),X(drawn[2]),Y(866)+4.8,'40 mm roomward draw')
ln(X(11),Y(907),100,Y(907)); label(102,Y(907)+0.8,'Hatched: reserved rail and fitting','space; no seat profile or anchor.')
label(102,Y(895)+0.8,'Remove local stop before lifting.','Its shape and tool access are unknown.')
label(102,Y(881)+0.8,'Solid: installed; dashed: 10 mm lift','and lift plus 40 mm roomward draw.')
label(24,112,'Two independent hard lands are intended. Their geometry, capacity and one-land failure remain unqualified.')
ln(24,118,153,118)
tx(24,124,'B  Panel and grille positions','heading')
tx(153,124,'Position comparison 1:40',anchor='end')
SX=lambda x: 24+(x-1200)/40
SZ=lambda z: 186-(z-100)/40
rect(SX(1200),SZ(2380),SX(3400)-SX(1200),SZ(100)-SZ(2380),'secondary','white')
rect(SX(a),SZ(e),(d-a)/40,(e-b)/40,'profile','#d8d2c6')
rect(SX(g[0]),SZ(g[3]),(g[2]-g[0])/40,(g[3]-g[1])/40,'profile','url(#reserve)')
ln(SX(d),SZ(905),SX(d),190);ln(SX(g[0]),SZ(g[1]),SX(g[0]),190)
dim(SX(d),SX(g[0]),190,'1,278 mm in X only')
label(85,139,'G1 grille retained in its existing position.','Its local cover is independently supported.','','The cassette does not cross the grille’s X span.','That is not a pass for hand or tool reach,','grille servicing, loaded release or first rest.','','The face shown is '+f'{face["sizeMm"][0]:g} × {face["sizeMm"][1]:g} mm, approx. {face["movingKg"]:.2f} kg.')
ln(24,194,153,194)
tx(24,202,'C  Same source, three pocket checks','heading')
tx(24,209,'Lift'); tx(48,209,'Reserve after setting'); tx(91,209,'Ordinary compiler result')
for i,curr in enumerate(cases):
 yy=215+i*4.5; tx(24,yy,f'{curr["liftMm"]} mm');tx(48,yy,f'{curr["releaseReserveMm"]} mm')
 tx(91,yy,['Candidate envelope retained','Candidate envelope retained','Drawing withheld'][i])
ln(24,230,153,230)
tx(24,237,'Fixed wainscot remains the simpler comparator. No product, fabrication or handling approval.')
tx(24,242,'SW200 · low south cassette · source 6633220f · not the five-screw window-adjacent trial')
add('</svg>')
out.write_text('\n'.join(S)+'\n')
print(json.dumps({'plate':str(out),'pocketReplays':[(r['liftMm'],r['releaseReserveMm'],r['assemblySvgPresent']) for r in cases], 'installedEndMm':inst[2], 'grilleXSeparationMm':sweepClear,'hardwareQualification':'held','svcTask':'no hand/tool or rest geometry for exact face'},indent=2))
