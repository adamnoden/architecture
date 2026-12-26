// One reproducible comparison using exact existing receipts and native geometry
// routines. No new compiler, occupied document, adopted geometry or claim.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {bindWetDedicatedBayProvenance} from './wet-dedicated-bay-provenance.mjs'
import {compareWetDedicatedBayRoute,wetDedicatedBayRouteSettings as R} from './wet-dedicated-bay-route.mjs'
import {compareWetDedicatedBayAccess,wetDedicatedBayAccessSettings as A} from './wet-dedicated-bay-access.mjs'
import {compareWetDedicatedBaySupport,supportSettings as S} from './wet-dedicated-bay-support.mjs'
import {drawDedicatedBay} from './wet-dedicated-bay-drawing.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir='project/had/studies/'
const fmt=v=>+v.toFixed(6)
const end=(r,i)=>r[i]+r[i+2]
const gap=(a,b)=>{let x=Math.max(a[0]-end(b,0),b[0]-end(a,0)),y=Math.max(a[1]-end(b,1),b[1]-end(a,1));return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)}
const expand=(r,n)=>[r[0]-n,r[1]-n,r[2]+2*n,r[3]+2*n]
const overlap=(a,b)=>Math.max(0,Math.min(end(a,0),end(b,0))-Math.max(a[0],b[0]))*Math.max(0,Math.min(end(a,1),end(b,1))-Math.max(a[1],b[1]))
const min=rows=>Math.min(...rows)
const blob=bytes=>createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
export function coupledPadScreen(access,support){
 // Whole source fitted gauge is kept separately from any candidate bay
 // product, but test its 640 x 630 plan envelope in the same station layout.
 const s=access.settings??A
 const gauges=access.gaugeRenewal.rows.map(row=>{
  const sweep=row.sweep
  const checks=support.pads.map((pad,i)=>({pad:i,reserveMm:fmt(gap(sweep,expand(pad,S.setting))),rawOverlapMm2:overlap(sweep,pad)}))
  return {id:row.id,sweep,checks,minReserveMm:min(checks.map(v=>v.reserveMm))}
 })
 const stanceChecks=access.stations.flatMap(st=>[st.normal,st.firstRest].map((o,i)=>({id:st.id,pose:i,reserveMm:fmt(min(support.pads.map(p=>gap(o.bodyPlan,expand(p,S.setting)))))})))
 const actor=access.settings.bodyRadius+access.settings.bodySetting
 const segmentSweep=(a,b)=>expand([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])],actor)
 const pathMargin=path=>fmt(min(path.slice(1).flatMap((b,i)=>support.pads.map(p=>gap(segmentSweep(path[i],b),expand(p,S.setting))))))
 const approaches=[...access.approach.normalPaths.map(row=>({id:row.id,reserveMm:pathMargin(row.path)})),...access.gaugeRenewal.rows.map(row=>({id:row.id+'/gauge-release',reserveMm:pathMargin(row.releasePath)})),{id:'escape',reserveMm:pathMargin(access.approach.escapePath)}]
 const [x0,x1]=support.settings.x,[y0,y1]=support.settings.y
 const movingLoadPoints=access.stations.map(st=>{
  const [x,y]=st.centre,restX=x+access.settings.gaugeTravel,restY=st.restCentre[1]
  return {id:st.id,start:[x,y],eastRest:[restX,y],northRest:[x,restY],
   minimumUnitVerticalBearingAxisReserveMm:Math.min(x-x0,x1-restX,y-y0,y1-restY),
   actualCentreOfGravityAndRating:null}
 })
 const escapeClearance=fmt(min(support.pads.map(p=>gap(access.escapeAisle,expand(p,S.setting)))))
 // A clear broad work strip does not follow from local reachable stances:
 // the frame occupies the nominal full-length work aisle at both ends.
 const workStripReserve=fmt(min(support.pads.map(p=>gap(access.workAisle,expand(p,S.setting)))))
 const actualWorkY=[y0+support.settings.size/2+S.setting+15,y1-support.settings.size/2-S.setting-15]
 const effectiveWorkZone=[access.workAisle[0],actualWorkY[0],access.workAisle[2],actualWorkY[1]-actualWorkY[0]]
 const workZoneStanceReserveMm=fmt(min(access.stations.flatMap(st=>[st.normal,st.firstRest].map(o=>Math.min(o.bodyPlan[1]-actualWorkY[0],actualWorkY[1]-end(o.bodyPlan,1))))))
 const target=15,requiredStationToAxis=actor+S.size/2+S.setting+target
 const northLimit=end(S.bay,1)-S.edge-S.size/2-1
 const shiftSouth=Math.max(0,S.stationY[0]+requiredStationToAxis-northLimit)
 return {gauges,stanceChecks,approaches,movingLoadPoints,minimumMovingUnitBearingAxisReserveMm:min(movingLoadPoints.map(p=>p.minimumUnitVerticalBearingAxisReserveMm)),allApproachPlansClear:approaches.every(p=>p.reserveMm>0),escapeClearanceMm:escapeClearance,nominalFullWorkStripReserveMm:workStripReserve,effectiveWorkZone,workZoneStanceReserveMm,
  allGaugePlanClear:gauges.every(g=>g.minReserveMm>0),allStancePlansClear:stanceChecks.every(v=>v.reserveMm>0),
  requiredStationToAxisMm:requiredStationToAxis,necessarySouthShiftFor15MmActorPadReserveMm:shiftSouth,
  northmostAxisStrictlyInside35InsetMm:northLimit,actualUpperAndLowerTailAndToolCollision:null,
  actualFull620MovingReceiver:null,physicalAcceptance:false}
}
export function compileWetDedicatedBay(workdir=root){
 const {sourceReceipt:w,geometry:g,upstream,utilitySweeps}=bindWetDedicatedBayProvenance(workdir)
 const p=w.source.sources.predecessor,bytes=readFileSync(resolve(workdir,p.path));assert.equal(blob(bytes),p.blob)
 const detached=JSON.parse(bytes),bound={wetTerminal:w,detached,reentry:g.reentryChecks}
 const access=compareWetDedicatedBayAccess(bound),route=compareWetDedicatedBayRoute(w,g),support=compareWetDedicatedBaySupport(w,g)
 assert.deepEqual(route.settings.bay,support.settings.bay);assert.deepEqual(access.bay,support.settings.bay)
 assert.deepEqual(route.settings.bayPads,support.pads)
 for(const t of support.stationLoadPoints){
  assert.deepEqual(route.lowerUpperJoins.find(v=>v.id===t.id).riserXY,t.point)
  assert.deepEqual(access.stations.find(v=>v.id===t.id).centre,t.point)
 }
 const coupled=coupledPadScreen(access,support)
 // Minimum-integer shift for 15 mm work-actor/pad reserve in this selected
 // axis/inset family. Recompute all three methods, never transplant clearance.
 const shift=coupled.necessarySouthShiftFor15MmActorPadReserveMm
 const sy=S.stationY.map(y=>y-shift)
 const y=[sy.at(-1)-coupled.requiredStationToAxisMm,coupled.northmostAxisStrictlyInside35InsetMm]
 const x=[S.x[0],S.stemX+A.gaugeTravel+15]
 const alternativeSupport=compareWetDedicatedBaySupport(w,g,{...S,stationY:sy,y,x})
 const alternativeRoute=compareWetDedicatedBayRoute(w,g,{...R,branches:R.branches.map((b,i)=>({...b,riserY:sy[i]})),bayPads:alternativeSupport.pads})
 const alternativeAccess=compareWetDedicatedBayAccess(bound,{...A,stationYs:[...sy].reverse(),turnY:sy.at(-1)})
 const alternativeCoupled=coupledPadScreen(alternativeAccess,alternativeSupport)
 // Separate the longitudinal protected feeder reservation from the escape.
 // At the opposing east row the fixed pad edge is X13430; current escape
 // starts X13745. Its 315 mm strip cannot contain the 380 mm route plus
 // independent settings and 15 mm residuals. Include actual bend sagitta.
 const padEast=alternativeSupport.pads[1][0]+alternativeSupport.pads[1][2]
 const protectedRadius=w.renewal.crossing.galleryPlan[2]/2+Math.max(...route.lower.routes.map(p=>p.sagittaMm))
 const feederX=Math.ceil(padEast+S.setting+protectedRadius+15)
 const escapeX=Math.ceil(feederX+protectedRadius+S.setting+15)
 const widthIncrease=escapeX-A.escapeAisleX[0]
 const wideBay=[S.bay[0],S.bay[1],S.bay[2]+widthIncrease,S.bay[3]]
 const wideSupport=compareWetDedicatedBaySupport(w,g,{...alternativeSupport.settings,bay:wideBay,feederAxisX:feederX})
 const wideRoute=compareWetDedicatedBayRoute(w,g,{...alternativeRoute.settings,bay:wideBay,feederAxisX:feederX,bayPads:wideSupport.pads})
 const wideAccess=compareWetDedicatedBayAccess(bound,{...alternativeAccess.settings,bay:wideBay,
  escapeAisleX:A.escapeAisleX.map(xx=>xx+widthIncrease),escapeCentreX:A.escapeCentreX+widthIncrease})
 const wideCoupled=coupledPadScreen(wideAccess,wideSupport)
 const dryFeeder={previousEscapeWestMm:A.escapeAisleX[0],opposedPadEastMm:padEast,previousStripMm:A.escapeAisleX[0]-padEast,
  protectedRadiusWithSagittaMm:fmt(protectedRadius),newFeederAxisX:feederX,newEscapeWestMm:escapeX,minimumIntegerWidthIncreaseMm:widthIncrease,
  escapePlanReserveMm:fmt(escapeX-feederX-protectedRadius-S.setting),
  minimumProtectedPadReserveMm:Math.min(...wideRoute.padChecks.map(p=>p.protectedFeederMinMm)),
  minimumOuterBandReserveMm:min(wideAccess.obstacles.map(p=>p.afterOpposedSetting)),
  actualDryProtectedCrossingFromEscapeToWork:null,actualGradeContainmentAndDrainage:null,
  scope:'No longitudinal feeder under the dedicated escape inside this bay; crossings from dry escape to work still need qualified independent protection, depth and drainage. Not site acceptance.'}
 const longestCrossing=Math.max(...route.renewal.draw.map(row=>row.shorterCrossingStraightMm))
 const effectiveMovingR=route.renewal.southAlignedDraw[0].movingRadiusMm
 const stationaryR=route.upper.routes[0].radiusMm+route.upper.routes[0].sagittaMm
 const necessarySideShift=Math.ceil(effectiveMovingR+stationaryR+15)
 const necessaryRestCentreOffset=Math.ceil(route.renewal.restField[2]/2+stationaryR+15)
 const westInside=alternativeSupport.pads[0][0]+alternativeSupport.pads[0][2]
 const eastInside=alternativeSupport.pads[1][0]
 const restWidth=route.renewal.restField[2]
 const centreRange=[westInside+S.setting+15+restWidth/2,eastInside-S.setting-15-restWidth/2]
 const renewalReservation={selectedSameAxisRejected:true,maximumCrossingStraightMm:longestCrossing,
  minimumAxialRestMm:longestCrossing+2*S.setting,minimumRestWidthMm:restWidth,
  minimumIntegerLateralTubeShiftFor15MmMm:necessarySideShift,
  minimumRestCentreOffsetFor15MmMm:necessaryRestCentreOffset,restCentreRangeBetweenPadsMm:centreRange,
  maximumAvailableEastRestOffsetMm:centreRange[1]-S.stemX,
  actualSupportedLateralTransfer:null,actualRestFoundationAndDryGrade:null,
  scope:'Necessary bounds only: tube-to-tube side clearance and a 600 mm rest between the actual comparison pad edges. No fitted end, tool, person, trajectory or new opening credit.'}
 const straightReservation=route.retention.map(row=>({id:row.id,relativeStraightMm:row.relativeLengthMm,comparisonBudgetMm:support.requiredContinuousStraightMm,reserveMm:row.relativeLengthMm-support.requiredContinuousStraightMm,actualAbsoluteStraightAndFitting:null}))
 const article={bay:access.bay,inner:access.inner,house:g.house,pavilion:g.pavilionBody,cargo:g.pavilionWorking,walkway:g.walkwayBands,
  walkwayPosts:g.walkwayPosts,protectedPlan:g.protectedPlan,cartridge:g.cartridgePlan,foul:g.foulStack,dry:g.dryRects,oldRest:g.predecessorFirstRest,utilitySweeps,
  existingHouseColdAxes:g.existingHouseColdAxes}
 const methods=Object.fromEntries(['wet-dedicated-bay.mjs','wet-dedicated-bay-provenance.mjs','wet-dedicated-bay-route.mjs','wet-dedicated-bay-support.mjs','wet-dedicated-bay-access.mjs','wet-dedicated-bay-drawing.mjs'].map(n=>[n,blob(readFileSync(resolve(workdir,dir+n)))]))
 return {schema:'had-wet-dedicated-bay-result/1',units:'mm',scope:'Pre-site rejected full route; conditional dedicated bay comparison only, no adopted geometry',upstream,methods,article,
  topology:{source:w.constraints.sourceTopology,fourWetDuties:w.constraints.fourWetDuties,walkway:w.constraints.walkway,dryRoute:w.constraints.dryRoute,
   actualSourcePressure:null,designCheckLmin:65,simultaneousDesignSplitLmin:[20,45],verifiedSupply:false},
  access,route,support,coupled,straightReservation,renewalReservation,dryFeeder,wideBayComparison:{scope:"Minimum-integer separate feeder/escape strip; not adopted",support:wideSupport,route:wideRoute,access:wideAccess,coupled:wideCoupled},alternative:{scope:'Minimum integer south shift for local 15 mm stance-pad target, not adopted',shiftSouthMm:shift,
   support:alternativeSupport,access:alternativeAccess,route:alternativeRoute,coupled:alternativeCoupled},
  conclusion:'Retain the south bay reservation as the better local territory; reject the full proposed utility and renewal arrangement. Provide a new independently borne route/rest or a genuinely qualified south entry before further package selection.',
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=compileWetDedicatedBay()
 for(const [name,content] of [['wet-dedicated-bay-result.json',JSON.stringify(result,null,2)+'\n'],['wet-dedicated-bay-plan.svg',drawDedicatedBay(result)]]){
  const path=resolve(root,dir+name)
  if(process.argv.includes('--write'))writeFileSync(path,content)
  else if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),content,'Stale '+name)
  else throw Error('Use --write or --check')
 }
}
