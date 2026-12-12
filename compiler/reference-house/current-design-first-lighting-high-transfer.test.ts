/** Single-occurrence adverse study. No changed saved stage, stock order or
 * installation approval. See project/ias/study-lighting-high-transfer-result.md. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {prepareCurrentDesignCompile} from './current-design/compile.js'
import {resolveCurrentDesign} from './current-design/resolve.js'
import {readEngineeringEditDocument} from './current-design/engineering-edit.js'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from './current-design/assemblies/study-lighting.js'
import {cablePathIndex,staticBodies} from './current-design/assemblies/study-cable-installation.js'
import {wholeCutWallSleeveChecks} from './current-design/assemblies/first-lighting-whole-cut.js'

const d=readEngineeringEditDocument(JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8')))
const kit=await prepareCurrentDesignCompile(d.design).studyRoomKit(
  {schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit!},d.stages.distributedFloor)
const b=lightingBasis(resolveCurrentDesign(d.design),kit), components=readLightingComponents()
const lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting!},b,components)
const s=components.circuitDesign, q=s.installation, h=lighting.construction.localHomeRunComparison
const ins=lighting.circuit.installation
assert.ok(ins.sourceSupported)
const wallId='study-L-north'
function unique<T>(matches:readonly T[]){
  if(matches.length!==1) throw Error('IAS_HIGH_TRANSFER_SOURCE_REQUIRED')
  return matches[0]
}
const wall=unique(b.electrical.walls.filter(w=>w.id===wallId))
const light=unique(lighting.circuit.feeders.filter(f=>f.way===s.lighting.way))
const socket=unique(lighting.circuit.feeders.filter(f=>f.way===s.socket.way))
const crossing=(f:typeof light)=>unique(f.wallCrossings.filter(w=>w.wallId===wallId))
const [x,,z]=crossing(light).centreMm
const face=wall.a[1]-wall.t/2, R=s.bendRadiusMm, settings=2*s.settingMm
const opening=Math.min(q.mouthClearMm,q.sleeveOuterMm-2*q.sleeveWallMm)/2
const guide=q.guideEccentricityMm+q.guideRadialClearanceMm
const fixedSocket=cablePathIndex(socket.pathMm), socketRadius=socket.cable.diameterMm/2+socket.chordErrorMm
const shoulder=[...q.upperOperatorXYMm,q.upperShoulderMm], arm=q.firstLighting.armRadiusMm
const runX=light.verticesMm.at(-2)![0]-q.hands.upperContactBeforeRiserMm
type P=readonly number[]
const distance=(p:P,r:P)=>Math.hypot(...p.map((v,i)=>v-r[i]))
const gap=(a:P,c:P)=>Math.hypot(...[0,1,2].map(i=>Math.max(0,a[i]-c[i]-c[i+3],c[i]-a[i]-a[i+3])))
const reach=(p:P)=>distance(p,shoulder)
const wallFace=unique(kit.roomAssembly.walls.filter(w=>w.sourceWallId==='wall:'+wallId))
const retained=wallFace.pieces.filter(p=>x>=p.faceBox[0]&&x<=p.faceBox[2]&&z>=p.faceBox[1]&&z<=p.faceBox[3])
const upperCrew=unique(ins.firstLightingOperation.crew.filter(c=>c.id==='upper-platform-and-worker'))
const core=lighting.construction.coreFaceYMm
const bodies=[...staticBodies(h,core,[],false),...b.electrical.furnitureSolids,
  ...(h.saddle?[{id:h.saddle.id,box:h.saddle.bodyBox},{id:h.saddle.id+'/receiver',box:h.saddle.receiverBox}]:[]),
  ...lighting.construction.fixedRails.map(r=>({id:r.id,box:[r.xMm[0],core-r.depthMm[1],r.zMm[0],
    r.xMm[1]-r.xMm[0],r.depthMm[1]-r.depthMm[0],r.zMm[1]-r.zMm[0]]})),
  ...ins.rests.map(r=>({id:r.id,box:[r.box[0],r.box[1],0,r.box[2]-r.box[0],r.box[3]-r.box[1],b.room.ceilingZMm]}))]

test('the retained socket fails its own straight mouth budget before lighting replacement',()=>{
  const cross=crossing(socket)
  const cy=socket.entryMm[1]+R, dy=cy-face, inner=R-socket.cable.diameterMm/2
  assert.ok(dy>0&&dy<inner)
  // Verify the actual installed quarter-circle endpoints before using the
  // exact inner-tube point; a changed socket path invalidates this witness.
  for(const p of [[cross.centreMm[0],cy,cross.centreMm[2]],[cross.centreMm[0]+R,cy-R,cross.centreMm[2]]])
    assert.ok(socket.pathMm.some(v=>distance(v,p)<1e-7))
  const nominal=opening-(R-Math.sqrt(inner**2-dy**2))
  assert.ok(nominal>0&&nominal<.1)
  assert.ok(nominal-guide<-.9)
  const check=wholeCutWallSleeveChecks(socket.pathMm,socket,[wall],q,socket.chordErrorMm,0)[0]
  assert.ok(check.intended&&check.observed&&check.reserveMm!<0)
})

/** u is outward distance of cap centre from the finished face. Keep the
 * rigid cap tangent at its rear. The same stock then follows R and +X.
 * Bounds cover every position, including a vertical approach from below.
 * World-aligned hand envelopes compare occupied space, not actual grasp. */
