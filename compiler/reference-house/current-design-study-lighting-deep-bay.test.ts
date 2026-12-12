/** Single-occurrence adverse study. No changed saved stage, stock order or
 * installation approval. See project/ias/study-lighting-deep-bay-result.md. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {prepareCurrentDesignCompile} from './current-design/compile.js'
import {resolveCurrentDesign} from './current-design/resolve.js'
import {readEngineeringEditDocument} from './current-design/engineering-edit.js'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from './current-design/assemblies/study-lighting.js'
import {pathSeparation,segmentBoxDistance} from '../../project/had/studies/service-interface-geometry.mjs'

const d=readEngineeringEditDocument(JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8')))
const kit=await prepareCurrentDesignCompile(d.design).studyRoomKit(
  {schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit!},d.stages.distributedFloor)
const b=lightingBasis(resolveCurrentDesign(d.design),kit), components=readLightingComponents()
const s=components.circuitDesign, q=s.installation, local=components.localHomeRunCandidate
const proposal={
  id:'IAS/STUDY/deep-bay/1', extra:25, box:[225,150,75] as const,
  depth:85, axis:1238, lowerRail:1270, portInset:40,
  cover:[1115,165,1285,335] as const
}
const lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting!},b,{
  ...components,
  circuitDesign:{...s,boxSizeMm:proposal.box,boxRearMm:s.boxRearMm+proposal.extra},
  localHomeRunCandidate:{...local,additionalCornerDepthMm:local.additionalCornerDepthMm+proposal.extra,
    sourceRiseMm:local.sourceRiseMm+proposal.box[1]-s.boxSizeMm[1]}
})
const wallId='study-L-north'
function unique<T>(matches:readonly T[]){
  if(matches.length!==1) throw Error('IAS_DEEP_BAY_SOURCE_REQUIRED')
  return matches[0]
}
const wall=unique(b.electrical.walls.filter(w=>w.id===wallId))
const light=unique(lighting.circuit.feeders.filter(f=>f.way===s.lighting.way))
const socket=unique(lighting.circuit.feeders.filter(f=>f.way===s.socket.way))
const crossing=(f:typeof light)=>unique(f.wallCrossings.filter(w=>w.wallId===wallId))
const face=wall.a[1]-wall.t/2, R=s.bendRadiusMm, settings=2*s.settingMm
const opening=Math.min(q.mouthClearMm,q.sleeveOuterMm-2*q.sleeveWallMm)/2
const guide=q.guideEccentricityMm+q.guideRadialClearanceMm
type P=readonly number[]
const distance=(p:P,r:P)=>Math.hypot(...p.map((v,i)=>v-r[i]))
const gap=(a:P,c:P)=>Math.hypot(...[0,1,2].map(i=>Math.max(0,a[i]-c[i]-c[i+3],c[i]-a[i]-a[i+3])))
const h=lighting.construction.localHomeRunComparison, c=lighting.circuit, box=c.sourceBox
const core=lighting.construction.coreFaceYMm
const [,bottom,right,top]=box.openingXZMm
const pair=settings+s.clearanceMm, edge=s.settingMm+s.clearanceMm
const {axis,depth,lowerRail}=proposal
const straight=axis-R-right
const socketZ=top-proposal.portInset, lightZ=bottom+proposal.portInset
const rail=unique(lighting.construction.fixedRails.filter(r=>r.xMm[0]>right))
const bore=crossing(light).boreDiameterMm
const frontLining=core-face
const near=(n:number,want:number)=>assert.ok(Math.abs(n-want)<1e-6,`${n} != ${want}`)

test('the retained upper port and the full wall impose incompatible limits on the box rear',()=>{
  assert.deepEqual([h.totalDepthMm,frontLining],[120,27])
  assert.deepEqual(box.openingXZMm,[890,175,1115,325])
  assert.deepEqual(box.boxMm,[890,3069.5,175,225,75,150])
  const transitions=c.homeRuns.map(r=>r.transition)
  const ports=transitions.map(t=>core-t.sourcePortMm[1])
  assert.deepEqual(ports,[59,77,43])
  assert.ok(transitions.every(t=>t.homeRunInterfaceMm[2]===425))
  near(transitions[2].straightAboveMm,3.873440116)
  assert.ok(transitions[2].straightAboveMm<s.clearanceMm)
  const shallowAxis=frontLining+R+s.settingMm
  const sideMinimumFront=shallowAxis+s.gland.locknutCornersMm/2+edge
  const latestRear=Math.min(...ports)-s.toolDiameterMm/2-edge
  const earliestRear=sideMinimumFront-proposal.box[2]
  near(latestRear,8.5)
  near(earliestRear,30.85)
  near(sideMinimumFront-latestRear,97.35)
  assert.ok(earliestRear>latestRear)
  assert.ok(depth>shallowAxis)
  near(core-box.boxMm[1]-depth-s.gland.locknutCornersMm/2-edge,-.85)
  assert.ok(socketZ-lightZ-s.gland.locknutCornersMm/2-s.toolDiameterMm/2-pair>16)
  assert.deepEqual(transitions.map(t=>t.counterholdRearReserveMm),[-3.5,14.5,-19.5])
  assert.ok(c.issues.some(reason=>reason.endsWith('source-gland-tool-rejected')))
  assert.equal(box.portPatternAndHolderCADQualified,false)
})

// Keep the native prefix from the board up to the last straight heading west.
// Only the two proposed tails are new. Quarter circles carry an explicit chord bound.
function drop(f:typeof light, z:number) {
  const [oldX,y,high]=f.verticesMm.at(-5)!
  const [east,ey,ez]=f.verticesMm.at(-6)!
  assert.ok(oldX<axis && east>axis+2*R && ey===y && ez===high)
  const i=f.pathMm.findIndex(p=>p[0]===east-R && p[1]===y && p[2]===high)
  assert.ok(i>0 && high-z>2*R && y-R>wall.a[1]+wall.t/2)
  const arc=(point:(co:number,si:number)=>number[])=>Array.from({length:31},(_,i)=>{
    const t=i*Math.PI/60
    return point(Math.cos(t),Math.sin(t))
  })
  const enter=arc((co,si)=>[axis+R-R*si,y,high-R+R*co])
  const south=arc((co,si)=>[axis,y-R+R*co,z+R-R*si])
  const west=arc((co,si)=>[axis-R+R*co,core-depth+R-R*si,z])
  const through=[south.at(-1)!,west[0]]
  assert.ok(through[1][1]<face)
  assert.ok(through.every(p=>p[0]===axis && p[2]===z))
  const path=[...f.pathMm.slice(0,i+1),...enter,...south,...west,[right,core-depth,z]]
  const error=Math.max(f.chordErrorMm,R*(1-Math.cos(Math.PI/120)))
  return {path,error,y,radius:f.cable.diameterMm/2}
}

test('the lower lighting end avoids the retained socket but spacing cannot qualify the route',t=>{
  const a=drop(light,lightZ), d=drop(socket,socketZ)
  assert.deepEqual([a.y,d.y,lightZ,socketZ],[3515,3475,215,285])
  const separation=pathSeparation(a.path,d.path)-a.error-d.error-a.radius-d.radius
  t.diagnostic('paired stock gap before settings '+separation)
  assert.ok(separation>pair)
  assert.ok(axis+bore/2+pair<unique(wall.holes??[])[0])
  assert.equal(crossing(socket).boreDiameterMm,bore)
  assert.ok(lowerRail+rail.xMm[1]-rail.xMm[0]<h.bayPlanMm[2])
  near(lowerRail-axis-bore/2-pair,7)
  assert.ok(rail.xMm[0]-axis-bore/2-pair<0)
  near(straight-box.endReleaseRequiredMm-pair,9.3)
  const routes=b.electrical.serviceRoutes.filter(r=>r.path.length>1 &&
    !['power-incoming','power-distribution','lighting-controls-data'].includes(r.id))
  assert.ok(routes.some(r=>r.id==='incoming-water'))
  for(const route of routes)for(const run of [a,d])
    assert.ok(pathSeparation(run.path,route.path)-run.error-run.radius>50,route.id)
  assert.equal(box.renewal.physicalQualified,false)
})

test('protected stock cannot be handed from the open turn to the straight grip before the gland',()=>{
  const r=q.capOuterMm/2, cap=q.capLengthMm, finger=q.hands.lowerFingerSizeMm[0]
  const lip=right+s.gland.projectionMm
  const tip=lip+pair
  const [left,low,east,high]=proposal.cover
  near(opening-r-guide,1)
  assert.ok(depth-R-frontLining>=s.settingMm)
  // As the rear advances around the open quarter-turn the far end follows
  // a tangent. Its maximum D is bounded by R sin(t)+cap cos(t)+r.
  const extremeD=depth-R+Math.hypot(R,cap)+r
  assert.ok(extremeD<core-h.frontYMm)
  // Entire room-side motion from mouth through to the westernmost cap tip.
  // Include both ends, the radial envelope and the unchanged socket path.
  const swept=[tip-r,core-extremeD,lightZ-r,axis-tip+2*r,extremeD-frontLining+r,2*r]
  assert.ok(swept[0]>left && axis+r+pair<east && axis+r+pair<lowerRail)
  assert.ok(lightZ-r-pair>low && socketZ+r+pair<high)
  const other=drop(socket,socketZ)
  const clearance=Math.min(...other.path.slice(1).map((p,i)=>segmentBoxDistance(other.path[i],p,swept)))
  assert.ok(clearance-other.error-other.radius>pair)
  // Reach the retained side gland as closely as the end allowance permits.
  // Until a bare-tail grip is secure the sleeve and bend bed must carry the stock.
  const remaining=axis-R-(tip+cap)
  near(remaining,17)
  const handX=right+q.hands.lowerContactFromPortMm
  assert.ok(handX-finger/2<tip+cap && handX+finger/2>tip)
  assert.ok(remaining<finger)
  const needed=s.gland.projectionMm+pair+cap+pair+finger
  near(needed,91)
  near(needed-straight,18)
  const railWidth=rail.xMm[1]-rail.xMm[0]
  const minimumBand=R+needed+bore/2+pair+railWidth
  near(minimumBand,186)
  near(h.bayPlanMm[2]-right,185)
  assert.ok(minimumBand>h.bayPlanMm[2]-right)
  assert.ok(remaining+1<finger && remaining+3===finger)
})

test('enclosure and module first rests overlap and the retained emitter limits appliance access',()=>{
  const cradle=box.renewal.cradlePlanMm, module=h.firstRestPlanMm
  near(h.caseRestPlanMm[1],cradle[1])
  assert.ok(cradle[0]<module[2] && cradle[2]>module[0])
  near(cradle[1]-module[3],-8)
  near(box.renewal.moduleReserveMm,-18)
  near(s.clearanceMm-box.renewal.moduleReserveMm,23)
  assert.equal(h.caseRenewal.length,3)
  assert.ok(h.caseRenewal.every(e=>e.restReservesMm.moduleCradle<local.minimumResidualMm))
  assert.ok(c.issues.includes('sourcebox-complete-renewal-rejected'))
  const op=c.applianceLead.operation
  const emitter=unique(op.furnitureChecks.filter(p=>p.id==='service-emitter-study-W'))
  near(emitter.reserveMm,14.038612276)
  assert.ok(emitter.reserveMm<op.furnitureMinimumMm)
  assert.ok(c.issues.includes('appliance-plug-operator-field-rejected'))
  assert.equal(h.status,'GEOMETRY_REJECTED')
  assert.equal(c.status,'DESIGN_REJECTED')
})

test('the parked chair permits driver positions alone, not a protected grip or occupied rest',()=>{
  const furniture=b.electrical.furnitureSolids
  const chair=unique(furniture.filter(p=>p.id==='study-chair'))
  const desk=unique(furniture.filter(p=>p.id==='study-desk'))
  const [x,y,z,width,length,height]=chair.box
  const driver=h.handToolReference
  const [left,low,east,high]=proposal.cover
  const radius=c.applianceLead.operation.bodyRadiusMm
  const deskEnd=desk.box[1]+desk.box[4]
  const south=h.frontYMm-driver.lengthMm
  const available=south-deskEnd-length-2*radius
  near(available-3*pair,7.5)
  // Equalize desk/chair, chair/worker and worker/tool clearances.
  const space=available/3, travel=y-deskEnd-space
  near(travel,82.5)
  const swept=[x,y-travel,z,width,length+travel,height]
  const parked=[x,y-travel,z,width,length,height]
  const sx=(left+east)/2, sy=south-radius-space
  const operator=[sx-radius,sy-radius,0,2*radius,2*radius,q.firstLighting.lowBodyHeightMm]
  const shoulder=[sx,sy,q.lowShoulderMm]
  const draw=components.projectRequirements.panelRoomwardDrawMm
  const cover=[left,h.frontYMm-draw,low,east-left,draw+components.projectRequirements.removableFaceDepthMm,high-low]
  near(gap(swept,desk.box),space)
  near(gap(parked,operator),space)
  assert.ok(gap(chair.box,operator)<pair && gap(cover,operator)>pair)
  // Treat chair travel and worker occupation separately. Empty exit first
  // shifts north, then laterally east. No carried cover or occupied cradle.
  const north=[...operator], exit=[...operator]
  north[4]+=travel
  exit[1]+=travel
  exit[3]+=2*radius
  for(const envelope of [swept,north,exit]){
    const bands=b.room.bands.filter(r=>r[1]<envelope[1]+envelope[4]&&r[3]>envelope[1])
    assert.ok(bands.length && bands[0][1]<=envelope[1] && bands.at(-1)![3]>=envelope[1]+envelope[4])
    assert.ok(bands.every(r=>r[0]<=envelope[0] && r[2]>=envelope[0]+envelope[3]))
    for(const p of furniture.filter(p=>p.id!==chair.id))assert.ok(gap(envelope,p.box)>=pair,p.id)
    if(envelope!==swept)assert.ok(gap(envelope,parked)>=pair && gap(envelope,cover)>=pair)
  }
  const inset=components.commonDepthCornerCandidate.fixingEdgeMm
  const r=driver.maximumDiameterMm/2, palmY=south+(driver.lengthMm-driver.bladeLengthMm)/2
  const [a,v,w]=q.hands.lowerPalmSizeMm
  for(const tx of [left+inset,east-inset])for(const tz of [low+inset,high-inset]){
    const palm=[tx-a/2,palmY-v/2,tz-w/2,a,v,w]
    const tool=[tx-r,south,tz-r,2*r,driver.lengthMm,2*r]
    near(gap(operator,tool),space)
    assert.ok(gap(operator,palm)>=pair)
    assert.ok(distance(shoulder,[tx,palmY,tz])<q.reachMm)
  }
  const grip=[right+q.hands.lowerContactFromPortMm,core-depth,lightZ]
  near(distance(shoulder,grip),678.421882017)
  near(distance([sx,sy+travel,q.lowShoulderMm],grip),612.433669878)
  assert.ok(distance(shoulder,grip)>q.reachMm && distance([sx,sy+travel,q.lowShoulderMm],grip)>q.reachMm)
  const m=h.firstRestPlanMm
  assert.equal(gap(operator,[m[0],m[1],0,m[2]-m[0],m[3]-m[1],b.room.ceilingZMm]),0)
})
