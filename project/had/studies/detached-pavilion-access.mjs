import assert from 'node:assert/strict'

const finite=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const pos=n=>Number.isFinite(n)&&n>0
const rect=r=>finite(r,4)&&r.slice(2).every(pos)
const rx=r=>r[0]+r[2], ry=r=>r[1]+r[3]
const gap=(a,b)=>{
  const x=Math.max(a[0]-rx(b),b[0]-rx(a)),y=Math.max(a[1]-ry(b),b[1]-ry(a))
  return x>0||y>0?Math.hypot(Math.max(x,0),Math.max(y,0)):Math.max(x,y)
}
const box=(a,b,r)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r]
const square=(p,r)=>box(p,p,r)
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],rx(b)-rx(a),ry(b)-ry(a))

export function frontAccessFromModel(m){
  const d=m.archOpeningRegister.GROUND.find(o=>o.id==='front-door'&&o.wall==='outer-south')
  assert.ok(d,'Retained south front door not found')
  return {house:[0,0,m.shell,m.shell],frontDoor:{centre:d.centre,width:d.width,spring:d.spring,head:d.head},
    frontLandingRun:m.sections.waterLevels.landingRun,frontLandingDrop:m.sections.waterLevels.landingDrop,
    sourceApproach:structuredClone(m.approaches)}
}

// The east detour and +300 work strip are development reservations, not an
// actual grade, product, support or access decision.
export const defaultAccessStudy={
  walkway:{
    centres:[[6000,-1500],[6000,-5500],[18775,-5500],[18775,550]],clearWidth:1200,outerWidth:1450,settingEach:25,
    proposedClearHeadroom:2300,postWidth:75,postOffset:675,
    postStations:[{segment:0,at:1200},{segment:0,at:2700},{segment:1,at:1500},{segment:1,at:4500},{segment:1,at:7500},{segment:1,at:10500},{segment:1,at:12000},{segment:2,at:1500},{segment:2,at:3500},{segment:2,at:5400}],
    independentSupport:true,sharedStructure:false,enclosed:false,utilityCarrier:false,roofRunoffToExistingReceiver:false,
    siteGradeZ:null,actualStructure:null,actualRoofReceiver:null,actualFoundation:null
  },
  cargo:{homeOffsetY:1385,restOffsetY:-600,waitingOffsetX:-150,waitingOffsetY:-1450,personDiameter:600,actorGap:25,independentReceivingSupport:true,simultaneousExchanges:false,
    actualSupport:null,actualRatedLoad:null,actualDoorKit:null},
  utilityExclusions:[]
}
export const westWalkwayControl={centres:[[6000,-1500],[6000,-2850],[13725,-2850],[13725,550]],
  postStations:[{segment:0,at:200},{segment:1,at:1500},{segment:1,at:4500},{segment:1,at:7000},{segment:2,at:1550},{segment:2,at:3100}]}