function firstTurn(D:number,L:number,diameter:number) {
  if(![D,L,diameter].every(Number.isFinite)||D<0||D>q.roomwardMm||L<=0||diameter<light.cable.diameterMm)
    throw Error('IAS_HIGH_TURN_DOMAIN')
  const y=light.entryMm[1]-D, cy=y+R, a=L/2, r=diameter/2
  const exit=L/2+s.settingMm+s.clearanceMm, u=face-cy+a
  const straight=runX-x-R-a
  if(u<exit||straight<0||runX+a>light.verticesMm.at(-2)![0]-R) throw Error('IAS_HIGH_TURN_DISCONNECTED')
  const [fx,fy,fz]=q.hands.upperFingerSizeMm, [px,py,pz]=q.hands.upperPalmSizeMm
  // On the arc the centre is (x+R-R*cos(t)+a*sin(t),cy-R*sin(t)-a*cos(t)).
  // Its minimum Y uses the full sinusoid. Evaluate the rigid tip out to L.
  const lo=cy-Math.hypot(R,a), hi=cy-a, lowZ=z-pz
  if(R<a) throw Error('IAS_HIGH_TURN_DOMAIN')
  const fingers=[x-fx/2,lo-fy/2,lowZ-fz/2,runX-x+fx,hi-lo+fy,z-lowZ+fz]
  const palm=[x-px/2,lo-fy/2-py,lowZ-pz/2,runX-x+px,hi-lo+py,z-lowZ+pz]
  // During the straight axial advance and turn the whole cable tail lies
  // inside the cap sweep plus the stationary run back to the intended mouth.
  const south=cy-Math.hypot(R,L)
  const tail=[x-r,south-r,z-r,runX+a-x+2*r,face-south+r,2*r]
  const obstacles=(box:P)=>Math.min(...bodies.map(o=>gap(box,o.box)),b.room.ceilingZMm-box[2]-box[5],
    fixedSocket.box(box)-socketRadius)-settings
  const hand=Math.min(...[fingers,palm].map(box=>Math.min(obstacles(box),face-box[1]-box[4]-settings)))
  // Partition each shoulder-to-grip segment into four CLOSED subintervals.
  // Affine endpoint extrema bound the swept arm for every contact in the box.
  const lower=[x,lo,lowZ],upper=[runX,hi,z]
  const arms=Array.from({length:4},(_,k)=>{
    const ends=[k/4,(k+1)/4].flatMap(t=>[lower,upper].map(p=>p.map((v,i)=>shoulder[i]+t*(v-shoulder[i]))))
    const min=shoulder.map((_,i)=>Math.min(...ends.map(p=>p[i])))
    const box=[...min,...min.map((v,i)=>Math.max(...ends.map(p=>p[i]))-v)]
    return Math.min(obstacles(box),face-box[1]-box[4]-settings)-arm
  })
  const far=shoulder.map((v,i)=>Math.max(Math.abs(v-lower[i]),Math.abs(v-upper[i])))
  return {exitReach:reach([x,face-exit,z]),pickupReach:reach([x,hi,z]),u,
    advance:u-exit,feed:u-exit+Math.PI*R/2+straight,
    maxReach:Math.hypot(...far),mouth:opening-guide-r,
    tail:Math.min(obstacles(tail),gap(tail,upperCrew.boxMm)-settings),hand,arm:Math.min(...arms)}
}
test('retain the closed north face and advance to the tangent before collecting the cap',t=>{
  assert.throws(()=>crossing({...light,wallCrossings:[]}),/SOURCE_REQUIRED/)
  assert.throws(()=>crossing({...light,wallCrossings:[...light.wallCrossings,crossing(light)]}),/SOURCE_REQUIRED/)
  assert.equal(wall.a[1],wall.b[1])
  assert.equal(light.verticesMm.at(-4)![0],x)
  assert.equal(light.verticesMm.at(-3)![2],z)
  assert.ok(crossing(light).boreDiameterMm>=q.sleeveOuterMm)
  assert.ok(R-light.cable.diameterMm/2>=6*light.cable.diameterMm)
  assert.equal(retained.length,1)
  assert.equal(retained[0].id,'GROUND/G-STUDY/room-kit/wall/north-door/1/2/0')
  assert.ok(z-h.finishTopZMm>q.reachMm)
  assert.ok(upperCrew.contained&&upperCrew.ceilingReserveMm>=s.clearanceMm)
  assert.ok(Math.min(...bodies.map(o=>gap(upperCrew.boxMm,o.box)),fixedSocket.box(upperCrew.boxMm)-socketRadius)-settings>=s.clearanceMm)
  const r=firstTurn(q.roomwardMm,q.capLengthMm,q.capOuterMm)
  t.diagnostic(JSON.stringify(r))
  assert.ok(r.exitReach>q.reachMm)
  assert.equal(r.advance,52)
  assert.ok(Math.abs(r.feed-205.53981634)<1e-6)
  assert.equal(r.u,face-(light.entryMm[1]-q.roomwardMm+R)+q.capLengthMm/2)
  assert.ok(r.maxReach<=q.reachMm&&r.mouth>=0)
  assert.ok(Math.min(r.arm,r.hand,r.tail)>=s.clearanceMm)
  assert.ok(firstTurn(q.roomwardMm-20,q.capLengthMm,q.capOuterMm).pickupReach>q.reachMm)
  assert.ok(firstTurn(q.roomwardMm,q.capLengthMm,15).mouth<0)
  assert.throws(()=>firstTurn(0,q.capLengthMm,q.capOuterMm),/DISCONNECTED/)
  assert.throws(()=>firstTurn(q.roomwardMm,150,q.capOuterMm),/DISCONNECTED/)
  assert.throws(()=>firstTurn(NaN,q.capLengthMm,q.capOuterMm),/DOMAIN/)
})

