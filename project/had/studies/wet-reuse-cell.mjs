// G116: reuse the south bay, without equating clearance with fitted or site evidence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a),end=(b,i)=>b[i]+b[i+2]
const plan=b=>[b[0],b[1],b[3],b[4]],box=(p,z=0,h=3170)=>[p[0],p[1],z,p[2],p[3],h]
const area=(a,b)=>Math.max(0,Math.min(end(a,0),end(b,0))-Math.max(a[0],b[0]))*Math.max(0,Math.min(end(a,1),end(b,1))-Math.max(a[1],b[1]))
const expand=(p,t)=>[p[0]-t,p[1]-t,p[2]+2*t,p[3]+2*t]
const move=(a,i,x)=>a.map((v,j)=>i===j?x:v)
const translate=(a,dx,dy)=>a.map((v,j)=>j===0?v+dx:j===1?v+dy:v)
const sweep=(a,b)=>{assert.deepEqual(a.slice(3),b.slice(3));assert(a.slice(0,3).filter((x,i)=>Math.abs(x-b[i])>1e-7).length<=1);return a.slice(0,3).map((x,i)=>Math.min(x,b[i])).concat(a.slice(3).map((x,i)=>x+Math.abs(a[i]-b[i]))) }
const pad=(b,p,z)=>[b[0]-p,b[1]-p,b[2]-z,b[3]+2*p,b[4]+2*p,b[5]+2*z]
const blob=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const rad=q=>q.radius+(q.sagitta??0)
const held={matchedFittedReleaseAndTools:null,independentStationaryTailAndLoadedCapture:null,actualIsolationRetirementAndReconnection:null,actualReceivingRestAndReinstatement:null,actualIndependentDoorPierAndFoundation:null,actualFrostDrainAndPressure:null,actualDryGradeAndWalkwayJoin:null,actualSiteAndDischarge:null}
export const REUSE_WET=Object.freeze({main:[12153,-4715,2340,2880],nib:[12153,-1835,2312,122],rack:[12415.025702,-4480,1130,1787.025702],wall:200,actorX:13943,actorY:-3550,gaugeX:13080,head:2325,roof:3170,setting:10,target:15,zSetting:10,restHeight:25,upperAxisRaise:0,actual:held})
function source(name,pin){const b=readFileSync(new URL(name,import.meta.url));assert.equal(blob(b),pin,'Historical source bytes changed '+name);return JSON.parse(b)}
function arch(d,centre,span,sourceRing){const rise=sourceRing.head-sourceRing.spring,t=sourceRing.thickness,R=d*d/(8*rise)+rise/2,ext=t*d/2/R,raw=[centre-d/2,centre+d/2],ring=[raw[0]-ext,raw[1]+ext];return {raw,clear:[raw[0]+150,raw[1]-150],ring:ring.map(f),endReserveMm:[f(ring[0]-span[0]),f(span[1]-ring[1])],radiusMm:f(R),riseMm:rise,radialMm:t,springMm:sourceRing.spring,crownMm:sourceRing.crown,actualSupport:null}}
export function compareReuseWetCell(bound={},overrides={}){
 const g=bound.g114??source('./wet-exterior-result.json','9df81a20be2c6bc766942e0cc8795efb3c5636eb'), previous=bound.g115??source('./wet-detached-result.json','fd61d476573eaf3c3672ada4be7b6329e934b0db')
 assert.deepEqual(g.sameState.retainedCold,previous.sameState.retainedCold);assert.equal(previous.sameState.walkwayPedestrianOnly,true)
 const s={...REUSE_WET,...overrides,actual:{...held,...overrides.actual}}
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(held).sort());assert(Object.values(s.actual).every(q=>q===null),'actual fit/site not known')
 for(const p of [s.main,s.nib,s.rack])assert(p.length===4&&p.every(Number.isFinite)&&p[2]>0&&p[3]>0)
 const {main,nib,rack,wall,actorX,actorY,gaugeX,head,roof,setting,target,zSetting,restHeight,upperAxisRaise}=s
 assert.equal(end(main,1),nib[1]);assert.equal(main[0],nib[0]);assert(nib[2]<=main[2]&&nib[3]<wall)
 const west=main[0]+wall,east=end(main,0)-wall,south=main[1]+wall,north=end(nib,1)-wall,nibEast=end(nib,0)-wall
 const room=[west,south,east-west,north-south],active=[rack[0],rack[1]+700,rack[2],rack[3]-700],eastStrip=[end(rack,0),south,east-end(rack,0),north-south]
 const northGauge=arch(980,gaugeX,[west,nibEast],g.structure.portal.sourceRing),eastActor=arch(1000,actorY,[south,north],g.structure.portal.sourceRing)
 const portal={northGauge,eastActor,head,roof,actorClearHeadReserveMm:f(head-2300-setting-target),frameTopToSpringMm:f(northGauge.springMm-head-100),roofToRingCrownMm:f(roof-northGauge.crownMm),cornerStepMm:main[2]-nib[2],radialRingVsWallThicknessDifferent:true,actualFrameWeatherFireSupportAndIndependentThrust:null}
 const outsideEast=end(main,0),outsideNorth=end(nib,1),walls=[
  {id:'west',box:box([main[0],south,wall,north-south])},{id:'south',box:box([main[0],main[1],main[2],wall])},
  {id:'north-west',box:box([main[0],north,northGauge.clear[0]-main[0],wall])},{id:'north-east',box:box([northGauge.clear[1],north,end(nib,0)-northGauge.clear[1],wall])},
  {id:'north-header',box:box([northGauge.clear[0],north,680,wall],head,roof-head)},
  {id:'east-south',box:box([east,south,wall,eastActor.clear[0]-south])},{id:'east-north',box:box([east,eastActor.clear[1],wall,north-eastActor.clear[1]])},
  {id:'east-header',box:box([east,eastActor.clear[0],wall,700],head,roof-head)},
  {id:'step-shoulder',box:box([end(nib,0),north,main[2]-nib[2],nib[1]-north])}]
 assert(Number.isFinite(restHeight)&&restHeight>=15&&Number.isFinite(upperAxisRaise)&&upperAxisRaise>=0)
 const dx=rack[0]-g.wet.fit.rack[0],dy=rack[1]-g.wet.fit.rack[1],rows=g.wet.operations.map((q,i)=>{const yy=dy+(i%2===0?10:19.025702);const raise=(p)=>move(p,2,p[2]+(i>=2?upperAxisRaise:0));return{id:q.id,axis:raise(translate(q.axis,dx,yy)),initial:raise(translate(q.initial,dx,yy)),oldRest:raise(translate(q.firstCapturedRest,dx,yy))}})
 const tails=g.wet.tailClearance.map(q=>{const i=rows.findIndex(r=>q.id.startsWith(r.id+'/')),yy=dy+(i%2===0?10:19.025702);return{id:q.id,duty:rows[i].id,points:q.points.map(p=>{const t=translate(p,dx,yy);return move(t,2,t[2]+(i>=2?upperAxisRaise:0))}),radius:q.radius}})
 const siblings=rows.map(q=>({id:q.id,points:[[rack[0]+15,...q.axis.slice(1)],[end(rack,0)-15,...q.axis.slice(1)]],radius:tails[0].radius}))
 const retainedPipes=g.wet.retainedPipes,retainedBoxes=g.wet.retainedBoxes;assert.equal(retainedPipes.length+retainedBoxes.length,43)
 const priorBox=previous.sameState.retainedWetBay;assert.deepEqual(priorBox,[12153,-4715,2429,2880])
 const actorAisleY=rack[1]+350,actorPath=[[rows[0].axis[0],actorAisleY],[actorX,actorAisleY],[actorX,actorY],[outsideEast,actorY],[18775,actorY],[18775,-5500],[6000,-5500],[6000,-1500]]
 const aRad=325+setting,actorPlan=(path,p)=>tubeBoxGap(path.map(q=>[...q,0]),box(p,-1,2),aRad)
 const actorTail=tails.map(q=>({id:q.id,reserveMm:f(actorX-aRad-setting-Math.max(...q.points.map(p=>p[0]))-rad(q))}))
 const tailWalls=tails.map(q=>({id:q.id,minAfterSettingMm:f(min(walls.map(w=>tubeBoxGap(q.points,pad(w.box,setting,0),rad(q))))),actualStationaryReaction:null}))
 const actorWalls=walls.filter(w=>!w.id.includes('header')).map(w=>({id:w.id,reserveMm:f(actorPlan(actorPath.slice(0,4),plan(w.box)))}))
 const northRestY=north-640-25,receiver=[gaugeX-340,outsideNorth,680,690],receivingBody=[gaugeX-315,outsideNorth+25,restHeight,630,640,720]
 const exteriorPlans=previous.wet.site.protectedPlans.filter(q=>q.id!=='south-bay')
 const xret=exteriorPlans.map(q=>({id:q.id,plan:q.plan,mainOverlapMm2:f(area(main,q.plan)),nibOverlapMm2:f(area(nib,q.plan)),receiverOverlapMm2:f(area(receiver,q.plan)),actorReserveMm:f(actorPlan(actorPath.slice(3),q.plan))}))
 const tubeRows=(p,q)=>({id:p.id,reserveMm:f(tubeBoxGap(p.points,q,rad(p)))})
 const boxRows=(p,q)=>({id:p.id,reserveMm:f(boxGap(p.box,q))})
 const stage=(id,a,b,row,retired=[],tailRetired=[],ownRelease=false)=>{
  const sw=sweep(a,b),adv=pad(sw,setting,zSetting),advPlan=pad(sw,setting,0)
  const other=siblings.filter(q=>q.id!==row.id&&!retired.includes(q.id)),retainedTail=tails.filter(q=>!tailRetired.includes(q.duty)),own=retainedTail.filter(q=>q.duty===row.id)
  const check=(v)=>[...retainedPipes.map(p=>tubeRows(p,v)),...retainedBoxes.map(p=>boxRows(p,v)),...walls.map(p=>boxRows(p,v)),...other.map(p=>tubeRows({...p,id:p.id+'/installed'},v)),...retainedTail.filter(q=>!ownRelease||q.duty!==row.id).map(p=>tubeRows(p,v))]
  const planar=check(advPlan),full=check(adv),limiting=full.toSorted((p,q)=>p.reserveMm-q.reserveMm).slice(0,4)
  const floor=f(adv[2]),ceiling=f(head-adv[2]-adv[5]);return{id,from:a,to:b,sweep:sw.map(f),settingSweep:adv.map(f),retiredDuties:retired,diagnosticallyRemovedTails:tailRetired,planSettingMinimumMm:min(planar.map(v=>v.reserveMm)),fullSettingMinimumMm:min(full.map(v=>v.reserveMm)),floorReserveMm:floor,headReserveMm:ceiling,limiting,checks:full,actorReserveMm:f(actorPlan(actorPath.slice(0,4),plan(adv))),ownReleaseContactRows:ownRelease?own.map(p=>tubeRows(p,adv)):[],fittedReleaseQualified:false,actualPositiveCapture:null,qualified:false}
 }
 // Existing lower packages move down while disengaging. Upper no-lift packets move north,
 // with northmost first. Retiring a body does NOT prove that a pipe tail has been removed.
 const order=[rows[0],rows[1],rows[3],rows[2]]
 const make=(row,i,removeTails)=>{
  const retired=order.slice(0,i).map(x=>x.id),tailRetired=removeTails?retired:[],low=row.id.startsWith('dhw-')
  const a=row.initial,b=low?move(a,2,restHeight):move(a,1,northRestY),n=low?move(b,1,northRestY):b,e=move(n,0,receivingBody[0]),d=move(e,2,restHeight),out=receivingBody
  const seq=[stage('01-capture-and-disengage',a,b,row,retired,tailRetired,true),...(low?[stage('02-north-translation',b,n,row,retired,tailRetired)]:[]),stage('03-gauge-align',n,e,row,retired,tailRetired),...(low?[]:[stage('04-lower-after-north-clearance',e,d,row,retired,tailRetired)]),stage('05-north-receive',d,out,row,retired,tailRetired)]
  return {id:row.id,initial:a,axis:row.axis,firstCapture:b,northRest:n,aligned:e,lowered:d,outside:out,verticalTravelMm:b[2]-a[2],stages:seq,minimumMm:min(seq.map(q=>Math.min(q.fullSettingMinimumMm,q.floorReserveMm,q.headReserveMm,q.actorReserveMm))),noLoadTransferGranted:true,actualTailRetirementAndRenewal:null}
 }
 const operations=order.map((q,i)=>make(q,i,false)),removedTailsSensitivity=order.map((q,i)=>make(q,i,true))
 const shoulderPath=actorPath.slice(0,4).map(q=>[...q,1450]),reach=600
 const reachRows=tails.map(q=>{const p=q.id.endsWith('/west-tail')?q.points.at(-1):q.points[0],d=tubeBoxGap(shoulderPath,[p[0]-.000001,p[1]-.000001,p[2]-.000001,.000002,.000002,.000002],0);return {id:q.id,nominalInnerReleaseFace:p,nearestShoulderMm:f(d),reserveMm:f(reach-d),actualToolAndGrip:null}})
 const upperLiftReach=rows.slice(2).map(q=>{const lifted=move(q.initial,2,q.initial[2]+820),d=tubeBoxGap(shoulderPath,lifted,0);return {id:q.id,lifted,nearestWholeBoxShoulderDistanceMm:f(d),bestReachReserveMm:f(reach-d)}})
 const upperLift={requestedMm:820,upperGaugeTopBeforeLiftMm:rows[2].initial[2]+rows[2].initial[5],roofMm:roof,roofReserveMm:roof-(rows[2].initial[2]+rows[2].initial[5]+820+setting+target),portalHeadMm:head,portalHeadReserveIfTransferredRaisedMm:head-(rows[2].initial[2]+rows[2].initial[5]+820+setting+target),reach:upperLiftReach,scope:'The raised gauge can be below roof but cannot be transferred through the low portal in that pose. The closest point on the entire box is an optimistic reach bound; actual handle/tool farther away. Neither rating nor capture is inferred.'}
 // Exact STR phase identities are checked from the historic archived replay; null axes remain null.
 const str=bound.strReplay??JSON.parse(readFileSync(new URL('../../str/studies/court-east-haunch-reentry-replay.json',import.meta.url)))
 assert.equal(str.checks.length,74);assert.equal(new Set(str.checks.map(q=>q.id)).size,74)
 const reentry=str.checks.map(p=>{const {identity,...row}=p;assert.equal(createHash('sha256').update(JSON.stringify({haunch:str.haunch.boxXYZXYZMm,...row})).digest('hex'),identity);const gaps=[main,nib,receiver].map(b=>{const axes=p.axesXYZMm.slice(0,2).map((r,i)=>r===null?null:Math.max(r[0]-end(b,i),b[i]-r[1]));return Math.max(...axes.filter(Number.isFinite))-2*setting});return{id:p.id,identity,axes:p.axesXYZMm,afterOpposedSettingMm:gaps.map(f)}})
 const sourceFoldedRoute=previous.sameState.sourceFoldedProtectedRoute,foot=previous.sameState.actualFoldedFoot,priorEscape=previous.interfaces.escape.sourceFoldedApproach
 assert.deepEqual(foot,[1500,-600,-1800]);assert.deepEqual(sourceFoldedRoute.at(-1),foot)
 const supportSequence=[{id:'isolate-and-prove-zero-pressure',required:'Independent duty shut-offs either side, prove trapped inventory drained; preserve separate house cold entry.',ratedEvidence:null},{id:'engage-stationary-tail-restraints',required:'Positive opposed support both fixed tails before joint break; transfers to independent foundation.',ratedEvidence:null},{id:'engage-complete-moving-package',required:'Separate device captures all fitted moving mass before release; maintain both reactions.',ratedEvidence:null},{id:'first-rest-and-transfer',required:'Positive capture stays until separate rated receiving support verified loaded; move to north rest while actor uses separate east path.',ratedEvidence:null},{id:'retire-tail-if-necessary',required:'Do not equate retired moving body with removed fixed tails. Prove independent isolations, remaining-duty continuity, end caps, withdrawal/tool paths, reinstatement before next stage.',ratedEvidence:null},{id:'reverse-and-pressure-test',required:'Reverse captured phases for each new assembly; no pressure until all joints reinstated and house protection verified.',ratedEvidence:null}]
 const withheld=Object.values(s.actual).every(x=>x===null)
 return {schema:'had-g116-reused-wet-bay/1',settings:s,main,nib,rack,room,active,eastStrip,portal,walls,receiver,receivingBody,actor:{path:actorPath,tailRows:actorTail,wallRows:actorWalls,tailMinimumMm:min(actorTail.map(q=>q.reserveMm)),wallMinimumMm:min(actorWalls.map(q=>q.reserveMm)),eastPortalCentre:[outsideEast,actorY],exteriorRows:xret,completeRoute:[...actorPath.map(p=>[...p,null]),...previous.sameState.sourceThresholdJoin,...sourceFoldedRoute.slice(1)],foot,retainedCanopyPostGuardConflicts:priorEscape.postGuard,gradeJoin:priorEscape.approachGap,westBypass:previous.dry.routeToFoot.westBypass.slice().reverse(),gardenEndpoint:previous.dry.routeToFoot.westBypass[0],actualIndependentGradeAndEscape:null},area:{oldMm2:priorBox[2]*priorBox[3],newMm2:main[2]*main[3]+nib[2]*nib[3],changeMm2:main[2]*main[3]+nib[2]*nib[3]-priorBox[2]*priorBox[3]},site:{retainedRows:xret,reentry,minimumPhaseReserveMm:min(reentry.flatMap(x=>x.afterOpposedSettingMm)),westGapMm:main[0]-12000,westIndependent700DeficitMm:700-(main[0]-12000),noInventedSite:true},rows,tails,tailWalls,reachRows,operations,removedTailsSensitivity,upperLift,supportSequence,containment:{minimumFloorReserveAtRestMm:restHeight-zSetting,extraUpstandWithoutViolatingTargetMm:restHeight-zSetting-target,actualDrainBlockedOutletAndWarning:null,actualPressureIsolationAndFrost:null,sourceDesignFlowLMin:g.wet.safety.comparisonSourceFlow},retainedObstacleCount:43,sourceFourDuties:rows.map(q=>q.id),actual:s.actual,allActualEvidenceWithheld:withheld,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,completeRouteProved:false,adoptedHouse:false}
}
