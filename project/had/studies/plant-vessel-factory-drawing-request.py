# Pinned pre-site enquiry, not a factory drawing or current-house acceptance.
# Regenerate with reportlab 4.4.10. Recheck owning result before reusing these bounds.
from reportlab import rl_config
rl_config.invariant = True
from reportlab.graphics.shapes import Drawing, String, Line, Rect, Circle, PolyLine
from reportlab.graphics import renderPDF, renderSVG
from reportlab.lib.colors import HexColor, Color
from pathlib import Path
import textwrap
P=Path(__file__).resolve().parent
W,H=595.276,841.89
d=Drawing(W,H)
ink=HexColor('#243d3a'); muted=HexColor('#50615d'); accent=HexColor('#934b31'); pale=HexColor('#edf1ed')
def txt(x,y,t,size=9,bold=False,c=ink):
    d.add(String(x,y,t,fontName='Helvetica-Bold' if bold else 'Helvetica',fontSize=size,fillColor=c))
def ln(x1,y1,x2,y2,c=muted,dash=None):
    d.add(Line(x1,y1,x2,y2,strokeColor=c,strokeWidth=.65,strokeDashArray=dash))
def dim(x1,y1,x2,y2,label,tx,ty):
    ln(x1,y1,x2,y2)
    if x1==x2:
        ln(x1-3,y1,x1+3,y1);ln(x2-3,y2,x2+3,y2)
    else:
        ln(x1,y1-3,x1,y1+3);ln(x2,y2-3,x2,y2+3)
    txt(tx,ty,label,8)
def para(x,y,t,width=105,size=9,leading=12):
    for line in textwrap.wrap(t,width=width,break_long_words=False,break_on_hyphens=False):
        txt(x,y,line,size);y-=leading
    return y

txt(32,803,'Plant vessel / factory drawing request',21,True)
txt(32,782,'PRE-SITE DESIGN ENQUIRY - NOT SENT - NO ORDER OR INSTALLATION APPROVAL',8.3,True,c=accent)
para(32,761,'Please return one revision-controlled general arrangement and support-transfer drawing for a bespoke mineral-clad direct DHW vessel with a captive base, installed on a fixed dock and received from the east by a separate floor-supported carrier.',108,9,12)
ln(32,724,563,724)
txt(32,706,'1 / RESERVED ENVELOPE AND ONE VERTICAL DATUM',10,True)
# Side elevation: only reservation drawn; bearing deliberately not represented.
x,y,s=91,474,.105
outer=Rect(x,y,830*s,1830*s,strokeColor=ink,fillColor=None,strokeWidth=.8,strokeDashArray=[4,3]);d.add(outer)
d.add(Rect(x+35*s,y,760*s,1650*s,strokeColor=muted,fillColor=pale,strokeWidth=.7))
ln(62,y,199,y,dash=[3,3]);txt(65,y-15,'Z0 = occupied finished floor',8)
ln(x+35*s,y+1650*s,202,y+1650*s,dash=[2,2])
d.add(Circle(x+68,y+1730*s,2,strokeColor=accent,fillColor=accent))
ln(x+68,y+1730*s,223,y+1730*s,c=accent)
txt(227,y+1730*s-3,'T&P outlet axis Z+1730',8,True,c=accent)
dim(52,y,52,y+1830*s,'1830 COMPLETE max',33,y+1830*s+7)
dim(194,y,194,y+1650*s,'1650 jacket',180,y+1650*s-13)
dim(x+35*s,y-28,x+795*s,y-28,'760 jacket diameter',x-2,y-40)
txt(215,618,'All dimensions in mm.',8)
txt(215,602,'B = lowest approved bearing plane.',9,True)
txt(215,587,'Its installed Z elevation b_i is UNKNOWN.',8.6,c=accent)
txt(215,571,'Maker must dimension every port, jacket',8.6)
txt(215,559,'end and retained fitting from B.',8.6)
txt(215,541,'b_i + h_TP(B) = 1730',9,True)
txt(215,525,'0 <= Z_low(t); Z_high(t) <= 1830',9,True)
txt(215,512,'Z_high(t) = b(t) + H_high(B,t)',8.6)
txt(215,494,'Matched ports: lift + rise above T&P',8.6)
txt(215,482,'axis <= 100; include adverse tolerances.',8.6)
txt(215,465,'No support or native contact is drawn.',8.2,c=accent)
txt(215,449,'Vessel axis X9830/Y4250; cargo axis X9848/Y4248.',7.6)
txt(215,437,'+X east; +Y north. Nominal jacket reservation only.',7.6)
# Plan sketch
cx,cy,ps=480,618,.135
for r,col,dash in [(415,ink,[4,3]),(380,muted,None)]:
    d.add(Circle(cx if r==415 else cx-18*ps,cy if r==415 else cy+2*ps,r*ps,strokeColor=col,fillColor=None,strokeWidth=.8,strokeDashArray=dash))