test('the upper straight hand cannot follow D80 down to D20 beside the installed socket',t=>{
  const reserve=(D:number)=>fixedSocket.segment(shoulder,[runX,light.entryMm[1]-D,z])-arm-settings-socketRadius
  const [early,alternate,late]=[q.roomwardMm,30,20].map(reserve)
  t.diagnostic(JSON.stringify({early,alternate,late}))
  assert.ok(early>s.clearanceMm&&alternate>s.clearanceMm&&late<s.clearanceMm)
  // Direct witness on the installed straight, independent of polyline bounds.
  assert.ok(Math.hypot(light.entryMm[1]-20-socket.entryMm[1],z-socket.verticesMm.at(-3)![2])
    -arm-settings-socket.cable.diameterMm/2<s.clearanceMm)
  assert.equal(ins.qualifications.wholeRawCutStagingQualified,false)
})

test('a fixed exposed upper run improves access but cannot bridge the two declared work heights',t=>{
  const riserX=light.verticesMm.at(-2)![0], contactZ=z-q.hands.upperVerticalBelowHighMm
  const socketX=socket.verticesMm.at(-2)![0], socketY=socket.entryMm[1]
  // There really is an adjacent vertical at the contact height.
  assert.ok(socket.pathMm.some((p,i)=>i>0&&p[2]<=contactZ&&socket.pathMm[i-1][2]>=contactZ&&
    [p,socket.pathMm[i-1]].every(v=>v[0]===socketX&&v[1]===socketY)))
  // A monotone return never stands further out than its top offset.
  // Even the most favourable separation rejects the D30 vertical grip.
  assert.equal(socketY,light.entryMm[1])
  const best=Math.hypot(socketX-riserX,30)-arm-socket.cable.diameterMm/2-settings
  assert.ok(best<s.clearanceMm)
  const fixedY=light.entryMm[1]-q.roomwardMm
  const contact=[riserX,fixedY,contactZ]
  assert.ok(reach(contact)<=q.reachMm)
  assert.ok(fixedSocket.segment(shoulder,contact)-socketRadius-arm-settings>=s.clearanceMm)
  const span=(xy:P)=>Math.sqrt(q.reachMm**2-(xy[0]-riserX)**2-(xy[1]-fixedY)**2)
  const topLow=q.lowShoulderMm+span(q.firstLighting.lowOperatorXYMm)
  const bottomHigh=q.upperShoulderMm-span(q.upperOperatorXYMm)
  t.diagnostic(JSON.stringify({best,topLow,bottomHigh}))
  assert.ok(bottomHigh>h.finishTopZMm&&topLow<h.finishTopZMm)
  assert.ok(q.upperShoulderMm-q.lowShoulderMm>2*q.reachMm)
})

