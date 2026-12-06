"""Presentation adapter only: dimensions and checks come from the ordinary compiler receipt."""
import json
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.pagesizes import A1, A3, A4, landscape
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth

ROOT = Path(__file__).resolve().parent
D = ROOT / 'removable-study-bay'
data = json.loads((D / 'results.json').read_text())
r = data['current']; s = r['selected']; g = r['geometry']; p = r['request']['parameters']; checks = r['checks']
output = D / 'study-bay-prototype.pdf'
c = canvas.Canvas(str(output), pagesize=A1, invariant=1)
c.setTitle('One removable Study bay - full-scale trial brief')
c.setAuthor('Ovid\'s House | internal design study')
INK = HexColor('#243632'); GREY = HexColor('#66736e'); OAK = HexColor('#e2d4bd'); RED = HexColor('#914535')

def line(x1,y1,x2,y2,width=.2,color=INK):
    c.setStrokeColor(color); c.setLineWidth(width*mm); c.line(x1*mm,y1*mm,x2*mm,y2*mm)
def rect(x,y,w,h,fill=None,stroke=INK):
    c.setStrokeColor(stroke); c.setLineWidth(.2*mm)
    if fill: c.setFillColor(fill)
    c.rect(x*mm,y*mm,w*mm,h*mm,stroke=1,fill=int(fill is not None))
def label(x,y,t,size=9,color=INK,font='Helvetica'):
    c.setFillColor(color); c.setFont(font,size); c.drawString(x*mm,y*mm,str(t))
def para(x,y,t,w=170,size=9,leading=4.3):
    words=t.split(); row=''
    for word in words:
        candidate=(row+' '+word).strip()
        if stringWidth(candidate,'Helvetica',size)>w*mm and row:
            label(x,y,row,size); y-=leading; row=word
        else: row=candidate
    if row: label(x,y,row,size); y-=leading
    return y-2
def dimension(x0,y0,x1,y1,text):
    line(x0,y0,x1,y1,.15)
    if y0==y1:
        line(x0,y0-2,x0,y0+2,.15); line(x1,y1-2,x1,y1+2,.15); label((x0+x1)/2-10,y0+2,text,8)
    else:
        line(x0-2,y0,x0+2,y0,.15); line(x1-2,y1,x1+2,y1,.15); label(x0+3,(y0+y1)/2,text,8)
def header(num,title,size):
    c.setPageSize(size); width,height=[v/mm for v in size]
    label(16,height-16,"OVID'S HOUSE / ONE DRY STUDY BAY",10,font='Helvetica-Bold')
    label(16,height-27,title,16,font='Helvetica-Bold')
    label(16,12,f'{num} / 7   |   TRIAL BRIEF ONLY - NO FABRICATION AUTHORISED - NOT CONSTRUCTION INFORMATION',8,RED)
    return width,height

# Sheet 1: actual one-to-one face, not a screenshot scaled to a page.
w,h=header(1,'Full-size proposed face and fixing set-out',A1)
fw,fh,ft=s['sizeMm']; x,y=25,50; x0,z0,_,_=s['trialFaceXZMm']
rect(x,y,fw,fh,OAK)
for ret in g['retainers']:
    rx=x+ret['centreXZMm'][0]-x0; ry=y+ret['centreXZMm'][1]-z0
    sw,sh=ret['slotMm']; rect(rx-sw/2,ry-sh/2,sw,sh)
    label(rx+7,ry+3,ret['id'],8)
    label(rx+7,ry-2,f'{sw:g} x {sh:g} slot',7)
for pull in g['pulls']:
    rx=x+pull['centreXZMm'][0]-x0; ry=y+pull['centreXZMm'][1]-z0
    c.setStrokeColor(INK); c.circle(rx*mm,ry*mm,2.25*mm,stroke=1,fill=0)
    label(rx+5,ry-1,'Pull: 4.5 clearance hole',7)
for land in g['lands']:
    lx=x+land['centreXMm']-x0
    line(lx-land['widthMm']/2,y,lx+land['widthMm']/2,y,1.2)
    label(lx-13,y+6,'Hard bearing',7)
