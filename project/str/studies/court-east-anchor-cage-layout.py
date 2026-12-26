"""Authored comparison geometry; regenerate its exact JSON without solver/capacity assumptions."""
import json, math, sys
from pathlib import Path

OUT=Path(__file__).with_suffix('.json')
pi=math.pi
CX,CY=8070,8050
R=128
START=-1005
BEND_START=-965
BEND_END=-545
BEND_R=200
DX=64
TOP=-284
bars=[]
def p(x,y,z): return [x,y,z]
def line(a,b): return dict(kind='line',a=a,b=b)
def arc(a,b,c,n,s): return dict(kind='arc',a=a,b=b,centre=c,normal=n,sweepRad=s)
def add(id,kind,d,g,seg,**ext):
    bars.append(dict(id=id,kind=kind,diameterMm=d,groupId=g,segments=seg,**ext))
def theta():
    lo,hi=0,math.atan(1/6)
    for _ in range(100):
        t=(lo+hi)/2
        x=(BEND_END-BEND_START)*math.tan(t)+2*BEND_R*(1-1/math.cos(t))
        if x<DX: lo=t
        else: hi=t
    assert hi<math.atan(1/6)
    return (lo+hi)/2
T=theta()
DZ=BEND_R*math.sin(T); DD=BEND_R*(1-math.cos(T))
def offset(z):
    if z<=BEND_START: return 0.
    if z>=BEND_END: return DX
    if z<=BEND_START+DZ:
        return BEND_R-math.sqrt(BEND_R**2-(z-BEND_START)**2)
    if z>=BEND_END-DZ:
        return DX-BEND_R+math.sqrt(BEND_R**2-(BEND_END-z)**2)
    return DD+(z-BEND_START-DZ)*math.tan(T)
def centre_xy(i,z):
    a=math.radians(22.5+45*i)
    return CX+R*math.cos(a)+(offset(z) if i in (3,4) else 0.), CY+R*math.sin(a)
for i in range(8):
    x,y=centre_xy(i,START)
    if i in (3,4):
        a=p(x,y,START); b=p(x,y,BEND_START); c=p(x+DD,y,BEND_START+DZ)
        d=p(x+DX-DD,y,BEND_END-DZ); e=p(x+DX,y,BEND_END); f=p(x+DX,y,TOP)
        seg=[line(a,b),arc(b,c,p(x+BEND_R,y,BEND_START),[0,1,0],T),
             line(c,d),arc(d,e,p(x+DX-BEND_R,y,BEND_END),[0,-1,0],T),line(e,f)]
    else: seg=[line(p(x,y,START),p(x,y,TOP))]
    add('P37-H22-%s'%i,'starter',22,'P37-cage',seg,headId='P37',index=i)
# A closed rounded polygon of H8 links wraps physically around the H22s. The
# round corners centre on the bar axes; radial centreline gap18 = bar11+link4+3.
# Keep each link one closed path. Actual closure/splice hardware and resistance are holds.
def hoop(i,z):
    pts=[centre_xy(i,z) for i in range(8)]
    r=18.0; normals=[]
    for a,b in zip(pts,pts[1:]+pts[:1]):
        dx,dy=b[0]-a[0],b[1]-a[1]; m=math.hypot(dx,dy)
        normals.append((dy/m,-dx/m))
    seg=[]
    for i,a in enumerate(pts):
        b=pts[(i+1)%8]; n=normals[i]; nxt=normals[(i+1)%8]
        v=p(a[0]+n[0]*r,a[1]+n[1]*r,z); w=p(b[0]+n[0]*r,b[1]+n[1]*r,z)
        q=p(b[0]+nxt[0]*r,b[1]+nxt[1]*r,z)
        sweep=math.atan2(n[0]*nxt[1]-n[1]*nxt[0],n[0]*nxt[0]+n[1]*nxt[1])
        assert sweep>0, (z,i,sweep)
        seg.extend([line(v,w),arc(w,q,p(*b,z),[0,0,1],sweep)])
    return seg