// A separate fixed vertical trial. The question here starts with captured
// stock. No transfer from firstTurn or rated vertical holding is assumed.
test('two temporary keepers reject direct hand access despite conditional platform retreat',t=>{
  const w=q.platformFootprintMm, half=w/2, space=settings+s.clearanceMm
  const prep=s.appliancePreparation, ground=prep.standingShoulderMm
  assert.equal(q.upperShoulderMm,ground+q.platformDeckMm)
  const [sx,sy]=q.upperOperatorXYMm, dropX=light.verticesMm.at(-2)![0], dropY=light.entryMm[1]-q.roomwardMm
  const floorLamp=unique(unique(lighting.arrangements.filter(a=>a.id==='portable')).sources.filter(a=>a.id==='floor-fill'))
  const [lx,ly]=floorLamp.positionMm, lampR=components.floorLamp.baseDiameterMm/2
  const rest=unique(ins.rests.filter(r=>r.id==='carrier')).box
  const scene=[...bodies.map(o=>o.box),[lx-lampR,ly-lampR,0,2*lampR,2*lampR,b.room.ceilingZMm]]
  const [gw,gd,gh]=s.applianceLead.guideBodyEnvelopeMm
  // Borrow only the guide's spatial envelope. Each temporary keeper must
  // prevent axial slip independently, which a mere lead guide cannot prove.
  const sites=[{id:'upper',height:q.upperShoulderMm},{id:'lower',height:q.lowShoulderMm}].map(c=>({
    ...c,point:[dropX,dropY,c.height],box:[dropX-gw/2,dropY-gd/2,c.height-gh/2,gw,gd,gh]
  }))
  const r=light.cable.diameterMm/2
  const stock=[dropX-r,dropY-r,sites[1].height,2*r,2*r,sites[0].height-sites[1].height]
  const clear=(box:P)=>Math.min(...scene.map(o=>gap(box,o)),fixedSocket.box(box)-socketRadius,
    b.room.ceilingZMm-box[2]-box[5])-settings
  for(const box of [stock,...sites.map(c=>c.box)]) assert.ok(clear(box)>=s.clearanceMm)
  // One direct lateral landing must clear the lamp base. Keep the existing
  // carrier rest and park the empty deck immediately west of its clearance.
  const west=lx+lampR+space+half, raised=west+w+space, park=rest[0]-space-half
  const floorX=dropX, floorZ=q.standingBodyHeightMm
  const sweep=(a:number,c:number,height:number)=>[Math.min(a,c)-half,sy-half,0,Math.abs(c-a)+w,w,height]
  const landing=sweep(west,west,floorZ), deck=sweep(raised,park,q.platformDeckMm)
  const late=sweep(west,floorX,floorZ), parked=sweep(park,park,q.platformDeckMm)
  assert.ok(raised<park&&gap(deck,landing)>=space&&gap(parked,late)>=space)
  const motions=[sweep(raised,west,q.platformDeckMm+floorZ),deck,late]
  for(const box of motions){
    assert.ok(clear(box)>=s.clearanceMm)
    assert.ok([stock,...sites.map(c=>c.box)].every(o=>gap(box,o)>=space))
    const area=b.room.bands.reduce((n,[x0,y0,x1,y1])=>n+
      Math.max(0,Math.min(x1,box[0]+box[3])-Math.max(x0,box[0]))*
      Math.max(0,Math.min(y1,box[1]+box[4])-Math.max(y0,box[1])),0)
    assert.ok(Math.abs(area-box[3]*box[4])<1e-6)
  }
  const high=[raised,sy,q.upperShoulderMm], mid=[floorX,sy,ground], low=[floorX,sy,q.lowShoulderMm]
  const reachAt=(p:P)=>Math.hypot(p[0]-dropX,p[1]-dropY)
  const reachZ=(p:P)=>Math.sqrt(q.reachMm**2-reachAt(p)**2)
  const upperMin=high[2]-reachZ(high),lowerMax=low[2]+reachZ(low)
  assert.ok(distance(high,sites[0].point)<=q.reachMm&&distance(low,sites[1].point)<=q.reachMm)
  assert.ok(sites.every(c=>distance(mid,c.point)>q.reachMm))
  assert.ok(upperMin>ground+reachZ(mid)&&lowerMax<ground-reachZ(mid))
  assert.ok(upperMin-lowerMax>2*q.reachMm)
  // Separate the surrounding room from the intended keeper. Only the
  // finger front may touch that keeper. Keep the cable present, including
  // against the endpoint sphere of the inherited shoulder-contact model.
  const approach=(body:P,site:typeof sites[number])=>{
    const isUpper=site.id==='upper', point=site.point
    const [fx,fy,fz]=isUpper?q.hands.upperFingerSizeMm:q.hands.lowerFingerSizeMm
    const [px,py,pz]=isUpper?q.hands.upperPalmSizeMm:q.hands.lowerPalmSizeMm
    const y=point[1]-gd/2-fy/2, line=[point[0],y,point[2]]
    const fingers=[dropX-fx/2,y-fy/2-py,point[2]-fz/2,fx,fy+py,fz]
    const palm=[dropX-px/2,y-fy/2-2*py,point[2]-pz/2,px,2*py,pz]
    const forearm=[Math.min(body[0],dropX),sy,point[2],Math.abs(body[0]-dropX),y-sy,0]
    assert.ok(y-py>sy&&distance(body,line)<=q.reachMm)
    // End sphere and finger face are centred on the cable in X and Z.
    // The stock passes through the keeper; it does not end at its centre.
    return {room:Math.min(clear(fingers),clear(palm),clear(forearm)-arm),
      fingersToCable:gap(fingers,stock)-settings,palmToCable:gap(palm,stock)-settings,
      armToCable:dropY-y-r-arm-settings,armToKeeper:fy/2-arm-settings}
  }
  const contacts=[approach(high,sites[0]),approach(low,sites[1])]
  for(const c of contacts){
    assert.ok(c.room>=s.clearanceMm)
    assert.ok(c.fingersToCable<s.clearanceMm&&c.armToCable<s.clearanceMm)
    assert.ok(c.armToKeeper<s.clearanceMm&&c.palmToCable>=s.clearanceMm)
  }
  assert.ok(contacts[0].armToCable+settings<0)
  // A worker crosses the deck edge, then the empty deck moves while the
  // worker remains at the landing, then the worker crosses to the floor
  // station. Adjacent states must share both footprints. Each individual
  // swept box above is an enclosure, not evidence the worker can descend.
  type State={worker:number,platform:number,held:readonly string[]}
  const both=sites.map(c=>c.id)
  const route:State[]=[{worker:raised,platform:raised,held:both},{worker:west,platform:raised,held:both},
    {worker:west,platform:park,held:both},{worker:floorX,platform:park,held:both}]
  const check=(states:State[])=>{
    for(let j=1;j<states.length;j++){
      const a=states[j-1],c=states[j]
      if(!both.every(id=>a.held.includes(id)&&c.held.includes(id))) return 'support'
      const moves=a.platform!==c.platform,walks=a.worker!==c.worker
      if(moves===walks) return 'disconnected'
      const onDeck=!moves&&(a.worker===a.platform||c.worker===c.platform)
      const body=sweep(a.worker,c.worker,floorZ+(onDeck?q.platformDeckMm:0))
      const platform=sweep(a.platform,c.platform,q.platformDeckMm)
      if(!onDeck&&gap(platform,body)<space) return 'collision'
      if(Math.min(clear(body),clear(platform))<s.clearanceMm) return 'obstruction'
    }
    return 'conditional'
  }
  assert.equal(check(route),'conditional')
  assert.equal(check(route.slice().reverse()),'conditional')
  for(const id of both)assert.equal(check(route.map((v,k)=>k===1?{...v,held:[id]}:v)),'support')
  assert.equal(check([route[0],...route.slice(2)]),'disconnected')
  assert.equal(check([...route.slice(0,3),{...route[3],worker:q.firstLighting.lowOperatorXYMm[0]}]),'collision')
  const oldLanding=sweep(sx-w-space,sx-w-space,floorZ)
  assert.ok(clear(oldLanding)<s.clearanceMm)
  const [x0,z0,x1,z1]=h.carrierXZMm
  const projecting=components.wallLamp.reservedCompleteProjectionMm
  const fitting=[x0,h.frontYMm-projecting,z0,x1-x0,projecting,z1-z0]
  assert.equal(gap(fitting,stock),0)
  assert.equal(gap(fitting,late),0)
  assert.ok(distance(high,[runX,dropY,z])>q.reachMm)
  t.diagnostic(JSON.stringify({contacts,raised,west,park,upperMin,lowerMax,midMin:ground-reachZ(mid),midMax:ground+reachZ(mid),
    highReach:reachAt(high),minSweep:Math.min(...motions.map(clear)),originalParkingDeficit:space+q.firstLighting.lowOperatorXYMm[0]+w-park}))
})

