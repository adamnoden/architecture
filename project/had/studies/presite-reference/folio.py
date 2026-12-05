"""Private typography/projection stage; run through folio.mjs, not directly."""
from pathlib import Path
import json
import math
import sys

import fitz
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

p=Path(sys.argv[1])
h=json.loads((p/'occupied-house.json').read_bytes())
m=h['model']
for name in ('DejaVuSerif','DejaVuSans','DejaVuSans-Bold'): pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/dejavu/'+name+'.ttf'))
W,H=842,595; c=canvas.Canvas(str(p/'base.pdf'),pagesize=(W,H),invariant=1)
paper='#FAF8F2'; ink='#233A33';grey='#52665F'; terr='#863D35'; line='#BCC6BC'; woods='#C8AD83';green='#DBE5D7';aqua='#97B6B2'
def color(x):return HexColor(x)
def rect(x,y,w,hh,fill,stroke=None,sw=1):
 c.setStrokeColor(color(stroke or fill));c.setFillColor(color(fill));c.setLineWidth(sw);c.rect(x,y,w,hh,stroke=1 if stroke else 0,fill=1)
def ln(x,y,X,Y,col=ink,sw=1,dash=None):
 c.saveState();c.setStrokeColor(color(col));c.setLineWidth(sw)
 if dash:c.setDash(dash)
 c.line(x,y,X,Y);c.restoreState()
def txt(x,y,s,sz=10,font='DejaVuSans',col=ink,anchor='l'):
 c.setFont(font,sz);c.setFillColor(color(col));getattr(c,{'l':'drawString','r':'drawRightString','c':'drawCentredString'}[anchor])(x,y,s)
def paragraph(x,y,s,width=330,size=11,lead=16,col=ink):
 words=s.split();lines=[];row=''
 for word in words:
  z=(row+' '+word).strip()
  if row and pdfmetrics.stringWidth(z,'DejaVuSans',size)>width:lines.append(row);row=word
  else:row=z
 if row:lines.append(row)
 for a in lines:txt(x,y,a,size,col=col);y-=lead
 return y
def label(x,y,s):txt(x,y,s,8.3,'DejaVuSans-Bold',terr)
def header(num,cat,title,sub):
 rect(0,0,W,H,paper); txt(36,561,"O V I D ’ S   H O U S E",9,'DejaVuSans-Bold');txt(806,561,cat,9,col=grey,anchor='r');ln(36,549,806,549,line,.75)
 txt(36,509,title,27,'DejaVuSerif');txt(36,486,sub,10,col=grey)
 ln(36,34,806,34,line,.7);txt(36,18,'PRIVATE PRE-SITE DESIGN READING  /  NOT FOR CONSTRUCTION',7.3,'DejaVuSans-Bold',grey)
 txt(806,18,'59dfd764   /   %02d'%num,7.5,col=grey,anchor='r')
def textblock(x,y,hdr,body,width=316):label(x,y,hdr);return paragraph(x,y-21,body,width,10,15)-15
def poly(pts,fill,edge=None,sw=1):
 path=c.beginPath();path.moveTo(*pts[0])
 for t in pts[1:]:path.lineTo(*t)
 path.close();c.setFillColor(color(fill)); c.setStrokeColor(color(edge or fill));c.setLineWidth(sw);c.drawPath(path,fill=1,stroke=int(bool(edge)))
