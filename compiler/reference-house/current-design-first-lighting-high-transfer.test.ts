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