dimension(x,y-9,x+fw,y-9,f'{fw:g} mm')
dimension(x+fw+8,y,x+fw+8,y+fh,f'{fh:g} mm')
tx=405; yy=h-55
for title,text in [
 ('PRINT AT 100%', 'A1 portrait. This face is drawn at 1:1 in PDF physical units. Disable fit-to-page. Verify the 100 mm calibration below before using any set-out.'),
 ('ONE SOURCE, ONE TRIAL',s['pieceId']+'; geometry is resolved from the saved working SW200 document, not from this indexed ID alone.'),
 ('PROPOSED BLANK',f'{fw:g} x {fh:g} x {ft:g} mm FINISHED white oak, vertical grain. Cut 2 mm from each side and 2 mm from the source face bottom. No laminate or adhesive release assumed.'),
 ('VISIBLE CHANGES','Five room-facing retainers, two ordinary plain brass pulls, wider dry joints and nominal 1.5 mm recess. These changes have no owner appearance acceptance.'),
 ('FIXING AXES','Four side axes: 40 mm from trial side edges, 60 mm from top/bottom. Centre datum: face centre. Pulls: centre +/-95 mm horizontally, centre +24.25 mm vertically.'),
 ('MATCH THE DATUM','Centre slot width is a measured locating fit, not a self-alignment promise. Gauge the actual sleeve and match-drilled datum before assembly. Never force a bad seat with screws.'),
 ('DIMENSION STATUS','All tolerances are proposed inspection bounds for one trial. Supplier products, machining capability, material stability and capacities remain unproved.'),
 ('EVIDENCE ID',r['source']['digest']),
]:
    label(tx,yy,title,10,font='Helvetica-Bold'); yy-=6; yy=para(tx,yy,text,w=w-tx-18,size=9,leading=4.5)-7
rect(tx,80,100,100); dimension(tx,72,tx+100,72,'100 mm'); label(tx,65,'Calibration: 100 x 100 mm',9)
c.showPage()

# Sheet 2: section is shown both full-size and enlarged for reading.
w,h=header(2,'Retaining screw, dry backing and independent bearing',landscape(A3))
def section(ox,oy,scale,land=False):
    def box(a,b,ww,hh,fill): rect(ox+a*scale,oy+b*scale,ww*scale,hh*scale,fill)
    fixed=checks['backingEndFromCoreMm']
    box(0,0,fixed,45,HexColor('#d8ded9'))
    if not land:
        pf=p['padFrontFromCoreMm']; pt=p['padThicknessMm']; sl=p['sleeveLengthMm']; wa=p['washerStackMm']
        box(pf-pt,2,pt,40,HexColor('#acb8b1'))
        box(pf,0,p['thicknessMm'],45,OAK)
        box(pf,20,sl,5,HexColor('#d3d9d4'))
        box(pf+sl,14.5,wa,16,HexColor('#acb8b1'))
        box(pf+sl+wa-p['screwLengthMm'],21.5,p['screwLengthMm'],2,INK)
        box(pf+sl+wa,18.5,2.2,8,INK)
    else:
        box(p['padFrontFromCoreMm'],p['landThicknessMm'],p['thicknessMm'],42,OAK)
        box(p['landRearFromCoreMm'],0,p['landFrontFromCoreMm']-p['landRearFromCoreMm'],p['landThicknessMm'],HexColor('#acb8b1'))
    line(ox+27*scale,oy-2*scale,ox+27*scale,oy+47*scale,.15,GREY)
    label(ox,oy-6,f'{scale:g}:1' if scale!=1 else '1:1',8)