def coord(L,x0,y0,s):
 key='ground' if L=='GROUND' else 'upper'; X=lambda x:x0+x*s; Y=lambda y:y0+y*s; raw=m['openings'][L];court=m['court'];oxy=[0,0,m['shell'],m['shell']]
 def rr(r,fill,stroke=None,w=1):rect(X(r[0]),Y(r[1]),r[2]*s,r[3]*s,fill,stroke,w)
 rr(oxy,'#F0EDE3');rr(court,green)
 if L=='GROUND':rr(m['loggia']['clear'],'#E2EBDE')
 else:rr(m['void'],'#E8E7E2')
 for k,a in m[key+'Furniture'].items():
  assert isinstance(a,list) and len(a)==4
  fill=woods if not any(t in k.lower() for t in ('-wc','shower','bath','basin','sink','emitter','plant','supplement','soil-column','service-','cistern','chase')) else aqua
  rr(a,fill,'#8B9083',.3)
 for w in m[key+'Walls']:
  A,B=w['a'],w['b'];axis=0 if A[1]==B[1] else 1;lo,hi=sorted((A[axis],B[axis])); holes=sorted((max(lo,x),min(hi,y)) for x,y in w.get('holes',[]) if min(hi,y)>max(lo,x))
  spans=[]; prev=lo
  for a,z in holes:
   if a>prev:spans.append((prev,a))
   prev=max(prev,z)
  if prev<hi:spans.append((prev,hi))
  axisval=A[1-axis]; ea,eb=w.get('finishedFaces',(axisval-w['t']/2,axisval+w['t']/2))
  for a,z in spans:
   rr([a,ea,z-a,eb-ea] if axis==0 else [ea,a,eb-ea,z-a],ink)
 # The exterior and court are control perimeters only. Interruption uses the full model aperture width, not inferred wall thickness.
 for prefix,(x,y,ww,hh) in [('outer',oxy),('court',court)]:
  for side,low,high,v in [('south',x,x+ww,y),('north',x,x+ww,y+hh),('west',y,y+hh,x),('east',y,y+hh,x+ww)]:
   hor=side in ('south','north')
   def seg(a,z,col,sw):ln(X(a if hor else v),Y(v if hor else a),X(z if hor else v),Y(v if hor else z),col,sw)
   ops=sorted([o for o in raw if o['wall']==prefix+'-'+side],key=lambda o:o['centre']);prev=low
   for o in ops:
    a=o['centre']-o['width']/2;z=o['centre']+o['width']/2
    assert low<=a<z<=high
    seg(prev,a,ink,2.1);seg(a,z,'#79A7AD' if o['kind']=='window' else terr,.95 if o['kind']=='window' else 1.35);prev=z
   seg(prev,high,ink,2.1)
 if L=='GROUND':
  ghost=next(w for w in m[key+'Walls'] if w['id']=='rear-east'); assert [10450,11350] in ghost['holes'];ln(X(10450),Y(ghost['a'][1]),X(11350),Y(ghost['a'][1]),'#C68229',1.8,[2,2])
 st=m['stair'];rr(st,'#E3D8BD',grey,.5)
 for i in range(1,11):
  # Conventional graphic, not a fabricated stair geometry.
  xx=st[0]+st[2]/2;Yt=st[1]+st[3]*i/11
  ln(X(st[0]),Y(Yt),X(xx),Y(Yt),'#B6A17A',.44);ln(X(xx),Y(Yt),X(st[0]+st[2]),Y(Yt),'#B6A17A',.44)
 txt(X(6000),Y(6100),'COURT',10,'DejaVuSans-Bold','#566E58','c');txt(X(6000),Y(5670),'3.5 × 3.5 m',8,col='#566E58',anchor='c')
 place=([(2500,1900,'1'),(6000,1000,'2'),(10000,2500,'3'),(10600,4600,'4'),(10500,6800,'5'),(9850,10500,'6'),(1900,9760,'7')] if L=='GROUND' else [(2100,1650,'1'),(10200,2130,'2'),(6040,10200,'3'),(10000,10050,'4'),(740,10400,'5'),(10600,5200,'6'),(10250,7270,'7')])
 for x,y,v in place:
  c.setFillColor(color(terr));c.circle(X(x),Y(y),7.5,stroke=0,fill=1);txt(X(x),Y(y)-2.5,v,7.1,'DejaVuSans-Bold','#FFFFFF','c')
 ln(X(0),Y(-300),X(2000),Y(-300),ink,1);ln(X(0),Y(-388),X(0),Y(-212),ink,1);ln(X(2000),Y(-388),X(2000),Y(-212),ink,1);txt(X(1000),Y(-790),'2 m',7.5,col=grey,anchor='c')
 txt(X(12000),Y(-650),'NORTH ↑',7.5,'DejaVuSans-Bold',grey,'r')
