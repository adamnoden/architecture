from pathlib import Path
from html import escape
out=Path(__file__).resolve().with_name('plant-handover-section.svg')
s=[]
def add(t): s.append(t)
def txt(x,y,t,c='body',anchor='start'): add(f'<text x="{x}" y="{y}" class="{c}" text-anchor="{anchor}">{escape(t)}</text>')
def line(x1,y1,x2,y2,c='thin'):add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" class="{c}"/>')
def rect(x,y,w,h,c='box'):add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" class="{c}"/>')
def dim(x,y1,y2,label):
 line(x,y1,x,y2);line(x-4,y1,x+4,y1);line(x-4,y2,x+4,y2);add(f'<text x="{x-9}" y="{(y1+y2)/2}" class="small" text-anchor="middle" transform="rotate(-90 {x-9} {(y1+y2)/2})">{escape(label)}</text>')
add('''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1120" viewBox="0 0 1600 1120"><title>Plant vessel: the missing handover</title><desc>One occupied section and five required support and capture states. All five actual states are unbound; no transfer is qualified.</desc><style>text{font-family:Arial,sans-serif;fill:#173b39}.title{font-size:34px;font-weight:700}.head{font-size:22px;font-weight:700}.body{font-size:18px}.small{font-size:15px}.tiny{font-size:13px}.alert{font-size:18px;fill:#a3442d;font-weight:700}.box{fill:white;stroke:#c4ccc3;stroke-width:1.5}.bodyfill{fill:#d3dfd7;stroke:#294c43;stroke-width:2}.unknown{fill:none;stroke:#aa4c32;stroke-width:2;stroke-dasharray:5 5}.gauge{fill:none;stroke:#50857a;stroke-width:1.5;stroke-dasharray:7 5}.thin{stroke:#71837a;stroke-width:1.2}.datum{stroke:#87948c;stroke-width:1;stroke-dasharray:3 5}.required{stroke:#aa4c32;stroke-width:2;stroke-dasharray:5 5;fill:none}.muted{font-size:16px;fill:#64766e}</style><rect width="1600" height="1120" fill="#faf8f1"/>''')
txt(42,53,'Plant vessel · the missing handover','title')
txt(42,86,'Current package rejected · room and fitted east route retained as reservations','body')
txt(42,117,'5 / 5 actual support-and-capture phases unbound. First stop: receiver engagement.','alert')
rect(42,146,560,477)
txt(62,179,'Occupied section · same FFL datum','head')
# body at scale .15
x=245; y0=533; sc=.15
rect(x-62.25,y0-1830*sc,124.5,1830*sc,'gauge')
rect(x-57,y0-1650*sc,114,1650*sc,'bodyfill')
line(73,y0,575,y0,'datum');txt(445,y0+22,'FFL 0','small')
line(x+57,y0-1730*sc,x+105,y0-1730*sc);add(f'<circle cx="{x+57}" cy="{y0-1730*sc}" r="4" fill="#a3442d"/>')
txt(x+112,y0-1730*sc+6,'P: +1730 T&amp;P'.replace('&amp;','&'),'small')
dim(127,y0-1830*sc,y0,'1830 complete')
dim(172,y0-1650*sc,y0,'1650 body')
line(x-57,y0-1650*sc-13,x+57,y0-1650*sc-13);txt(x,y0-1650*sc-45,'Ø760 nominal jacket','small','middle')
txt(320,333,'100 mm above outlet centre','small')
txt(320,358,'before retained fittings,','small')
txt(320,381,'carrier level change and lift','small')
txt(320,447,'B elevation not drawn','alert')
txt(62,578,'Nominal jacket bottom shown at FFL; bearing plane B unlocated.','small')
txt(62,601,'B = factory lowest approved bearing plane.','small')
rect(625,146,932,477)
txt(646,179,'Smallest package change: factory captive base + separate receiver','head')
txt(646,214,'Fixed dock remains stationary; receiver enters from east while dock carries the whole drained load.','body')
txt(646,248,'Port match: zB,installed + hBP = 1730 mm','head')
txt(646,285,'Moving gauge: max [ zB,moving(s) + hBP + hretained(s) ] + aH ≤ 1830 mm','head')
txt(646,323,'Therefore max [ zB,moving(s) − zB,installed + hretained(s) ] + aH ≤ 100 mm','head')
txt(646,350,'aH = adverse allowance, once. Full moving package lower extent ≥ 0 mm FFL.','small')
txt(646,377,'No numeric base height, lift stroke, bearing land or capture tolerance is qualified.','alert')
line(647,394,1534,394)
txt(646,425,'Continuous handover: Rdock(s) + Rreceiver(s) = W; moment equilibrium at every s.','body')
txt(646,458,'Every contact reaction ≥ 0 and ≤ its qualified limit; CG and floor load paths remain valid.','body')
txt(646,491,'Positive retention covers the entire interval; receiver alone passes before dock release.','body')
txt(646,530,'Reverse interlock: dock fully seated, loaded and locked BEFORE receiver release.','head')
txt(646,562,'Dashed red shapes below are missing interfaces, not proposed dimensioned hardware.','small')
txt(646,591,'A passing clearance silhouette cannot supply these bearing or capture dimensions.','small')
# sequence cards
cards=[('01 Installed', 'Dock carries W', 'Dock lock engaged', ['Approved base → dock → floor','Ports isolated; retained parts bounded']),('02 First overlap','Dock still carries W','Receiver captures base', ['Independent receiver floor support','STOP: contact and capture unbound']),('03 Transfer interval','Load shares continuously','Capture never opens', ['R stays nonnegative and within limits','Receiver alone accepted before release']),('04 Dock separation','Receiver carries W','Receiver lock engaged', ['Dock / release / tools clear departure','No unmodelled carrier projection']),('05 Route + rest','Receiver carries W','Receiver remains captive', ['Threshold bearing remains unqualified','Rest X12690 / Y4575, return interlocked'])]
for i,(title,load,cap,notes) in enumerate(cards):
 a=42+i*306; rect(a,647,290,334);txt(a+16,679,title,'head');
 # illustrative outline inside complete envelope, no asserted location B
 rect(a+116,698,58,117,'gauge');rect(a+122,709,46,94,'bodyfill');
 rect(a+118,811,54,12,'unknown');rect(a+92,839,45,14,'unknown');rect(a+161,839,45,14,'unknown');
 line(a+146,824,a+115,839,'required');line(a+146,824,a+184,839,'required');
 txt(a+16,883,load,'body');txt(a+16,909,cap,'body');txt(a+16,940,notes[0],'tiny');txt(a+16,963,notes[1],'tiny')
txt(42,1016,'Conditional gauge only: Ø830 × 1830. Eccentric jacket leaves 16.89 mm worst radial spare for every retained part and carrier.','body')
txt(42,1047,'Existing guarded-rest clearance: 35 mm moving / 40 mm open against 25 mm. Neither proves threshold support nor restraint.','body')
txt(42,1086,'Source: main 5c3633b0a45061d7a59423e16f4c57b0ec621a04 · support case transfer:null · #1779 preserved as geometry-only evidence.','small')
add('</svg>');out.write_text('\n'.join(s));print(out)