section(20,180,1); label(20,238,'A / screw - actual size',10,font='Helvetica-Bold')
section(86,72,3); label(86,238,'A / screw - 3:1 enlargement',10,font='Helvetica-Bold')
section(218,72,3,True); label(218,238,'B / lower toe - 3:1',10,font='Helvetica-Bold')
dimension(86,59,86+27*3,59,'27 mm retained datum')
dimension(86+p['padFrontFromCoreMm']*3,216,86+(p['padFrontFromCoreMm']+p['thicknessMm'])*3,216,'12 mm face')
dimension(218+p['landRearFromCoreMm']*3,59,218+p['landFrontFromCoreMm']*3,59,'11 mm toe depth')
yy=228
for text in [
 'Fixed protective allocation: 0.5 mm metal +0.5 correction +6.5 maximum board. The plane is retained when the face is removed.',
 'Pad: 40 x 40 x 5.8 +/-0.1 mm metal; front at core +13.5 +/-0.05. Adverse backing clearance 0.05 mm: inspect every pad. The actual web/collar/anchor is an unproven interface.',
 'Sleeve: OD5 / ID4.2, length12.8 +/-0.05. Washer stack3 +/-0.2, OD16. M4x20 +/-0.2. Nominal entry4.2; geometric range3.75-4.65. No strength rating follows.',
 'Two toes: 40 wide x3 thick, core +9 to +20 roomward. Top at trial face bottom. Adverse bearing5.45 mm; minimum assumed5. Two lands carry gravity; screws retain only.',
 'Toe bottom is 0.5 mm above nominal skirt top (0.35 after declared level tolerance). Keep independent skirt/service supports outside the trial.',
 'The face can move outward to the washer: adverse face26.85 mm, leaving ONLY0.15 mm to the retained27 mm plane. Nominal face25.5 mm is recessed. Projecting knobs and screw heads are intentional hardware outside that plane.',
]:
    yy=para(320,yy,text,w=81,size=8.5,leading=4.1)-3
label(16,45,'Load path',11,font='Helvetica-Bold')
para(16,38,'Oak lower edge -> both hard steel toes -> independent metal support -> guarded trial rig / justified substrate. Board, air sheet, skirting, services and window return carry none of this gravity by assumption. Actual support web, collar seal and fixing design must be justified before a loaded wall trial.',w=280,size=9)
c.showPage()

# Sheet 3: diagrammatic sequence generated from this same face and named state.
w,h=header(3,'Illustrated ordinary-tool release and refit',landscape(A3))
def face_icon(xx,yy,phase):
    ww=45; hh=90; rect(xx,yy,ww,hh,OAK)
    for ret in g['retainers']:
        rx=xx+(ret['centreXZMm'][0]-x0)/fw*ww; rz=yy+(ret['centreXZMm'][1]-z0)/fh*hh
        c.setStrokeColor(RED if phase>0 else INK); c.circle(rx*mm,rz*mm,1.4*mm,stroke=1,fill=0)
        if phase>0: line(rx-2,rz-2,rx+2,rz+2,.25,RED)
    for pull in g['pulls']:
        rx=xx+(pull['centreXZMm'][0]-x0)/fw*ww; rz=yy+(pull['centreXZMm'][1]-z0)/fh*hh
        rect(rx-2,rz-2,4,4,INK)
for i,(title,body) in enumerate([
 ('1 / prepare','Furniture stays. Inspect all five retainers, both lands, dry joints, measured parts and fixed return. Preposition the second handler and a fastener tray.'),
 ('2 / retain grip','Use an ordinary 190 mm hex driver. Hold a pull before the last screw is released. Account for all sleeves, washers and screws.'),
 ('3 / straight draw','Take both plain pulls. Draw 40 mm towards the room, zero lift. Neighbours, moulding, skirting, return and protective backing remain fixed.'),
 ('4 / supported rest','Two handlers regrip exposed edges and lower to a fully supported padded floor receiver. Reverse onto BOTH lands; restore all five retainers.'),
]):
    xx=18+i*100; label(xx,237,title,12,font='Helvetica-Bold')
    if i<3: face_icon(xx+15,125,i)
    else:
        rect(xx+4,140,80,4,OAK); rect(xx,135,90,5,HexColor('#d8ded9')); label(xx+6,154,'Padded flat receiver',9)
    if i==2:
        line(xx+63,173,xx+90,173,.4,RED); label(xx+57,180,'40 mm',9,RED)
    para(xx,110,body,w=88,size=10,leading=5)