def planpage(num,L,title,sub,entries,extra):
 header(num,'THE OCCUPIED REFERENCE   /   PLAN',title,sub);coord(L,52,81,0.031);label(473,446,'READING THE PLAN')
 y=415
 for i,(title,body) in enumerate(entries,1):
  txt(474,y,'%02d'%i,9.3,'DejaVuSans-Bold',terr);txt(501,y,title,10.8,'DejaVuSans-Bold'); y=paragraph(501,y-14,body,293,8.7,12.5,grey)-9
 txt(473,71,extra,8.2,col=grey);txt(473,53,'Blue: windows/equipment. Red ticks: other exterior or court openings.',8.1,col=grey);c.showPage()
header(1,'ARCHITECTURAL PROPOSITION   /   05 DECEMBER 2026','One courtyard house, before the site','A private reading of the occupied design. The elevations, section datum and plans on pages 1–3 use one producer.')
label(38,447,'SOUTH FRONT   /   OCCUPIED APERTURE AND ROOF GEOMETRY')
# Front projects openings using exact raw arch coordinates and datum.
x0=48;y0=178;s=.0315;X=lambda x:x0+x*s;Z=lambda z:y0+z*s
ex=m['exterior'];roof=m['roofSelectionComparison']['retained'];ins=m['roofDevelopment']['ridgeInset'];h0=roof['outerEave'];rh=roof['ridge']; sh=m['shell']
poly([(X(0),Z(0)),(X(0),Z(h0)),(X(sh),Z(h0)),(X(sh),Z(0))],'#C6AF96',ink,.9)
poly([(X(0),Z(h0)),(X(ins),Z(rh)),(X(sh-ins),Z(rh)),(X(sh),Z(h0))],'#68736A',ink,.9)
for lev in ('GROUND','FIRST'):
 floor=m['sections']['groundFFL' if lev=='GROUND' else 'firstFFL']
 for o in [o for o in m['archOpeningRegister'][lev] if o['wall']=='outer-south']:
  xx=o['centre'];hw=o['width']/2;sill=o.get('sill',0); head=o['head'];spring=o['spring']; rise=head-spring;r=(hw*hw+rise*rise)/(2*rise)
  apex=[(X(xx+hw*(-1+i/12)),Z(floor+head-r+math.sqrt(max(0,r*r-(hw*(-1+i/12))**2)))) for i in range(25)]
  poly([(X(xx-hw),Z(floor+sill))]+apex+[(X(xx+hw),Z(floor+sill))],'#EDEDE1' if o['kind']=='window' else '#59675B',ink,.55)
ln(X(-300),Z(0),X(sh+300),Z(0),grey,1.1);txt(50,165,'Raw openings; no frame, support or installed roof detail is inferred.',8.4,col=grey)
label(39,132,'ACROSS THE COURT   /   ENVELOPE SECTION, NOT A FOUNDATION SECTION')
sc=.0153; sy=49; XX=lambda a:43+a*sc;ZZ=lambda a:sy+a*sc*.55
for off in (0,7750):
 pts=[(XX(off),ZZ(0)),(XX(off),ZZ(h0)),(XX(off+ins),ZZ(rh)),(XX(off+4250),ZZ(h0)),(XX(off+4250),ZZ(0))]
 poly(pts,'#E7E2D5',ink,.65);ln(XX(off),ZZ(3450),XX(off+4250),ZZ(3450),grey,.7)