test('selecting lamps alone does not delete the saved high feed and loses arrival on removal of floor fill',()=>{
  const compare=(arrangement:string,failedSourceId:string|null)=>deriveStudyLighting({
    ...lighting.request,arrangement,failedSourceId
  },b,components)
  const portable=compare('portable',null), failed=compare('portable','floor-fill')
  const retained=compare('lamps-with-wall','floor-fill')
  const scheme=unique(portable.arrangements.filter(a=>a.id===portable.selectedArrangement))
  assert.equal(scheme.fixedLightPoints,0)
  assert.ok(scheme.roles.every(role=>role.liveSourceIds.length&&role.photometricAdequacy==='UNMEASURED'))
  assert.ok(Object.values(scheme.photometry).every(n=>n===null))
  assert.equal(portable.controls.ordinaryArrivalWorking,true)
  assert.equal(failed.controls.ordinaryArrivalWorking,false)
  assert.ok(failed.diagnostics.some(d=>d.code==='IAS_LIGHTING_ARRIVAL_UNAVAILABLE'))
  assert.equal(retained.controls.ordinaryArrivalWorking,true)
  for(const trial of [portable,failed,retained]){
    assert.deepEqual(trial.circuit.feeders.map(f=>[f.way,f.pathMm]),lighting.circuit.feeders.map(f=>[f.way,f.pathMm]))
    assert.deepEqual(trial.kitchen,lighting.kitchen)
  }
})