export function evaluateDetachedPavilionAccess(input){
  const {house,frontDoor,frontLandingRun,frontLandingDrop,sourceApproach,protectedPlan,pavilion,store,buffer}=input
  const w={...defaultAccessStudy.walkway,...input.walkway}
  const c={...defaultAccessStudy.cargo,...input.cargo}
  assert.ok(rect(house)&&rect(pavilion.body)&&pos(frontDoor.width)&&Number.isFinite(frontDoor.centre)&&pos(frontLandingRun))
  assert.ok(pos(sourceApproach.clearWidthReservation)&&pos(sourceApproach.front.slopingRun))
  assert.ok([pavilion.workDepth,pavilion.wallReservation,pavilion.divider,pavilion.storeBayWidth].every(pos))
  const [x,y,width,depth]=pavilion.body,wall=pavilion.wallReservation
  const storeBay=[x+wall,y+wall,pavilion.storeBayWidth,depth-2*wall]
  const bufferBay=[rx(storeBay)+pavilion.divider,y+wall,width-2*wall-pavilion.storeBayWidth-pavilion.divider,depth-2*wall]
  assert.ok(rect(storeBay)&&rect(bufferBay))
  const work=[x,y-pavilion.workDepth,width,pavilion.workDepth]
  assert.ok([store,buffer].every(a=>[a.movingWidth,a.movingHeight,a.doorWidth,a.doorHeight,a.settingEach].every(pos)))
  assert.ok(Array.isArray(w.centres)&&w.centres.length>=2&&w.centres.every(p=>finite(p,2)))
  assert.ok([w.clearWidth,w.outerWidth,w.settingEach,w.postWidth,w.postOffset,w.proposedClearHeadroom,c.personDiameter,c.actorGap].every(pos))
  assert.ok([c.homeOffsetY,c.restOffsetY,c.waitingOffsetX,c.waitingOffsetY].every(Number.isFinite))
  for(const p of ['siteGradeZ','actualStructure','actualRoofReceiver','actualFoundation'])assert.equal(w[p],null,p+' requires external evidence')
  for(const p of ['actualSupport','actualRatedLoad','actualDoorKit'])assert.equal(c[p],null,p+' requires external evidence')
  const utilities=Object.fromEntries((input.utilityExclusions??[]).map(({id,rect:r})=>{
    assert.ok(typeof id==='string'&&id.length&&rect(r)&&!Object.hasOwn(protectedPlan,id));return [id,r]
  }))
  assert.equal(Object.keys(utilities).length,(input.utilityExclusions??[]).length,'Duplicate exclusion')
  const obstacles={...protectedPlan,...utilities}
  assert.ok(Object.values(obstacles).every(rect),'All exclusions must be finite rectangles')
  const diagnostics=[]
  const reject=(bad,code)=>{if(bad)diagnostics.push(code)}
  const edges=w.centres.slice(1).map((b,i)=>{
    const a=w.centres[i];assert.ok((a[0]===b[0])!==(a[1]===b[1]),'Finite orthogonal segments required')
    return {a,b,length:Math.hypot(b[0]-a[0],b[1]-a[1])}
  })
  const clearBands=edges.map(({a,b})=>box(a,b,w.clearWidth/2))
  const outerBands=edges.map(({a,b})=>box(a,b,w.outerWidth/2+w.settingEach))
  const posts=w.postStations.flatMap(({segment,at})=>{
    const e=edges[segment];assert.ok(e&&at>0&&at<e.length)
    const dx=(e.b[0]-e.a[0])/e.length,dy=(e.b[1]-e.a[1])/e.length
    return [-1,1].map(s=>square([e.a[0]+dx*at-dy*w.postOffset*s,e.a[1]+dy*at+dx*w.postOffset*s],w.postWidth/2+w.settingEach))
  })
  const exclusionGaps=Object.fromEntries(Object.entries({...obstacles,house,pavilion:pavilion.body,working:work}).map(([k,r])=>[
    k,Math.min(...outerBands.map(b=>gap(b,r)))-w.settingEach
  ]))
  const postMinClear=Math.min(...posts.flatMap(q=>clearBands.map(r=>gap(q,r))))
  const postOuterReserve=w.outerWidth/2-w.postOffset-w.postWidth/2
  const frontJoinReserve=frontDoor.width/2-Math.abs(w.centres[0][0]-frontDoor.centre)-w.clearWidth/2-w.settingEach
  const end=w.centres.at(-1),eastArrivalGap=end[0]-(x+width)-w.outerWidth/2-w.settingEach
  reject(w.clearWidth<sourceApproach.clearWidthReservation,'walkway-clear-width')
  reject(frontJoinReserve<0||w.centres[0][1]!==-frontLandingRun,'walkway-front-join')
  reject(eastArrivalGap<=0||end[1]<y||end[1]>y+depth,'walkway-east-arrival')
  reject(Object.values(exclusionGaps).some(g=>g<=0),'walkway-protected-plan-contact')
  reject(postOuterReserve<0||postMinClear<0,'walkway-post-in-clear-route')
  reject(w.proposedClearHeadroom<2000+w.settingEach,'walkway-headroom')
  reject(!w.independentSupport||w.sharedStructure||w.enclosed||w.utilityCarrier||w.roofRunoffToExistingReceiver,'walkway-independence')
  reject(!c.independentReceivingSupport||c.simultaneousExchanges,'cargo-sequence-independence')

  const equipment={}
  for(const [name,a,bay] of [['store',store,storeBay],['buffer',buffer,bufferBay]]){
    const axis=bay[0]+bay[2]/2,home=[axis,y+c.homeOffsetY],rest=[axis,y+c.restOffsetY]
    const m=a.movingWidth/2+a.settingEach,r=c.personDiameter/2+a.settingEach
    const actor=p=>[p[0],p[1]-m-c.actorGap-r]
    const bodyHome=square(home,m),bodyRest=square(rest,m),actorHome=square(actor(home),r),actorRest=square(actor(rest),r)
    const bodySwept=box(home,rest,m),actorSwept=box(actor(home),actor(rest),r)
    const doorWidthReserve=a.doorWidth-2*m,doorHeightReserve=a.doorHeight-a.movingHeight-2*a.settingEach,actorWidthReserve=a.doorWidth-2*r
    const cargoHomeReserve=inside(bodyHome,bay),actorHomeReserve=inside(actorHome,bay),cargoRestReserve=inside(bodyRest,work),actorRestReserve=inside(actorRest,work)
    const sideActorReserve=(bay[2]-2*m)/2-2*r,clearSouthFace=y-ry(bodyRest)
    const cargoToWalkway=Math.min(...outerBands.map(q=>gap(q,bodySwept)))-w.settingEach
    const actorToWalkway=Math.min(...outerBands.map(q=>gap(q,actorSwept)))-w.settingEach
    const operationExclusionGaps=Object.fromEntries(Object.entries(obstacles).map(([k,q])=>[k,Math.min(gap(bodySwept,q),gap(actorSwept,q))-w.settingEach]))
    reject(home[1]<=rest[1],name+'-draw-direction')
    reject(Math.min(doorWidthReserve,doorHeightReserve,actorWidthReserve)<0,name+'-door-envelope')
    reject(Math.min(cargoHomeReserve,actorHomeReserve)<=0,name+'-home-or-ahead-actor-contact')
    reject(cargoRestReserve<=0||clearSouthFace<=0,name+'-first-rest-not-clear')
    reject(actorRestReserve<=0,name+'-ahead-actor-not-clear')
    reject(Math.min(cargoToWalkway,actorToWalkway)<=0,name+'-cargo-walkway-contact')
    reject(Object.values(operationExclusionGaps).some(g=>g<=0),name+'-operation-protected-contact')
    equipment[name]={bay,doorCentre:axis,home,firstRest:rest,bodyHome,bodyRest,actorHome,actorRest,bodySwept,actorSwept,
      doorWidthReserve,doorHeightReserve,actorWidthReserve,cargoHomeReserve,actorHomeReserve,cargoRestReserve,actorRestReserve,
      sideActorReserve,sideBySideActorFits:sideActorReserve>=0,clearSouthFace,cargoToWalkway,actorToWalkway,operationExclusionGaps,
      minimumClearWorkingDepth:y-actorRest[1],actualTransferPermission:false}
  }
  // Walk from the east canopy along a controlled lateral branch to a dry
  // waiting stance at the eastern edge of the south work strip. The envelope
  // avoids both straight withdrawal sweeps, including their ahead operators.
  // Actual finished level continuity and the final ordinary door are held.
  const waitingCentre=[x+width+c.waitingOffsetX,y+c.waitingOffsetY]
  const branchStart=[end[0],waitingCentre[1]]
  const waitRadius=c.personDiameter/2+w.settingEach
  const waitBand=box(branchStart,waitingCentre,waitRadius)
  const waitToCargo=Object.fromEntries(Object.entries(equipment).map(([name,e])=>[name,
    Math.min(gap(waitBand,e.bodySwept),gap(waitBand,e.actorSwept))]))
  const waitToProtected=Object.fromEntries(Object.entries({...obstacles,house,pavilion:pavilion.body}).map(([k,r])=>[k,gap(waitBand,r)-w.settingEach]))
  const onFinalLeg=edges.at(-1).a[0]===end[0]&&waitingCentre[1]>=Math.min(edges.at(-1).a[1],end[1])&&waitingCentre[1]<=Math.max(edges.at(-1).a[1],end[1])
  reject(!onFinalLeg||Object.values(waitToCargo).some(g=>g<=0)||Object.values(waitToProtected).some(g=>g<=0),'controlled-approach-contact')
  return {scope:'Conditional plan envelopes, not fitted access, site, support transfer or construction',
    house,frontDoor,frontLandingRun,frontLandingDrop,sourceApproach,pavilion:{body:pavilion.body,working:work},
    walkway:{...w,pathLength:edges.reduce((s,e)=>s+e.length,0),segments:edges,clearBands,outerBands,postEnvelopeRectangles:posts,
      postMinClear,postOuterReserve,frontJoinReserve,eastArrivalGap,exclusionGaps,sourceRamp:sourceApproach.front,
      frontDatumQualified:false,coveredFromThresholdProved:false,pedestrianAccessPermission:false,
      endUse:'Open-sided canopy ends at independent east-side arrival; dry graded final approach to controlled south doors remains held.'},
    controlledApproach:{centres:[branchStart,waitingCentre],waitingCentre,waitBand,waitRadius,waitToCargo,waitToProtected,
      onFinalLeg,finalLinkCovered:false,actualGradeContinuity:null,doorIngressHeld:true},
    cargo:{...c,equipment,minimumClearWorkingDepth:Math.max(...Object.values(equipment).map(r=>r.minimumClearWorkingDepth)),
      independentReceivingSupportQualified:false,actualOccupancyPermission:false,safeCargoMovementPermission:false},
    passedDeclaredGeometry:diagnostics.length===0,diagnostics,holds:[
      'Surveyed grade and front approach tie remain held; a horizontal plan cannot substitute for the D1800 comparison of 36000 sloping run and five landings.',
      'Independent roof, structure, foundations and runoff receiving remain held; no utility carrier/receiver or excavated footing is credited.',
      'Door, loaded guide, actual part/support geometry and pressure-safe receiving are not selected; straight draw uses an ahead actor reservation, not the demonstrably too narrow centred side-by-side lane.',
      'A separate walkway reaches the dry arrival only. No simultaneous personnel ingress through an occupied cargo door, nor crossing of an open clearing task, is credited.'
    ],completeAccessProved:false,operationalPermission:false}
}
