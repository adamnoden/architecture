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

// Independent low-entry alternative: two new wall crossings beside the sourcebox.
// Never count the existing high mouths or a blind corridor descent as accessible.
const sourceBox=lighting.circuit.sourceBox
const [boxLeft,zBottom,boxRight,zTop]=sourceBox.openingXZMm
const access=components.projectRequirements, required=settings+s.clearanceMm
const depth=core-light.entryMm[1]
const lowWorker=unique(ins.firstLightingOperation.crew.filter(c=>c.id==='first-lighting-low-worker'))
const chair=unique(b.electrical.furnitureSolids.filter(c=>c.id==='study-chair'))
const edge=components.commonDepthCornerCandidate.fixingEdgeMm
const rail=unique(lighting.construction.fixedRails.filter(r=>r.xMm[0]>boxRight))
const sourceRear=core-sourceBox.boxMm[1]-sourceBox.boxMm[4]
const bore=crossing(light).boreDiameterMm

test('rear entry through the closed patch consumes the gland space and downstream ports',()=>{
  assert.deepEqual([boxLeft,zBottom,boxRight,zTop],[890,175,1115,275])
  assert.equal(sourceRear,8)
  // Even granting the whole local backing patch, the external 21 cannot fit.
  assert.ok(sourceRear<s.gland.projectionMm)
  const rearWithGland=core-face+s.gland.projectionMm+required
  assert.ok(rearWithGland+sourceBox.boxMm[4]>h.totalDepthMm)
  const ports=lighting.circuit.homeRuns.map(r=>core-r.transition.sourcePortMm[1])
  assert.deepEqual(ports,[59,52,43])
  assert.ok(ports.every(d=>d<rearWithGland))
  const terminal=sourceBox.terminalReservationMm
  // The current socket X and its Z200 entry cross the occupied terminal block.
  const ray=[crossing(socket).centreMm[0],sourceBox.boxMm[1],socket.entryMm[2],0,sourceBox.boxMm[4],0]
  assert.equal(gap(ray,terminal),0)
})

function openElbow(f:typeof light,newX:number) {
  const end=f.entryMm
  assert.ok(end[0]===boxRight&&end[1]===core-depth&&newX-R>boxRight)
  const straight=newX-R-boxRight, tip=depth-R
  const edgeMargin=Math.min(newX-boxRight,h.bayPlanMm[2]-newX,
    end[2]-h.finishBottomZMm,h.finishTopZMm-end[2])-bore/2-required
  const railMargin=rail.xMm[0]-newX-bore/2-required
  const coverMargin=h.totalDepthMm-access.removableFaceDepthMm-depth-f.cable.diameterMm/2-required
  return {straight,tip,edgeMargin,railMargin,coverMargin,
    installed:straight-s.gland.projectionMm-required,
    withdrawal:straight-sourceBox.endReleaseRequiredMm-required}
}
test('the local throat moves only with a changed service lining and end release still fails',()=>{
  const a=openElbow(light,light.verticesMm.at(-2)![0]),b=openElbow(socket,socket.verticesMm.at(-2)![0])
  assert.equal(bore,crossing(socket).boreDiameterMm)
  assert.equal(bore,20)
  assert.equal(a.tip,9)
  assert.equal(core-face-a.tip,18)
  assert.equal(a.tip-access.fixedBoundaryDepthMm,1.5)
  assert.ok(a.tip-access.fixedBoundaryDepthMm<s.settingMm)
  assert.deepEqual([a.straight,b.straight],[40,65])
  assert.deepEqual([a.installed,b.installed],[4,29])
  assert.ok(a.coverMargin>0&&b.coverMargin>0&&a.edgeMargin>0&&b.edgeMargin>0)
  assert.equal(b.railMargin,0)
  assert.ok(a.straight<sourceBox.endReleaseRequiredMm)
  assert.ok(b.withdrawal>0)
  // Even sliding the centre east until the rail budget is used gives
  // only this much X, without the required upstream corridor operation.
  const minX=boxRight+R+sourceBox.endReleaseRequiredMm+required
  const maxX=rail.xMm[0]-bore/2-required
  assert.ok(Math.abs(maxX-minX-1.3)<1e-7)
  assert.ok(openElbow(light,maxX+1).railMargin<0)
  const pair=distance(light.entryMm,socket.entryMm)-s.toolDiameterMm/2-s.gland.locknutCornersMm/2-required
  assert.ok(Math.abs(pair+3.35)<1e-8)
})