txt(254,95,'Datum section; vertical scale compressed.',8,col=grey);txt(254,80,'FFL 0 / +3,450 mm. Eaves +7,100 mm.',8,col=grey);txt(254,65,'Ridge +8,091 mm; roof edges schematic.',8,col=grey)
y=textblock(482,443,'THE DESIGN CALL','Use the furnished occupied development for the architectural reading. It puts both rooms and service demands in one set of coordinates. Keep the accepted nominal layout as the comparison, not as its tracing paper.',305)
y=textblock(482,y,'WHAT HOLDS TOGETHER','A 12 m square encloses a 3.5 m open court. The north loggia opens to the garden; the stair lies to the west. Four bedrooms look out from the first floor. The south front retains five bays and its central entrance.',305)
y=textblock(482,y,'WHAT THIS DOES NOT SELECT','The 25° pitched ring is this model’s architectural profile, not a selected roof assembly. Neither the house load path nor the protected stair and service passages are approved for construction.',305)
c.showPage()
planpage(2,'GROUND','Ground floor','The selected service-development model locates the furniture, working plant room, low larder and east passage.',[
 ('Study and cloakroom','The study desk sits at the southwest corner; the coat enclosure nests beside it.'),('Entrance','The south door and court door share X6000. The west stair is shown at the occupied position.'),('Guest WC and Utility','Keep the service rooms separate. The composition includes fitted washing and sink bodies.'),('Plant','Store, buffer, controls and riser occupy distinct bodies; the incoming-water route is unresolved.'),('East passage','The exterior service aperture is 1,254 mm raw, 1,200 mm finished in the study.'),('Kitchen and dining','Four table places; a low food larder replaces a pantry room. Do not also assign its space to heating.'),('Family / reading','Two sofas, no separate reading enclosure. The open connection costs acoustic privacy.')],'Amber dash: inherited cut, not a pantry doorway or credited masonry.')
planpage(3,'FIRST','First floor','The furnished private floor, drawn from the occupied model rather than the nominal layout.',[
 ('Bedroom 2','Southwest single and wardrobe. Window, emitter and furnishing belong to the occupied case.'),('Bedroom 3','A second front single on the southeast side retains its own wardrobe position.'),('Bedroom 4','The rear bedroom has a double-bed footprint and island wardrobe; this is not the old walk-in diagram.'),('Principal bedroom','The northeast room shows the ordinary bed position, not the separate westward service park.'),('Rear bathing room','The selected occupied contents include a rear shower, WC and basin.'),('Family bathroom','Bath, WC and basin are plotted with the service cabinet; a floor penetration is not a qualified seal.'),('Principal bathing room','Its shower and WC are independent of the family bathroom. Three bathing positions are retained.')],'Access, guarding and door operation are not certified by this diagram.')