test('an open channel does not unblock either whole-stock sequence',t=>{
  // Rotate the IAS-02S S-D trial section upright as a comparison only.
  // These dimensions are allowances, not an admitted electrical enclosure.
  const dry={width:150,face:18,projection:45,maxLength:1200}
  const {railWidthMm:rail,steelThicknessMm:back}=components.cornerConstruction
  const space=settings+s.clearanceMm,r=light.cable.diameterMm/2
  const X=light.verticesMm.at(-2)![0],Y=light.entryMm[1]-q.roomwardMm
  const Z=s.appliancePreparation.standingShoulderMm
  const depth=(projection:number)=>{
    const front=h.frontYMm-projection
    return {front,inside:Math.min(Y-r-front-dry.face,h.frontYMm-back-Y-r,dry.width/2-rail-r)}
  }
  const thin=depth(dry.projection),middle=depth(lighting.request.serviceTotalDepthMm),deep=depth(h.totalDepthMm)
  assert.ok(thin.inside<0&&middle.inside<space&&deep.inside>=space)
  // The deep face and its entire normal withdrawal occupy this union. Test
  // without the projecting fitting as a more favourable first access case.
  const draw=h.normalDrawMm
  const cover=[X-dry.width/2,deep.front-draw,Z-dry.maxLength/2,dry.width,dry.face+draw,dry.maxLength]
  const stance=[X-q.platformFootprintMm/2,q.upperOperatorXYMm[1]-q.platformFootprintMm/2,
    0,q.platformFootprintMm,q.platformFootprintMm,q.standingBodyHeightMm]
  const travel=deep.front-stance[1]-stance[4]-space
  assert.ok(travel>0&&travel<draw&&gap(cover,stance)===0)
  // A bare section gripped while entering the open channel: allow the
  // finger pads to touch the wire. Keep the palm and arm budgets separate.
  const [px]=q.hands.upperPalmSizeMm, fingerDepth=q.hands.upperFingerSizeMm[1]
  const sideGap=(dry.width-px)/2-rail,palmGap=fingerDepth/2-r
  assert.ok(sideGap>=space&&palmGap<space)
  // Even if the arm proxy is removed the adverse palm result survives.
  // The lay-in control starts the preformed vertical clear of both lips.
  // Its normal displacement is transverse to the service-spine penetration.
  const spine=unique(b.electrical.walls.filter(w=>w.id==='service-spine'))
  const guideAt=unique(light.wallCrossings.filter(w=>w.wallId===spine.id))
  assert.equal(spine.a[0],spine.b[0])
  assert.ok(guideAt.straightThroughCore)
  const [gx,gy,gz]=guideAt.centreMm
  assert.ok(light.pathMm.some((p,i)=>i>0&&Math.min(p[0],light.pathMm[i-1][0])<=gx&&
    Math.max(p[0],light.pathMm[i-1][0])>=gx&&[p,light.pathMm[i-1]].every(v=>v[1]===gy&&v[2]===gz)))
  const move=Y-(deep.front+dry.face)+r+space
  const transverse=opening-guide-r
  assert.ok(move>transverse)
  // The opposite control pays out the whole tail straight through the
  // unmodified sleeve before making any local turn. Even drop alone must
  // be available. Do not count a diagonal or a later feed as this sequence.
  const limit=unique(b.room.walls.filter(w=>w.id==='sw-south-pilaster'))
  assert.ok(limit.axis==='x'&&limit.fromMm<x&&x<limit.toMm)
  const room=face-limit.fixedMm,drop=z-light.entryMm[2]
  assert.ok(drop>room)
  assert.ok(drop+s.tailOrderAllowanceMm>room)
  t.diagnostic(JSON.stringify({thin,middle,deep,travel,draw,sideGap,palmGap,move,transverse,room,drop}))
})