# Place links clear of the tangent arc transitions and local cap trimmer chords.
for k,z in enumerate([-1000,-900,-800,-700,-600,-500,-400,-305]):
    add('P37-H8-link-%s'%k,'hoop',8,'P37-cage',hoop(k,z),headId='P37')
# Retained P30 straight starter comparison only. No current P30 cage specified.
for i in range(8):
    a=math.radians(22.5+45*i);x=7500+141*math.cos(a);y=8050+141*math.sin(a)
    add('P30-historical-H22-%s'%i,'starter',22,'P30-comparison',[line(p(x,y,-1005),p(x,y,-240))],
        headId='P30',index=i,comparisonOnly=True)

# Closed rounded rectangle in XY or YZ, centerline R, not a free bend product.
def rect_loop(bounds,z,r,plane='xy'):
    a,b,c,d=bounds
    def pt(x,y): return p(x,y,z) if plane=='xy' else p(z,x,y)
    n=[0,0,1] if plane=='xy' else [1,0,0]
    path=[pt(a+r,b),pt(c-r,b),pt(c,b+r),pt(c,d-r),pt(c-r,d),pt(a+r,d),pt(a,d-r),pt(a,b+r)]
    ctr=[pt(c-r,b+r),pt(c-r,d-r),pt(a+r,d-r),pt(a+r,b+r)]
    s=[]
    for i in range(4):
        j=2*i;s += [line(path[j],path[j+1]),arc(path[j+1],path[(j+2)%8],ctr[i],n,pi/2)]
    return s
# Cage-linked lower spatial closure, no section area credited as resistance.
for name,z in [('upper',-466),('lower',-665)]:
    add('P37-H12-cap-'+name,'chord',12,'P37-cage',rect_loop([7800,7965,8280,8200],z,36),headId='P37')
for name,x in [('west',7800),('east',7955)]:
    add('P37-H12-vertical-'+name,'trimmer',12,'P37-cage',rect_loop([7900,-649,8280,-482],x,36,'yz'),headId='P37')
# Four independent local edge loops replace the intercepted H12 x/y mat runs;
# they remain a candidate local confinement geometry, not a claimed lapped mat.
for k,z in enumerate([-248,-264,-296,-312]):
    add('P37-H12-duct-edge-%s'%k,'trimmer',12,'P37-cage',rect_loop([7767.5,7960,7980,8205],z,24),headId='P37')
# Mechanical headed-end comparators, circles not claimed certified proprietary heads.
heads=[dict(id=f'P37-H22-head-{i}',barId=f'P37-H22-{i}',xyMm=list(centre_xy(i,TOP)),zMm=[TOP,TOP+12],diameterMm=60,
            groupId='P37-cage',detail='integral geometrical enlarged end; actual manufacture/anchorage held') for i in range(8)]