// Normal access to a separate short service cover between the box and door stop.
// A full-length driver is tested before any cable forming is given credit.
test('retained chair and stance block the lower cover driver before release',()=>{
  const tool=h.handToolReference, crewBox=lowWorker.boxMm
  const west=boxRight+required,east=h.bayPlanMm[2]-required
  const low=h.finishBottomZMm+required,high=low+components.localHomeRunCandidate.fixedIslandHeightMm
  assert.deepEqual([west,east,low,high],[1130,1285,165,285])
  assert.ok(high>zTop&&low<zBottom)
  assert.ok(west>boxRight&&west<boxRight+s.gland.projectionMm) // root stays masked
  const strip=[west,h.frontYMm-access.panelRoomwardDrawMm,low,east-west,
    access.removableFaceDepthMm+access.panelRoomwardDrawMm,high-low]
  assert.ok(gap(strip,crewBox)>=required)
  const [x0,y0,,w,d]=crewBox
  const south=h.frontYMm-tool.lengthMm
  const r=tool.maximumDiameterMm/2
  for(const tx of [west+edge,east-edge])for(const tz of [low+edge,high-edge]){
    const cylinderBox=[tx-r,south,tz-r,2*r,tool.lengthMm,2*r]
    assert.equal(gap(crewBox,cylinderBox),0)
    assert.ok(x0<=tx&&tx<=x0+w&&y0<=south&&south<=y0+d&&tz<=crewBox[5])
  }
  const yMax=south-d/2-required
  const yMin=chair.box[1]+chair.box[4]+d/2+required
  assert.equal(yMin-yMax,52.5)
  // If the body clears the driver row laterally, even a favourable Y
  // cannot bridge the opposite low screw's X/Z distance from a low shoulder.
  const lateral=(east-west-2*edge)+w/2+r+required
  assert.ok(Math.hypot(lateral,q.lowShoulderMm-(low+edge))>q.reachMm)
  assert.equal(sourceBox.renewal.physicalQualified,false)
})

function parkedChairAccess(west:number,east:number,low:number,high:number){
  const desk=unique(b.electrical.furnitureSolids.filter(c=>c.id==='study-desk'))
  const tool=h.handToolReference
  const [x,y,z,w,d,height]=chair.box
  const travel=sourceBox.boxMm[4] // compare a single sourcebox depth
  const newChair=[x,y-travel,z,w,d,height],sweep=[x,y-travel,z,w,d+travel,height]
  const [,,floor,bodyWidth,bodyDepth,bodyHeight]=lowWorker.boxMm
  const tx=(boxRight+h.bayPlanMm[2])/2
  const shoulderY=h.frontYMm-tool.lengthMm-bodyDepth/2-required-s.settingMm
  const worker=[tx-bodyWidth/2,shoulderY-bodyDepth/2,floor,bodyWidth,bodyDepth,bodyHeight]
  assert.equal(gap(sweep,desk.box),25)
  assert.ok(gap(newChair,worker)>=required)
  assert.ok(gap(chair.box,worker)<required)
  // After tools are away, shift north and then one body width east.
  // These swept boxes apply to the low body alone, with the chair parked.
  const north=[...worker], exit=[...worker]
  north[4]+=travel
  exit[1]+=travel
  exit[3]+=bodyWidth
  const draw=[west,h.frontYMm-access.panelRoomwardDrawMm,low,east-west,
    access.panelRoomwardDrawMm+access.removableFaceDepthMm,high-low]
  for(const box of [north,exit]){
    assert.ok(gap(newChair,box)>=required&&gap(draw,box)>=required)
  }
  for(const box of [sweep,north,exit]){
    for(const o of bodies.filter(o=>o.id!==chair.id))assert.ok(gap(box,o.box)>=required,o.id)
    const bands=b.room.bands.filter(row=>row[1]<box[1]+box[4]&&row[3]>box[1])
    assert.ok(bands.length&&bands[0][1]<=box[1]&&bands.at(-1)![3]>=box[1]+box[4])
    assert.ok(bands.every(row=>row[0]<=box[0]&&row[2]>=box[0]+box[3]))
  }
  const bladeY=h.frontYMm-tool.lengthMm, radius=tool.maximumDiameterMm/2
  const handY=bladeY+(tool.lengthMm-tool.bladeLengthMm)/2
  for(const x of [west+edge,east-edge])
    for(const z of [low+edge,high-edge]){
      const driver=[x-radius,bladeY,z-radius,2*radius,tool.lengthMm,2*radius]
      const [a,b,c]=q.hands.lowerPalmSizeMm
      const palm=[x-a/2,handY-b/2,z-c/2,a,b,c]
      assert.ok(distance([tx,shoulderY,q.lowShoulderMm],[x,handY,z])<=q.reachMm)
      assert.ok(gap(palm,worker)>=required&&gap(driver,worker)>=required)
      for(const o of bodies.filter(o=>o.id!==chair.id)){
        assert.ok(gap(palm,o.box)>=required&&gap(driver,o.box)>=required,o.id)
      }
    }
  return {shoulder:[tx,shoulderY,q.lowShoulderMm],travel}
}