d.add(Circle(cx,cy,1.6,strokeColor=ink,fillColor=ink));d.add(Circle(cx-18*ps,cy+2*ps,1,strokeColor=accent,fillColor=accent))
txt(426,684,'PLAN / 830 complete',8,True)
txt(420,544,'18.11 axis eccentricity',8)
txt(420,531,'16.89 least radial spare',8,True,c=accent)
txt(420,518,'before new hardware',8,c=accent)
txt(420,504,'Upright gauge; actual orientation',7.2)
txt(420,493,'and profile to be qualified.',7.2)
ln(32,424,563,424)
txt(32,407,'2 / OCCUPIED AXES - AUTHORIAL TARGETS; ACTUAL FITTINGS UNKNOWN',9.2,True)
cols=[32,300,390,480]
for xx,label in zip(cols,['Interface','X east','Y north','Z above FFL']): txt(xx,390,label,8,True)
rows=[('T&P outlet',10035,4550,1730),('Expansion outlet',10120,4760,1720),('Removable manifold',10035,4660,1620),('Fixed tundish',10035,4800,1400),('Cold inlet',10131.5,4018.71,380)]
y=375
for row in rows:
    for xx,value in zip(cols,row): txt(xx,y,str(value),8.5)
    y-=12
    ln(32,y+8,563,y+8,c=HexColor('#d7dfda'))
txt(32,309,'Proposed drain X10208.814/Y4280/Z150; wet low point X9830/Y4250/Z160.',7.8)
txt(32,299,'Port sources: project/had/studies/current-house-services.json; inlet-store-drain.ts (same revision).',7.4)
txt(32,289,'3 / REQUIRED FACTORY RETURN',10,True)
items=[
('Duty and useful volume','Exact article: at least 300 L usable DHW at 3.5 bar duty, approved safety group, low 3 kW element. Give usable-volume basis; distinguish operating rating, regulator, inlet limit and relief settings.'),
('Bearing and capture','From B: native lands, captive base, dock and receiver contacts/reactions/ratings; capture and locks. Prove positive overlap; release dock only after receiver-alone full-load bearing AND positive capture.'),
('Whole moving package','3D profile of vessel, base, carrier, wheels, handles, caps and sensing T&P valve in EVERY state. Fit 830 diameter x 1830 upright gauge at stated eccentricity, with stroke/tolerances charged once.'),
('Mass and centre of gravity','Dry vessel, all moving hardware, residual and combined 3D CG bounds at each support. Screen: 250 kg complete dry ceiling plus 2 kg residual. Give floor reactions and contact/capture witness conditions.'),
('Ports and service split','Return hot/return from B; threads, face projections, nut travel, tools and disconnect/reinstate sequence. Keep sensing valve on vessel; tundish/downstream support fixed. No bare-jacket clearance credit.')]
y=274
for head,body in items:
    txt(32,y,head,9,True);y-=12
    y=para(32,y,body,114,8.8,11);y-=6
ln(32,64,563,64)
txt(32,50,'PASS ONLY with qualified contact + capture throughout; dimension or rating absent = HOLD.',8.4,True,c=accent)
txt(32,36,'Reservation basis: main 5c3633b0a450 / Plant support-transfer result. Not a construction detail.',7.4,c=muted)
txt(32,24,'Capability precedent only: Howden MS catalogue (July 2025); stock MS103 is NOT the requested article.',7.4,c=muted)
assert y>64,y
out=P
renderPDF.drawToFile(d,str(out/'plant-vessel-factory-drawing-request.pdf'))
renderSVG.drawToFile(d,str(out/'plant-vessel-factory-drawing-request.svg'))
print(y)