header(4,'THE CRAFTED ROOM   /   SAME-VIEW COMPARISON','A room made to come apart','Actual SW200 Study working comparison: the same furniture, eye point and light for fixed joinery and the removable timber proposal.')
label(39,454,'DRAWING  /  MATCHED DAYTIME VIEWS');txt(39,54,'Architectural preference: explore timber here, not a universal finish. Owner appearance verdict, materials and installation remain open.',9.0,col=grey);c.showPage()
header(5,'THE CRAFTED ROOM   /   GEOMETRIC CONSEQUENCE','Do not move the whole Study wall','One local corner change shows exactly why an attractive surface cannot be pasted onto the whole-house plan.')
y=textblock(479,433,'THE LOCAL PROPOSAL','In the saved SW200 comparison, wrap the local 200 mm corner as two pilaster faces and two fixed mineral toes. The occupied floor loses 0.0996 m². Keep the original openings, north doorway and chair.',315)
y=textblock(479,y,'WHAT HAS TO MOVE','Against its own regular Study comparison, the complete emitter shifts 75 mm north and the desk 25 mm east. The daily desk is now at X680 rather than the occupied ground plan’s X655. This page uses the working comparison’s own drawing.',315)
y=textblock(479,y,'WHAT THE MAKER COULD CHECK','The same 300 mm setting-out yields 136 removable floor pieces, 99 moving wall faces and 30 separate skirts in the tested comparison. Half a millimetre of nominal receiver reserve is not a fit tolerance or an installation trial.',315)
y=textblock(479,y,'WHAT THE BOOK MAY SAY','Carry the timber panel rhythm as the preferred Study development. Keep the fixed joinery and mineral scheme as honest comparators, and keep the hardware and lighting conditional.',315)
txt(41,72,'Source-owned working plan. Fixed toes, emitter border and cut floor fields are part of this comparison.',8.4,col=grey);c.showPage()
header(6,'BASIS AND DECISIONS   /   REPRODUCIBILITY','The line between a drawing and a claim','Separate the material that can be printed now from the choices the design still has to earn.')
y=textblock(38,449,'01  /  ONE COORDINATE SOURCE','Pages 1–3 use the furnished HAD-SERVICES-02 model on one southwest, ground-floor-zero datum. The two floors and this south front share 49 exterior/court aperture records (24 ground, 25 first). Drawn walls, 74 furnishing/equipment footprints and the stair come from that object.',353)
y=textblock(38,y,'02  /  NOT THE EARLIER ELEVATIONS','The nominal Rev02 and occupied house agree on 12,000 mm square, 3,500 mm court, and floor datums 0/+3,450. Occupied stair Y4432.5 is 600 mm north of nominal Y3832.5. Eaves +7100 replace +6800 only for the occupied reading. Use no Rev02 plan, elevation or section as proof of this development.',353)
y=textblock(38,y,'03  /  KEEP THE OPENING ON HOLD','A former pantry doorway no longer has a pantry. Yet the occupied and structural sources still show the rear-east cut at X10450–11350, Y8290; do not turn it into a doorway or credit new masonry. Distinct open arch X8250–9150 remains in the plan. The low larder is not evidence of infill.',353)
y=textblock(443,449,'04  /  HONEST SPATIAL CHOICE','The folio recommends one primary occupied-source view mode next to the accepted nominal design. Switch plan, elevation and section together. Selecting “occupied” must keep its own 600 mm stair shift and roof datums, never translate all rooms or imply owner acceptance.',350)
y=textblock(443,y,'05  /  KEEP THE EVIDENCE ATTACHED','Seventeen hashed inputs feed the occupied reference; native service drawings and the separate water-event ledger replayed. A compiled water study is not a passed installed event. The inlet still crosses 200 mm of the Plant north working envelope. Whole-floor load transfer, roof and moisture duties are not established.',350)
y=textblock(443,y,'06  /  REVIEW, NOT AN ISSUE FOR BUILD','Pre-site design and a private book need no invented site. A real plot, outfall, performance, qualified construction review and physical trials stay separate. The broader interior, final aesthetic and actual-size print decisions remain the owner’s.',350)
ln(39,75,802,75,line,.6);txt(39,57,'Verified source: 59dfd764  ·  nominal plan digest 073ac394…4488e  ·  service binding 8a0cf41e…481b  ·  drawing comparison is not sign-off.',8.05,col=grey)
c.showPage();c.save()
# Preserve the actual submitted source graphics as PDF vectors. No extracted review text is redrawn.
doc=fitz.open(p/'base.pdf'); inspec=[(3,'study-native.pdf',fitz.Rect(40,152,802,525)),(4,'study-floor-native.pdf',fitz.Rect(35,151,453,507))]
for page,name,box in inspec:
 src=fitz.open(p/name);doc[page].show_pdf_page(box,src,0,keep_proportion=True);src.close()
doc.set_metadata({'title':"Ovid’s House: pre-site architectural reading",'subject':'Occupied design comparison and source-bound Study; not for construction','author':"Ovid’s House"})
doc.save(p/'Ovids-House-Pre-site-Design-Folio.pdf',deflate=True,garbage=4,no_new_id=True);doc.close()
# Validate the object before the orchestrator copies it to the requested location.
with fitz.open(p/'Ovids-House-Pre-site-Design-Folio.pdf') as proof:
 if len(proof) != 6:
  raise ValueError('The folio must contain six pages')
 for page in proof:
  spans = [s for b in page.get_text('dict')['blocks'] if b['type'] == 0 for l in b['lines'] for s in l['spans']]
  if len(page.get_text().strip()) < 400 or any(s['bbox'][0] < 32 or s['bbox'][2] > 807 for s in spans):
   raise ValueError(f'Page {page.number + 1}: missing or out-of-bounds folio content')