label(18,46,'SUPPORTED GEOMETRY / PHYSICAL HOLD',11,RED,font='Helvetica-Bold')
para(18,38,'The compiler checks the local occupied plan stance and straight tool approach. It does not qualify loaded carrying, shoulder height, grip exchange or receiver introduction. A receiver placed too early can obstruct the approach. Demonstrate the order on the guarded rig; reject a forced, unsupported or uncontrolled exchange.',w=380,size=10,leading=5)
c.showPage()

# Sheet 4: concise parts, assumptions and calculated margins.
w,h=header(4,'Part schedule and named evidence holds',A3); yy=h-43
rows=[
 ('1 face',f'{fw:g} x {fh:g} x12 mm finished white oak, 12 +/-0.15; grain vertical; actual species/grain/MC recorded.'),
 ('2 hard toes','40 wide x3 thick; centres +/-95 from face centre; depth core +9 to +20. No board or skirting bearing.'),
 ('5 tapped pads','40 x40 x5.8 +/-0.1 metal; independent preinstalled support. Pads/core web, collars, anchor and substrate capacities are unproved.'),
 ('5 retainers','M4x20 screws; OD16 washer stack3 +/-0.2; OD5/ID4.2 sleeves12.8 +/-0.05. Inspect all actual lengths and entry.'),
 ('4 side slots','9.5 x7 mm; +/-0.10 width, independent +/-0.15 location bounds charged twice. Centre datum5.2 x7 match-drilled and gauged.'),
 ('2 plain pulls','35 projection,8 head depth:27 throat vs25 finger assumption. Nominal head OD28 / neck12. M4x18 rear screw,1 washer, nominal5 mm tapped entry. Attachment/load evidence unproved.'),
 ('1 ordinary tool','190 mm total driver (115 shank +75 handle), max36 diameter; equipped torso diameter610, stance centre510 from retained face.'),
 ('1 protected rest','Fully supported padded floor receiver; two-person introduction, loaded tilting, bearing, posture and stable release remain a physical demonstration.'),
]
for a,b in rows:
    label(16,yy,a,10,font='Helvetica-Bold'); yy-=5; yy=para(16,yy,b,w=177,size=9,leading=4.4)-2
label(16,yy,'Adverse geometric margins (not installation tolerances achieved)',10,font='Helvetica-Bold'); yy-=7
for name,key in [('Face to retained27 mm datum','faceDepthReserveMm'),('Pad rear to retained backing','padBackingReserveMm'),('Toe to source skirt','toeSkirtClearanceMm'),('Minimum land contact','minimumAdverseLandContactMm'),('Horizontal slot travel reserve','slotXReserveMm'),('Wet/thick axial float','minimumAxialFloatMm'),('Straight tool to torso','toolToBodyReserveMm')]:
    label(16,yy,name,9); label(155,yy,f'{checks[key]:.3f} mm',9); yy-=5
yy-=3
para(16,yy,'These small margins demand measured trial parts. Width/thickness strains0.012/0.0188 are sensitivity assumptions informed by USDA white-oak coefficients, not a prediction of any supplied blank. Rattle, impact, bow, finish damage, anchorage and appearance remain unearned.',w=177,size=9)
c.showPage()