test('a reversible chair translation creates tool space but cannot fix the shared side-entry failure',()=>{
  const low=h.finishBottomZMm+required
  parkedChairAccess(boxRight+required,h.bayPlanMm[2]-required,low,low+components.localHomeRunCandidate.fixedIslandHeightMm)
  assert.ok(openElbow(light,light.verticesMm.at(-2)![0]).withdrawal<0)
})

test('even staggered depths cannot separate both independently serviced side entries',()=>{
  // Give the locknut, not the larger driver, the two edge clearances used
  // by the circuit. Ignore further wall, radius and tool-entry penalties.
  const lock=s.gland.locknutCornersMm/2
  const maxZ=zTop-zBottom-2*(lock+s.settingMm+s.clearanceMm)
  const shallow=R+access.fixedBoundaryDepthMm
  const deep=h.totalDepthMm-access.removableFaceDepthMm-required-
    Math.min(light.cable.diameterMm,socket.cable.diameterMm)/2
  const pitch=s.toolDiameterMm/2+lock+required
  assert.ok(deep>shallow&&maxZ>0)
  assert.ok(Math.abs(maxZ-52.3)<1e-8&&Math.abs(deep-shallow-8.7)<1e-8)
  assert.ok(Math.hypot(maxZ,deep-shallow)<pitch)
  // A taller box would undo this necessary bound only. It does not prove
  // real ports, release, supply continuity, a back-box seal or the route.
  assert.ok(Math.hypot(maxZ+1,deep-shallow)>pitch)
})

// Single comparison only. The nominal Barton stock size supplies no holes,
// useful lid aperture, internal clearance, fixing or handling qualification.
const lowEntryV2={
  id:'IAS/STUDY/low-entry/2',sizeMm:[225,150,75] as const,
  portInsetMm:40,coverHeightMm:170
}
const lift=lowEntryV2.sizeMm[1]-s.boxSizeMm[1]
const taller=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting!},b,{
  ...components,circuitDesign:{...s,boxSizeMm:lowEntryV2.sizeMm},
  localHomeRunCandidate:{...components.localHomeRunCandidate,sourceRiseMm:components.localHomeRunCandidate.sourceRiseMm+lift}
})
const zone=taller.construction.localHomeRunComparison
const tallBox=taller.circuit.sourceBox
const top=tallBox.openingXZMm[3]
const lightZ=top-lowEntryV2.portInsetMm, socketZ=zBottom+lowEntryV2.portInsetMm

test('the taller nominal shell needs a changed outgoing section even at the skirt limit',()=>{
  assert.deepEqual(tallBox.openingXZMm,[boxLeft,zBottom,boxRight,zTop+lift])
  assert.equal(lift,50)
  assert.deepEqual(zone.bayPlanMm,h.bayPlanMm)
  assert.equal(zone.status,'DECLARED_EXTERNAL_CONTAINMENT_CONTINUOUS')
  assert.deepEqual(taller.circuit.issues,[])
  assert.equal(tallBox.renewal.physicalQualified,false)
  assert.deepEqual(tallBox.terminalReservationMm,sourceBox.terminalReservationMm)
  assert.equal(tallBox.portPatternAndHolderCADQualified,false)
  const skirtLimit=zone.finishBottomZMm+required
  const lowering=zBottom-skirtLimit
  assert.equal(lowering,10)
  assert.equal(taller.circuit.homeRuns.length,3)
  for(const r of taller.circuit.homeRuns){
    const old=unique(lighting.circuit.homeRuns.filter(o=>o.id===r.id)).transition
    const t=r.transition
    assert.deepEqual(t.sourcePortMm,[...old.sourcePortMm.slice(0,2),top])
    assert.deepEqual(t.homeRunInterfaceMm,[...old.homeRunInterfaceMm.slice(0,2),old.homeRunInterfaceMm[2]+lift])
    assert.ok(old.homeRunInterfaceMm[2]-top<tallBox.endReleaseRequiredMm+s.settingMm)
    assert.ok(old.straightAboveMm-lift+lowering<0)
    assert.ok(t.straightAboveMm>=s.clearanceMm&&Math.abs(t.straightAboveMm-old.straightAboveMm)<1e-7)
  }
})

