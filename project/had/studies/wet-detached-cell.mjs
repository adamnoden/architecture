// G115: move full wet maintenance out of the house. Exact G114 source comparison;
// no permission for new masonry, structures, fittings, drainage, or site use.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
import {pathSeparation} from './service-interface-geometry.mjs'
const f=x=>+x.toFixed(6),min=x=>Math.min(...x),max=x=>Math.max(...x)
const end=(b,i)=>b[i]+b[i+2],expand=(b,r)=>[b[0]-r,b[1]-r,b[2]+r*2,b[3]+r*2]
const area=(a,b)=>f(Math.max(0,Math.min(end(a,0),end(b,0))-Math.max(a[0],b[0]))*Math.max(0,Math.min(end(a,1),end(b,1))-Math.max(a[1],b[1])))
const plan=b=>[b[0],b[1],b[3],b[4]],pb=(a,z=0,h=3170)=>[a[0],a[1],z,a[2],a[3],h]
const p3=p=>[...p,0],rad=p=>p.radius+(p.sagitta??0)
const move=(a,i,v)=>a.map((p,j)=>i===j?v:p),pad=(b,d)=>[b[0]-d,b[1]-d,b[2],b[3]+2*d,b[4]+2*d,b[5]]
const translate=(v,dx,dy)=>v.map((p,i)=>i===0?f(p+dx):i===1?f(p+dy):p)
const sweep=(a,b)=>{assert.deepEqual(a.slice(3),b.slice(3));assert(a.slice(0,3).filter((q,i)=>Math.abs(q-b[i])>1e-7).length<=1,'single axis captured translation');return a.slice(0,3).map((p,i)=>min([p,b[i]])).concat(a.slice(3).map((p,i)=>p+Math.abs(a[i]-b[i]))).map(f)}
const sorted=rows=>rows.toSorted((a,b)=>a.reserveMm-b.reserveMm)
const sha=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const G114_BLOB='9df81a20be2c6bc766942e0cc8795efb3c5636eb'
const actualKeys={matchedFittingAndTool:null,independentStationaryTailAndMovingCapture:null,loweringDeviceAndRest:null,installedRoofPierAndFoundations:null,separatePortalStructureAndDoorKit:null,actualProtectedWestLinkNorthCourtAndGrade:null,siteAndReceivingBoundary:null,closedPressureIsolationDrainAndFrost:null,captureCatchmentWarningsAndSeparateDischarge:null,independentSupportedConnectionsAndCutover:null}
const roomOf=(b,t)=>[b[0]+t,b[1]+t,b[2]-2*t,b[3]-2*t]
function archScreen(rawWidth,rise,thickness,clearWallSpan){
 const radius=rawWidth**2/(8*rise)+rise/2,extension=thickness*rawWidth/2/radius,outerSpan=rawWidth+2*extension
 return {rawWidthMm:rawWidth,riseMm:rise,ringRadialMm:thickness,radiusMm:f(radius),projectedEndExtensionEachMm:f(extension),outerSpanMm:f(outerSpan),clearWallSpanMm:clearWallSpan,centredResidualMm:f(clearWallSpan-outerSpan),centredGeometryFits:clearWallSpan>=outerSpan,actualBearingThrustAndSupport:null}
}
function bodyRows(path,rects,radius){return rects.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(path.map(p3),pb(q.plan,-1,2),radius))}))}
function roomBounds(box,room,head,exitNorth=false){return{west:f(box[0]-room[0]),east:f(end(room,0)-box[0]-box[3]),south:f(box[1]-room[1]),north:exitNorth?null:f(end(room,1)-box[1]-box[4]),floor:box[2],head:f(head-box[2]-box[5])}}
function gapRows(box,pipes,boxes){
 const comparisons=[...pipes.map(p=>({id:p.id,reserveMm:f(tubeBoxGap(p.points,box,rad(p)))})),...boxes.map(q=>({id:q.id,reserveMm:f(boxGap(q.box,box))}))]
 return {minimumMm:min(comparisons.map(q=>q.reserveMm)),limiting:sorted(comparisons).slice(0,4),comparisons}
}
export function compareDetachedCell(bound,settings={}){
 const {g114:g,geometry:v}=bound
 assert.equal(sha(Buffer.from(JSON.stringify(g)+'\n')),G114_BLOB,'Exact G114 receipt needed')
 assert.deepEqual(v.wetCell,[14617,-4715,3094,3412]);assert.deepEqual(v.wetRack,[15081.5,-4250.5,1130,1758])
 assert.deepEqual(v.wetReceiving,[680,690]);assert.equal(v.wetEscape,700);assert.equal(v.wetTrialWidth,2794)
 assert.deepEqual(g.wet.source.retainedCold,g.sameState.retainedCold)
 const geo=bound.previous.previous.live.bound.geometry,src=bound.previous.previous.live.source
 const nativePav=geo.pavilionAccess
 assert.deepEqual(nativePav.pavilion.body,[14500,0,3450,2100])
 assert.deepEqual(nativePav.pavilion.working,[14500,-1800,3450,1800])
 assert.deepEqual(geo.walkway.centres,[[6000,-1500],[6000,-5500],[18775,-5500],[18775,550]])
 const s={cellWidth:v.wetCell[2],rackLength:v.wetRack[3],rackEastShift:0,rowSouthShift:0,rowNorthShift:0,gaugePortalCentre:16200,actorPortalCentre:-3550,head:2300,actual:actualKeys,...settings,actual:{...actualKeys,...settings.actual}}
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(actualKeys).sort());assert(Object.values(s.actual).every(q=>q===null),'No invented site, structural, fitted or physical evidence')
 for(const k of ['cellWidth','rackLength','rackEastShift','rowSouthShift','rowNorthShift','gaugePortalCentre','actorPortalCentre','head'])assert(Number.isFinite(s[k]))
 const wall=429.5,set=10,target=15,r=350,actorRad=335,head=3170
 const cell=[v.wetCell[0],v.wetCell[1],s.cellWidth,v.wetCell[3]],rack=[f(v.wetRack[0]+s.rackEastShift),v.wetRack[1],v.wetRack[2],s.rackLength],room=roomOf(cell,wall)
 const west=cell[0]+wall,east=end(room,0),south=room[1],north=end(room,1),weatherNorth=end(cell,1),weatherEast=end(cell,0)
 assert.equal(west,room[0]);assert.deepEqual(v.wetReceiving,g.structure.portal.gaugeSetPlan)
 const rackSouthAisle=[rack[0],rack[1],rack[2],700],activeWet=[rack[0],rack[1]+700,rack[2],rack[3]-700]
 const eastStrip=[end(rack,0),south,east-end(rack,0),room[3]],northCourtInside=[west,end(rack,1),room[2],north-end(rack,1)]
 const [dx,dy]=[rack[0]-g.wet.fit.rack[0],rack[1]-g.wet.fit.rack[1]]
 const rows=g.wet.operations.map((q,i)=>{const yy=dy+(i%2===0?s.rowSouthShift:s.rowNorthShift);return {id:q.id,twoRowIndex:q.twoRowIndex,verticalSign:q.verticalSign,axis:translate(q.axis,dx,yy),initial:translate(q.initial,dx,yy),rest:translate(q.firstCapturedRest,dx,yy)}})
 const tails=g.wet.tailClearance.map(q=>{const row=rows.find(v=>q.id.startsWith(v.id+'/')),yy=dy+(row.twoRowIndex===0?s.rowSouthShift:s.rowNorthShift);return{id:q.id,points:q.points.map(p=>translate(p,dx,yy)),radius:q.radius}})
 const capR=max(tails.map(rad))
 const installed=rows.map(row=>({id:row.id+'/installed-sibling',points:[[rack[0]+15,...row.axis.slice(1)],[end(rack,0)-15,...row.axis.slice(1)]],radius:capR}))
 // Supplied G114 retained house-side source geometry is not deleted by the overlay.
 const retainedPipes=g.wet.retainedPipes,retainedBoxes=g.wet.retainedBoxes
 const tailClearance=tails.map(q=>({id:q.id,points:q.points,radius:q.radius,againstRetained:retainedBoxes.map(p=>({id:p.id,reserveMm:f(tubeBoxGap(q.points,p.box,rad(q)))})),againstRetainedPipes:retainedPipes.map(p=>({id:p.id,reserveMm:f(pathSeparation(q.points,p.points)-rad(q)-rad(p))})),againstSiblingTails:tails.filter(p=>p!==q&&p.id.split('/')[0]!==q.id.split('/')[0]).map(p=>({id:p.id,reserveMm:f(pathSeparation(q.points,p.points)-rad(q)-rad(p))})),actualTailLoadAndSupport:null}))
 // Source radial ring family (300 mm rise and 215 radial) is only a shape comparison.
 // Source closure sensitivity retains both 150 mm lateral fitted budgets, not an approved frame.
 const sourceRing=g.structure.portal.sourceRing,rise=sourceRing.head-sourceRing.spring,thick=sourceRing.thickness,infill=150
 assert.equal(rise,300);assert.equal(thick,215)
 const wideRaw=v.wetReceiving[0]+v.wetEscape+2*infill
 const wide=archScreen(wideRaw,rise,thick,room[2]),smallWide=archScreen(wideRaw,rise,thick,v.wetTrialWidth-2*wall)
 const gRaw=v.wetReceiving[0]+2*infill,aRaw=v.wetEscape+2*infill
 const gArch=archScreen(gRaw,rise,thick,room[2]),aArch=archScreen(aRaw,rise,thick,room[3])
 const pairRaw=gRaw+aRaw,pairRings=gArch.outerSpanMm+aArch.outerSpanMm
 const gaugeRaw=[s.gaugePortalCentre-gRaw/2,s.gaugePortalCentre+gRaw/2],actorRaw=[s.actorPortalCentre-aRaw/2,s.actorPortalCentre+aRaw/2]
 assert(gaugeRaw[0]>=west&&gaugeRaw[1]<=east&&actorRaw[0]>=south&&actorRaw[1]<=north,'trial raw opening outside clear corner faces')
 const gaugeClear=gaugeRaw.map((q,i)=>q+(i===0?infill:-infill)),actorClear=actorRaw.map((q,i)=>q+(i===0?infill:-infill))
 const gEnd=[f(gaugeRaw[0]-gArch.projectedEndExtensionEachMm),f(gaugeRaw[1]+gArch.projectedEndExtensionEachMm)],aEnd=[f(actorRaw[0]-aArch.projectedEndExtensionEachMm),f(actorRaw[1]+aArch.projectedEndExtensionEachMm)]
 const northWall={axis:'Y',inner:north,outer:weatherNorth,raw:gaugeRaw,clear:gaugeClear,head:s.head,gaugeReceivingWidth:680,arch:gArch,ringEnds:gEnd,rawJambResiduals:[f(gaugeRaw[0]-west),f(east-gaugeRaw[1])],ringResiduals:[f(gEnd[0]-west),f(east-gEnd[1])],matchedKit:null,independentSupportAndFoundation:null}
 const eastWall={axis:'X',inner:east,outer:weatherEast,raw:actorRaw,clear:actorClear,head:s.head,actorReceivingWidth:700,arch:aArch,ringEnds:aEnd,rawJambResiduals:[f(actorRaw[0]-south),f(north-actorRaw[1])],ringResiduals:[f(aEnd[0]-south),f(north-aEnd[1])],matchedKit:null,independentSupportAndFoundation:null}
 const roofAboveRing=head-(sourceRing.spring+rise+thick)
 const portals={smallWide,wide,sharedWidePortalDoesNotSeparateActorAndGauge:true,sameWallPair:{necessaryRawWidthMm:pairRaw,projectedPairRingWidthMm:f(pairRings),maximumAvailableClearWallMm:room[2],rawMaterialResidualMm:room[2]-pairRaw,projectedPairRingResidualMm:f(room[2]-pairRings),possibleWithoutRingOverlap:room[2]>=pairRings,scope:'Necessary same-wall family geometry only; common pier/thrust cannot be counted twice.'},northGauge:northWall,eastActor:eastWall,
  centredEastActorSensitivity:{centreY:f((south+north)/2),rawJambEachMm:f((room[3]-aRaw)/2),ringEndResidualEachMm:f((room[3]-aArch.outerSpanMm)/2)},sourcePierWidths: g.structure.portal.sourcePiers.map(q=>q.boxMm[4]),sourceRoofUndersideMm:head,sourceRingToRoofMm:roofAboveRing,bodyRawHeadReserveMm:s.head-2300,bodyAdverseHeadReserveMm:s.head-2300-set-target,actualOpeningSupportWeatherFireAndDoor:null}
 // Finite raw wall and fitted-placeholder blocks. Architectural reservation, not an actual door.
 const walls=[
  {id:'west-cell-wall',box:pb([cell[0],south,wall,room[3]])},{id:'south-cell-wall',box:pb([cell[0],cell[1],cell[2],wall])},
  {id:'north-wall-west-jamb',box:pb([cell[0],north,gaugeClear[0]-cell[0],wall])},{id:'north-wall-east-jamb',box:pb([gaugeClear[1],north,weatherEast-gaugeClear[1],wall])},
  {id:'north-gauge-header',box:pb([gaugeClear[0],north,gaugeClear[1]-gaugeClear[0],wall],s.head,head-s.head)},
  {id:'east-wall-south-jamb',box:pb([east,south,wall,actorClear[0]-south])},{id:'east-wall-north-jamb',box:pb([east,actorClear[1],wall,north-actorClear[1]])},
  {id:'east-actor-header',box:pb([east,actorClear[0],wall,actorClear[1]-actorClear[0]],s.head,head-s.head)}]
 for(const q of tailClearance){q.againstCellWalls=walls.map(w=>({id:w.id,reserveMm:f(tubeBoxGap(q.points,w.box,rad(q)))}));q.minimumCellWallMm=min(q.againstCellWalls.map(w=>w.reserveMm))}
 const westTailReserve=min(tailClearance.filter(q=>q.id.endsWith('/west-tail')).map(q=>q.minimumCellWallMm))
 const tailNeed={westTailSolidWallMinimumMm:westTailReserve,westWallClearanceTargetMm:target,minimumAdditionalRackEastShiftAtTargetMm:f(max([0,target-westTailReserve])),minimumAdditionalRackEastShiftOpposedSettingMm:f(max([0,target+set-westTailReserve])),scope:'The solid west wall intercepts the full tail capsule unless a real matched sleeve/penetration and captured stationary reaction are authored and qualified. No such opening is asserted.'}
 const gaugeCentre=s.gaugePortalCentre,gaugeW=rows[0].rest[3],gaugeD=rows[0].rest[4]
 const insideNorthY=f(north-gaugeD-75),outNorthY=weatherNorth+set+target
 const actorCentreX=east-r,actorAisleY=rack[1]+350
 const gaugeRestInside=[gaugeCentre-gaugeW/2,insideNorthY,15,...rows[0].rest.slice(3)],gaugeRestOutside=[gaugeCentre-gaugeW/2,outNorthY,15,...rows[0].rest.slice(3)]
 const gaugeFieldInside=expand(plan(gaugeRestInside),set+target),gaugeFieldOutside=expand(plan(gaugeRestOutside),set+target)
 const personPath=[[rows[0].axis[0],actorAisleY],[actorCentreX,actorAisleY],[actorCentreX,s.actorPortalCentre],[18775,s.actorPortalCentre]]
 function stage(id,a,b,row,ownJoinedAtStart=false,exitNorth=false){
  const sw=sweep(a,b),settingSweep=pad(sw,set),sibling=installed.filter(q=>!q.id.startsWith(row.id+'/')),own=tails.filter(q=>q.id.startsWith(row.id+'/')),pipes=[...retainedPipes,...sibling,...(ownJoinedAtStart?[]:own)],boxes=[...retainedBoxes,...walls]
  const bare=gapRows(sw,pipes,boxes),adverse=gapRows(settingSweep,pipes,boxes),bounds=roomBounds(settingSweep,room,head,exitNorth)
  const actorReserve=f(tubeBoxGap(personPath.map(p3),pb(plan(settingSweep),-1,2),actorRad))
  return{id,from:a,to:b,sweep:sw,settingSweep,bare,adverse,roomBoundsAfterPlanSetting:bounds,minimumSettingAndFloorCeilingMm:f(min([adverse.minimumMm,...Object.values(bounds).filter(q=>q!==null)])),actorPlanReserveMm:actorReserve,actorTargetPass:actorReserve>=target,joinedTailAtOwnDisengagement:ownJoinedAtStart?gapRows(sw,own,[]):null,actualSupportedPositiveCapture:null,qualified:false}
 }
 const operations=rows.map(row=>{
  const a=row.rest,n=move(a,1,insideNorthY),e=move(n,0,gaugeRestInside[0]),low=move(e,2,15),out=move(low,1,outNorthY)
  const seq=[stage('01-vertical-disengagement-and-capture',row.initial,a,row,true),stage('02-straight-north-at-release-height',a,n,row),stage('03-align-with-independent-north-gauge-portal',n,e,row),stage('04-lower-at-north-court-rest',e,low,row),stage('05-draw-north-to-independent-outside-rest',low,out,row,false,true)]
  const lowerFirst=stage('separate-lower-before-clearing-tails-rejected',a,move(a,2,15),row)
  return {id:row.id,axis:row.axis,twoRowIndex:row.twoRowIndex,verticalSign:row.verticalSign,initial:row.initial,firstCapturedRest:a,northRest:n,portalAlignedAtReleaseHeight:e,lowPortalRest:low,outsideRest:out,stages:seq,directLowerBeforeClearing:lowerFirst,minimumSettingMm:min(seq.map(q=>q.minimumSettingAndFloorCeilingMm)),minimumActorPlanReserveMm:min(seq.map(q=>q.actorPlanReserveMm)),allStagesGeometricallyClear:seq.every(q=>q.minimumSettingAndFloorCeilingMm>=target),allStagesSeparateActor:seq.every(q=>q.actorTargetPass),actualFittedMotionAndReinstatement:null}
 })
 const actorRoomPath=personPath.slice(0,3),actorFullPath=[...personPath,[18775,-5500],[6000,-5500],[6000,-1500]]
 // The projected path continues all the way to the SOURCE front landing end, not a
 // conjectural site exit. Exact body obstruction checks and entry endpoint remain held.
 const bay=g.sameState.wetExternalFixed.access.bay,escX=g.sameState.wetExternalFixed.access.escapeAisleX
 const cargo=Object.entries(geo.cargoOperations).flatMap(([k,q])=>[{id:k+'/body-sweep',plan:q.bodySwept},{id:k+'/actor-sweep',plan:q.actorSwept}])
 const protectedPlans=[...Object.entries(geo.protectedPlan).filter(([id])=>id!=='dock').map(([id,plan])=>({id:'retained/'+id,plan})),{id:'pavilion-body',plan:geo.pavilionBody},{id:'pavilion-working',plan:geo.pavilionWorking},...cargo,{id:'pavilion-waiting',plan:nativePav.controlledApproach.waitBand},{id:'south-bay',plan:bay},...geo.walkwayPosts.map((plan,i)=>({id:'walkway-post/'+i,plan}))]
 const siteRows=protectedPlans.map(q=>({id:q.id,plan:q.plan,cellOverlapMm2:area(cell,q.plan),gaugeReceivingOverlapMm2:area(gaugeFieldOutside,q.plan),gaugeExitSweepOverlapMm2:area(plan(operations[0].stages.at(-1).settingSweep),q.plan)}))
 const actorExternalRows=bodyRows(actorFullPath.slice(2),protectedPlans,r)
 const internalAgainstCells=bodyRows(personPath,[{id:'active-rack',plan:activeWet},...walls.filter(q=>!q.id.endsWith('header')).map(q=>({id:q.id,plan:plan(q.box)}))],actorRad)
 const actorAgainstTails=installed.map(q=>({id:q.id,reserveMm:f(tubeBoxGap(q.points,pb([actorCentreX-actorRad,Math.min(actorAisleY,s.actorPortalCentre),actorRad*2,Math.abs(actorAisleY-s.actorPortalCentre)],0,2300),rad(q)))}))
 const minimumPairX=gaugeCentre+v.wetReceiving[0]/2+r,maximumActorX=east-r
 const maximumGaugeCentreForDistinctActor=f(east-2*r-v.wetReceiving[0]/2)
 const minimumGaugeCentreToClearStore=f(end(geo.cargoOperations.store.bodySwept,0)+v.wetReceiving[0]/2)
 const northSeparationDeficit=f(Math.max(0,minimumGaugeCentreToClearStore-maximumGaugeCentreForDistinctActor))
 const westPortalRaw=[actorAisleY-aRaw/2,actorAisleY+aRaw/2],westRingEnds=[f(westPortalRaw[0]-aArch.projectedEndExtensionEachMm),f(westPortalRaw[1]+aArch.projectedEndExtensionEachMm)]
 const westLink={bayGapMm:cell[0]-end(bay,0),sourceEscapeX:escX,sourceEscapeWidthMm:escX[1]-escX[0],newEscapeWidthMm:v.wetEscape,shortfallMm:v.wetEscape-(escX[1]-escX[0]),gapShortFor700Mm:v.wetEscape-(cell[0]-end(bay,0)),actorDoorAtAisleCentre:{centreY:actorAisleY,raw:westPortalRaw,projectedRingEnds:westRingEnds,southRawJambMm:f(westPortalRaw[0]-south),southRingEndResidualMm:f(westRingEnds[0]-south),actualDoorAndCornerBearing:null},gaugeRestWouldInterruptEscape:true,comparisonPath:[[actorCentreX,s.actorPortalCentre],[actorCentreX,actorAisleY],[(escX[0]+escX[1])/2,actorAisleY],[(escX[0]+escX[1])/2,-5500],[6000,-5500],[6000,-1500]],actualStructuralLinkAndOnwardPath:null}
 const clearS=rows[0].initial[1]-activeWet[1],clearN=end(activeWet,1)-rows[1].initial[1]-gaugeD,spacing=rows[1].axis[1]-rows[0].axis[1],requiredSpacing=gaugeD/2+capR+set+target
 const rowNeed={currentCentreSpacingMm:f(spacing),requiredCentreSpacingMm:f(requiredSpacing),centreSpacingDeficitMm:f(requiredSpacing-spacing),southRawWetMarginMm:f(clearS),northRawWetMarginMm:f(clearN),requiredWetRawEndMarginMm:set+target,minimumRackLengthForTwoRowsAndAisleMm:f(700+gaugeD+requiredSpacing+2*(set+target)),extraRackLengthMm:f(700+gaugeD+requiredSpacing+2*(set+target)-rack[3]),actualRowArchitectureAndLoad:null}
 const testedRackSensitivity=Object.keys(settings).length===0?compareDetachedCell(bound,{rackLength:1787.025702,rowSouthShift:10,rowNorthShift:19.025702,rackEastShift:27.025702}):null
 const rackExpansionSensitivity=testedRackSensitivity?{rack:[...testedRackSensitivity.rack],rows:testedRackSensitivity.rowNeed,tailNeed:testedRackSensitivity.tailNeed,minima:testedRackSensitivity.operations.map(q=>({id:q.id,geometricStageReserveMm:q.minimumSettingMm,actorSettingReserveMm:q.minimumActorPlanReserveMm,allStagesGeometricallyClear:q.allStagesGeometricallyClear})),siteWorkingOverlapMm2:testedRackSensitivity.site.cellNorthOverlapWorkingMm2,scope:'Only the local row-spacing and solid-wall tail envelope failures are repaired geometrically; the owner rack is preserved as primary comparison. Cell/site/cargo, fitted supports and closures still fail.',physicalAcceptance:false}:null
 const actorReach={sourceShoulderReachMm:600,fromSouthAisleToReleaseAxesMm:rows.map(row=>({id:row.id,distanceMm:f(Math.abs(row.axis[1]-actorAisleY)),reserveMm:f(600-Math.abs(row.axis[1]-actorAisleY))})),fromClosestEastBodyCentreToCoreAxisMm:f(end(rack,0)+r-rows[0].axis[0]),fromClosestEastBodyCentreToCoreAxisReserveMm:f(600-(end(rack,0)+r-rows[0].axis[0])),scope:'Horizontal axis-distance stress only; no matched grip/torque/reach/actual tool or special moving support assumed.'}
 const site={protectedPlans,rows:siteRows,cellNorthOverlapWorkingMm2:area(cell,geo.pavilionWorking),northCourtWorkingIntrusionMm:f(weatherNorth-geo.pavilionWorking[1]),minimumSouthShiftToEraseWorkingOverlapMm:f(Math.max(0,weatherNorth-geo.pavilionWorking[1])),southGapToWalkwayOuterMm:f(cell[1]-end(geo.walkwayBands[1],1)),eastGapToWalkwayOuterMm:f(geo.walkwayBands[2][0]-weatherEast),westLink,
  northReceivingAndActor:{maximumGaugeCentreForDistinctActor,minimumGaugeCentreToClearStore,northSeparationDeficitMm:northSeparationDeficit,necessaryGaugeCentreMinMax:[minimumGaugeCentreToClearStore,maximumGaugeCentreForDistinctActor],fitsBoth:northSeparationDeficit<=0,scope:'If a full 700 east strip is retained alongside the north receiving station: at least 680 wide adverse gauge receiving. Necessary raw X intervals, not a universal routing impossibility or site acceptance.'},
  sourceOnwardEndpoint:geo.walkway.centres[0],sourcePavilionEndpoint:geo.walkway.centres.at(-1),sourceGradeComparator:geo.frontApproach,actualProtectedGradeEnd:null,actualExternalIndependentRestAndTravel:null}
 return{schema:'had-detached-wet-maintenance/1',units:'mm',settings:s,cell,room,rack,activeWet,rackSouthAisle,eastStrip,northCourtInside,portals,walls,gaugeRestInside,gaugeRestOutside,gaugeFieldInside,gaugeFieldOutside,rowNeed,rackExpansionSensitivity,tailNeed,tailClearance,operations,
  actor:{bodyRadiusWithSettings:actorRad,requiredBodyRadius:r,personPath,actorFullPath,insideApproachRows:internalAgainstCells,tailReserveRows:actorAgainstTails,exteriorRows:actorExternalRows,actorReach,minimumPersonGaugeCentreX:f(minimumPairX),maximumInsideActorCentreX:maximumActorX,actualDryReachAndEscape:null},site,
  containment:{minimumGaugeFloorReserveMm:min(operations.flatMap(q=>q.stages.map(st=>st.roomBoundsAfterPlanSetting.floor))),maximumAdditionalUpstandAt15TargetMm:0,sourceFlow:g.wet.safety.comparisonSourceFlow,actualFrostProtectionAndFailureDrain:null,actualPressureIsolationAndStationaryTailCapture:null,actualContainedDischargeAndVisibleWarning:null,actualIndependentReceiverAndDryThreshold:null,scope:'15 mm low captured body permits no upstand beyond 15 mm floor target; positive external containment or matched drained enclosure unproved.'},actual:s.actual,source:{exactG114Blob:G114_BLOB,sourceCold:g.sameState.retainedCold,sourceRack:g.wet.fit.rack,sourceGauge:g.wet.operations[0].initial.slice(3),sourceActorWidth:v.wetEscape,sourceFourDuties:rows.map(q=>q.id),walkwayPedestrianOnly:g.sameState.walkwayPedestrianOnly,sourceGeometryUnchanged:true},
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,adoptedHouse:false}
}