D=dict(schema='str-court-east-anchor-cage-layout/1',scope='new geometrical joined cage comparator; not selected reinforcement or permitted construction',
       groups=[
          dict(id='anchor-module',settingXYZMm=[10,10,10],settingMeaning='total-actual-stock-including-fabrication',withinGroupRelativeXYZMm=[1,1,1],
               fixture='removable split lower/upper void former clamped to common steel template at stub; plate Ø22 pilot and paired nuts restrain Ø20 rod; ±10 total actual envelope inclusive of fabrication, not extra jig travel'),
          dict(id='P37-cage',settingXYZMm=[10,10,10],settingMeaning='total-actual-stock-including-fabrication',withinGroupRelativeXYZMm=[1,1,1],
               fixture='one preassembled rigid three-dimensional P37 bar/link/trimmer cage; independently set relative to anchor; ±10 total actual path envelope inclusive of fabrication, and 1 mm maximum relative per-axis centreline adjustment at free crossings; gauge actual assembly'),
          dict(id='P30-comparison',settingXYZMm=[10,10,10],settingMeaning='total-actual-stock-including-fabrication',withinGroupRelativeXYZMm=[1,1,1],fixture='unchanged historical challenge only, actual P30 cage unresolved')],
       anchor=dict(axisXYMm=[7880,8082.5],rodDiameterMm=20,rodZMm=[-580,470],
              plateBoxXYZXYZMm=[7835,8030.5,-555,7925,8134.5,-535],plateHoleDiameterMm=22,rodPlateRadialOffsetMaxMm=1,
              upperNutBoxXYZXYZMm=[7860,8062.5,-535,7900,8102.5,-515],
              lowerNutBoxXYZXYZMm=[7860,8062.5,-575,7900,8102.5,-555],nutCircumscribedDiameterMm=40,
              upperDuctBoxXYZXYZMm=[7835,8032.5,-380,7912.5,8132.5,0],
              lowerDuctBoxXYZXYZMm=[7847.5,8050,-400,7912.5,8115,-380],groupId='anchor-module',ductGroupId='anchor-module'),
       shaftSetting=dict(radialMm=8,fixture='actual circumferential cage spacers in Ø400 casing; gauge at elevations, reject cage if radial offset exceeds8 mm; concentric jig allows 1 mm outer steel radial tolerance; no reliance on correlation between independent anchor and cage'),
       ring=dict(sourceChallengeRadiusMm=141,trialRadiusMm=R,angleDeg=22.5,barCount=8,bendStartZ=BEND_START,bendEndZ=BEND_END,
                 bendRadiusMm=BEND_R,offsetXmm=DX,bendAngleDeg=math.degrees(T),offsetIndices=[3,4],slope=math.tan(T),
                 hoopCentrelineOffsetMm=18.0,lowerContinuationZ=START,barHeads=heads),
       bars=bars,
       assembly=dict(order=[
           'Form continuous H22 doglegs in the shop before placing the cage; no site bending/drilling. Place the two PRE-CLOSED broad cap rings into the datum jig first, then insert the individual H22s vertically through or outside each broad loop. Heads finish above both rings and do not pass through them.',
           'Split each nominal H8 rounded polygon on east/west straight segments at Y8050, fit two half links horizontally from north/south, reserve outward-access butt seams in the free shop. Final closed path is seam geometry, not accepted weld.',
           'After H22s and half-links are fixed, bring the PRE-CLOSED H12 duct loops horizontally from the west at their actual four levels (shop cage, no adjacent P30). The broad cap rings cannot simply enter from the south: the retained southern H22s would obstruct their sweep. Place the west and east vertical loops before final bracing. Gauge free intersections before closing the fixture.',
           'Gauge the local cage; lower only shaft stem into cased shaft with radial locators, wider cap loops remain in open excavation. Actual lifting/support and full shaft continuation held.',
           'On a separate site template lower stub/plate/two-nut module and split form vertically in cage, with full largest plate section swept through every overlying link. Set assemblies independently (opposing 10 each in each axis). Remove locating fixtures only after concrete retains position.',
           'Use two removable formed-duct pieces around stub; reauthor four-layer retained mat continuity, seal, tool access and locking before closing.'],
         anchorInsertionSweptBoxXYZXYZMm=[7835,8030.5,-580,7925,8134.5,470],
         removableShaftBoxXYZXYZMm=[7835,8032.5,0,7935,8132.5,2750],
         closure=dict(hoopSplitPlaneY=8050,
            note='shop butt seams on split straight segments; actual weld specification/inspection, seam approach fixtures, temporary stiffness and cage lifting held')),
       holds=['source historical P30 ring is comparator only; neither P30 cap cage nor common beam long bars have a qualified authored full inventory',
              'P37 straight lower continuation below comparison datum needs site shaft and actual development',
              'continuous enlarged H22 head, actual steel/manufacture/local concrete breakout and head bearing not specified or proved',
              'four local closed H12 edge loops need actual retained warm slab mat phasing, lap / fully developed continuation and material selection; do not remove an existing bar based on this geometry',
              'fabricated closed H8/H12 link actual closure and bend stock, concrete placement and access require design and trial',
              'no force interaction, pile section adequacy, reinforcement quantity adequacy or ground resistance acceptance'])
content=json.dumps(D,indent=2)+'\n'
if '--check' in sys.argv:
    assert OUT.read_text()==content, 'authored cage layout not regenerated'
else:
    OUT.write_text(content)
print(OUT, len(bars), 'bend',math.degrees(T), 'slope',math.tan(T))