test('a taller front opening improves side tool space but cannot buy depth at the fixed boundary',()=>{
  const lock=s.gland.locknutCornersMm/2, tool=s.toolDiameterMm/2
  const pitch=lightZ-socketZ-tool-lock-required
  const edgeMargin=lowEntryV2.portInsetMm-tool-s.settingMm-s.clearanceMm
  assert.ok(Math.abs(pitch-16.65)<1e-8&&edgeMargin===5.5)
  const shallow=R+access.fixedBoundaryDepthMm+s.settingMm
  const deep=core-tallBox.boxMm[1]-lock-s.settingMm-s.clearanceMm
  assert.ok(Math.abs(shallow-deep-3.35)<1e-8)
  assert.ok(depth<deep&&depth<shallow)
  assert.equal(zone.frontYMm,h.frontYMm)
  assert.deepEqual(zone.handToolReference,h.handToolReference)
  const low=zone.finishBottomZMm+required, high=low+lowEntryV2.coverHeightMm
  const east=zone.bayPlanMm[2]-required
  assert.ok(low<zBottom&&high>top&&boxRight+s.gland.projectionMm<east)
  assert.ok(low<socketZ-bore/2-required&&high>lightZ+bore/2+required)
  const {shoulder,travel}=parkedChairAccess(boxRight,east,low,high)
  // The source's lower-tail contact, away from the gland and before R.
  // Only this point may touch stock. No finger or arm sweep is granted.
  const contact=boxRight+q.hands.lowerContactFromPortMm
  const halfFinger=q.hands.lowerFingerSizeMm[0]/2
  assert.ok(contact-halfFinger>boxRight+s.gland.projectionMm+required)
  assert.ok(contact+halfFinger<boxRight+tallBox.endReleaseRequiredMm+required)
  const contacts=[socketZ,lightZ].map(z=>[contact,core-depth,z])
  assert.ok(contacts.every(p=>distance(p,shoulder)>q.reachMm))
  const shifted=[shoulder[0],shoulder[1]+travel,shoulder[2]]
  assert.ok(distance(contacts[0],shifted)>q.reachMm)
  assert.ok(distance(contacts[1],shifted)<q.reachMm)
})

test('the descending socket occupies the light turn even with the two low axes at opposite limits',()=>{
  // Keep the actual incoming westward levels in the hall. Replace only
  // the tails, turning down on independent X axes and then south at R.
  function hall(f:typeof light){
    const [x,y,z]=f.verticesMm.at(-5)!, [east,ey,ez]=f.verticesMm.at(-6)!
    assert.ok(east>rail.xMm[1]+R&&x<boxRight&&y===ey&&z===ez)
    assert.ok(y-R-(wall.a[1]+wall.t/2)>tallBox.endReleaseRequiredMm+required)
    return {y,z}
  }
  const a=hall(light), c=hall(socket)
  const dy=c.y-(a.y-R)
  assert.ok(dy>0&&dy<R&&a.z-R>lightZ+R)
  // Centre of the light arc is (a.y-R,lightZ+R). The negative root
  // must be strictly inside the straight part of the socket descent.
  const hitZ=lightZ+R-Math.sqrt(R**2-dy**2)
  assert.ok(hitZ>socketZ+R&&hitZ<c.z-R)
  assert.ok(Math.abs(hitZ-286.010205)<1e-6)
  const minX=boxRight+R+tallBox.endReleaseRequiredMm+required
  const maxX=rail.xMm[0]-bore/2-required
  const spacing=(light.cable.diameterMm+socket.cable.diameterMm)/2+required
  assert.ok(maxX>minX&&maxX-minX<spacing-required) // bare stock overlaps
  const generousMax=rail.xMm[1]-bore/2-required
  assert.ok(Math.abs(spacing-(generousMax-minX)-.3)<1e-7)
})