w,h=header(5,'Three replays, rejection procedure and recommendation',A4); yy=h-43
for title,body in [
 ('CURRENT',f"{r['state']}: {fw:g} x {fh:g} x12 mm. Depth reserve{checks['faceDepthReserveMm']:.3f} mm. Physical evidence is false."),
 ('PLAUSIBLE ALTERNATIVE',f"Move the bound opening20 mm east. The adjacent face recuts to{data['alternative']['selected']['sizeMm'][0]:g} mm wide and shifts; floor and west-wall controls stay equal. The digest changes, and original opening details/physical evidence are withdrawn."),
 ('DELIBERATE FAILURE','Increase required finger thickness25 ->40 mm: the27 mm pull throat rejects IAS_BAY_GRIP_INACCESSIBLE. Missing opening withholds the detail. Zero/reversed/insufficient bearings reject rather than inherit a pass.'),
 ('PHYSICAL PROCEDURE','Record9-point thickness/flatness, complete mass, material/MC/RH/temperature, fixed support/pack map, thread entry and photographs. Run20 removal/refit cycles; inspect0/1/5/10/20. Record preparation and handling separately.'),
 ('DELIBERATE BAD FIT','Introduce1 mm under one land, remove each screw/sleeve/washer in turn, obstruct a tool axis and miss one seat. Every case must be detected without screw-drawing the panel into a false fit.'),
 ('GUARDED LOAD SCREEN','Only after the rig/load-setting owner justifies the interfaces:100 N separately down/out/up,60 seconds,3 repetitions each. These proposed screen actions are not code loads or capacities. Stop on crack, slip or loosening.'),
 ('REJECT THE DETAIL','Reject movement>1 mm under the screen or residual>0.5 mm, missing/loose parts, lost bearing, blocked slots, unacceptable rattle/forward float, any split/chip/boundary damage, forced reseat, unsupported exchange or neighbour/service disturbance.'),
 ('ONE RECOMMENDATION','Fixed wainscot wins for mapped service access. Trial this directly screwed face only for independent finish renewal. Reject the inherited rail specification. Do not roll out to other faces or treat digital geometry as an installed pass.'),
]:
    label(16,yy,title,9,font='Helvetica-Bold'); yy-=5; yy=para(16,yy,body,w=177,size=9,leading=4.25)-2
label(16,yy-1,'Source / baseline main: fd28d0c56b6627352e990ebddee0397fd8c913f3',7)
label(16,yy-6,'Trial receipt: '+r['source']['digest'],6.6)
label(16,yy-11,'See request.json, results.json and project/ias/removable-study-bay-result.md',7)
c.showPage()

w,h=header(6,'Rejected rail control: allocated section and positive stop',landscape(A3))
def hung(ox,oy,sc):
    def box(a,b,ww,hh,fill): rect(ox+a*sc,oy+b*sc,ww*sc,hh*sc,fill)
    box(0,-65,7.5,85,HexColor('#d8ded9'))
    box(16.35,-65,10.5,65,OAK)
    # The rail box is its published allocated envelope, not a copied extrusion profile.
    box(7.5,-60,6.35,34.925,HexColor('#acb8b1'))
    box(13.5,0,3,19,HexColor('#acb8b1'))
    box(16.5,1,9,3,HexColor('#acb8b1'))
    line(ox+13.5*sc,oy+12*sc,ox+22*sc,oy+12*sc,.5)
    line(ox+27*sc,oy-68*sc,ox+27*sc,oy+20*sc,.15,GREY)
    line(ox+27*sc,oy+20*sc,ox+36*sc,oy+20*sc,.15,GREY)
    label(ox,oy-71*sc,'1:1' if sc==1 else '2:1',8)
hung(22,172,1); hung(100,200,2)
label(20,235,'Actual-size control',10,font='Helvetica-Bold')
label(100,252,'2:1 enlargement / not a product profile',10,font='Helvetica-Bold')
dimension(22,65,49,65,'27 mm')
yy=237
for title,text in [
 ('RAIL ENVELOPE','MF375 geometry comparator: paired projection6.35 mm, published lift-off9.525 mm. The shaded box indicates the allocation; use the manufacturer drawing for the real extrusion and screw pattern.'),
 ('POSITIVE STOP','Authored local angle:30 mm across face,3 mm flange,19 mm height; underside1 mm above face top; tongue from core+16.5 to+25.5. Room-facing M4x8 screw axis12 mm above top, flange from+13.5 to+16.5. Local cover removes independently before the stop.'),
 ('LOAD DESTINATION','Rail lands and stop pad attach through independent metal supports/collars to the rig or justified core. Board and air sheet carry nothing. The pad/web, screw bite, wall anchors and sealed penetrations are unproven interfaces.'),
 ('FIRST OPERATION FAILS','Even after stop removal,25 mm fingers cannot initiate a wrap in the20 mm pocket or3 mm joints. The10 mm motion has only0.475 mm nominal lift-off reserve. A12 mm stroke helps the rail but does not create a grip.'),
 ('REJECT AS SPECIFIED','The complete10.5 mm cassette/clip attachment is undefined; adverse depth has zero proud reserve in the inherited gauge stack. Neither an accessible stop sketch nor published rail geometry resolves those defects. The direct screwed trial replaces this control.'),
]:
    label(205,yy,title,10,font='Helvetica-Bold'); yy-=6; yy=para(205,yy,text,w=195,size=9,leading=4.4)-4
para(20,43,'The20 mm pocket is a local row territory. The historical30 mm cornice pocket and450 mm transition specimen are separate sources. This section is rejected mechanical evidence, not a fabrication profile or an adopted house detail.',w=180,size=9)
c.showPage()

w,h=header(7,'Occupied plan: unchanged furniture and checked local stance',landscape(A3))
sc=.06; ox,oy=12,42
def planbox(b,fill,stroke=INK):
    a,bottom,right,top=b
    rect(ox+a*sc,oy+bottom*sc,(right-a)*sc,(top-bottom)*sc,fill,stroke)
for band in data['planContext']['bandsXYMm']:
    planbox(band,HexColor('#f0f1ed'),HexColor('#c8d0c9'))
for name,box in data['planContext']['occupied']:
    planbox(box,HexColor('#d2d9d3'))
    label(ox+box[0]*sc+2,oy+(box[1]+box[3])/2*sc,name.replace('service-emitter-study-W','fixed emitter'),8)
planbox(checks['bodyBoxXYMm'],HexColor('#e1c6bc'),RED)
label(ox+checks['bodyBoxXYMm'][0]*sc+2,oy+checks['bodyBoxXYMm'][3]*sc+4,'Checked torso envelope',8,RED)
for tool in g['toolBoxes']:
    planbox(tool['boxXYMm'],HexColor('#acb8b1'))
face=s['trialFaceXZMm']
line(ox+face[0]*sc,oy+s['finishYMm']*sc,ox+face[2]*sc,oy+s['finishYMm']*sc,1,RED)
label(ox+face[2]*sc+5,oy+s['finishYMm']*sc,'Selected bay',8,RED)
opening=data['planContext']['selectedOpeningXZMm']
line(ox+opening[0]*sc,oy+s['finishYMm']*sc,ox+opening[2]*sc,oy+s['finishYMm']*sc,.7,GREY)
label(ox+opening[0]*sc,oy+s['finishYMm']*sc-5,'Bound window / fixed return retained',8,GREY)
dimension(ox+1000*sc,oy-7,ox+2000*sc,oy-7,'1000 mm')
label(20,246,'Plan 1:16.667 at actual page size',10,font='Helvetica-Bold')
yy=235
for title,text in [
 ('ACTUAL SOURCE ROOM','The five source-derived SW200 bands, daily desk, chair and independently supported emitter are retained. These plan bounds come from the same compiled document as the bay result.'),
 ('CHECKED LOCAL APPROACH','The610 mm equipped torso and all five straight tool plan boxes fit the source room/furniture. Tool length190 mm and stance510 mm yield15 mm nominal plan reserve. The high G1 service is not a3D standing-body pass; body height and loaded posture remain unqualified.'),
 ('FIRST CLASH REMOVED','The inherited hung face has no initiating grip. The former395 mm stance also overlapped the complete driver. Visible pulls and the farther stance address these local geometric failures.'),
 ('TRANSFER REMAINS A HOLD','This sheet does not certify a door-to-rest route. Two-person regrip, receiver introduction, loaded tilt and reverse placement must be demonstrated under control. A prematurely placed receiver can obstruct the approach.'),
]:
    label(308,yy,title,9,font='Helvetica-Bold'); yy-=6; yy=para(308,yy,text,w=94,size=9,leading=4.4)-5
c.save()
print(output)
