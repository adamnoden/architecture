// Exact G44/G43 source and live native binding; SW dry feeder comparison only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.ts'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.ts'
export const g44Pin=Object.freeze({
 commit:'a74231d8d1eebb1c39da29f957e658e78ed2d40c',tree:'71b4d68549326911b66ef663093f39abb5a5d9b9',parent:'e74d5127d61316c55b101305056405b9cebf79bc',
 receipt:'0fcd531b1023c3cf806a57ae6ce1481362190e17b243b57cad74ddf3672e448b',g43Receipt:'66ba3509eccc9a5a38eab950d42adf3cd3292ea1320ef54f3c412e40f93c9e37',
 sourceIdentity:'457d98e62a6d78571fc09831573d2f6e3c69540536ea868f1dce8d8f72f56236',nativeBinding:'8a0cf41e059ebec1c7869ee94cdd7436c6163bb4a732a808153f9e026ef0481b'
})
const root=fileURLToPath(new URL('../../../',import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex')
const g44Path='project/ias/studies/room-lighting-independent-feeder.results.json',g43Path='project/ias/studies/room-lighting-niche.results.json'
const git=(cwd,args)=>execFileSync('git',['-C',cwd,...args],{maxBuffer:12*1024*1024})
export function verifyG44FeederReceipts(g44Bytes,g43Bytes){
 assert.equal(sha(g44Bytes),g44Pin.receipt,'exact G44 receipt drift')
 assert.equal(sha(g43Bytes),g44Pin.g43Receipt,'exact G43 receipt drift')
 const r=JSON.parse(g44Bytes),p=JSON.parse(g43Bytes)
 assert.equal(r.sourceIdentity,g44Pin.sourceIdentity);assert.equal(r.source.nativeBinding,g44Pin.nativeBinding)
 assert.equal(r.source.local.receipt,p.identity);assert.equal(r.source.local.editIdentity,p.selected.identity)
 assert.equal(r.source.local.geometryDigest,p.selected.geometry.geometryDigest)
 assert.deepEqual(r.source.geometry,p.selected.geometry)
 assert.equal(r.source.local.sourceEdit.cloakSouthShiftMm,125);assert.equal(r.source.local.sourceEdit.storageSouthShiftMm,125)
 assert.equal(r.source.local.escapeReserveMm,17.5);assert.equal(r.source.local.retainedStairAndProtectedRoute,true)
 assert.equal(r.source.local.lowTrial.dryWorkerCrossing.northDeficitMm,185)
 for(const k of ['physicalAcceptance','ownerAcceptance','actualIndependentFeederQualified'])assert.equal(r[k],false)
 assert.equal(p.physicalAcceptance,false);assert.equal(p.selected.fitted.supply.upstream.actualRenewableDryRoute,null)
 return {r,p}
}
export function bindG44FeederSources(workdir=root){
 const g=(...args)=>git(workdir,args),at=p=>g('show',g44Pin.commit+':'+p)
 assert.equal(g('rev-parse',g44Pin.commit+'^{tree}').toString().trim(),g44Pin.tree)
 assert.equal(g('rev-parse',g44Pin.commit+'^').toString().trim(),g44Pin.parent)
 const {r,p}=verifyG44FeederReceipts(at(g44Path),at(g43Path))
 const checks=Object.entries(r.source.sourceHashes).map(([path,expected])=>{
  assert.equal(sha(at(path)),expected,'G44 saved source body drift: '+path)
  const live=resolve(workdir,path),lineageOnly=!existsSync(live)
  if(lineageOnly)assert.match(path,/^project\/ias\/studies\/room-lighting-niche/,'missing live non-G43 source')
  else assert.equal(sha(readFileSync(live)),expected,'current source drift: '+path)
  return {path,sha256:expected,scope:lineageOnly?'immutable G43/G44 lineage only':'exact current source'}
 })
 assert.equal(checks.length,41);assert.equal(checks.filter(c=>c.scope==='exact current source').length,34)
 const native=readBoundOccupiedServices(readCurrentDesignResolution())
 assert.equal(native.binding.digest,g44Pin.nativeBinding,'G44 / current occupied native binding changed')
 const model=JSON.parse(at('project/had/studies/water-replan.json')).model
 const corner=JSON.parse(at('project/str/studies/house-corner-rewind.json'))
 const southOpenings=model.archOpeningRegister.GROUND.filter(o=>o.wall==='outer-south').map(o=>{
  const c=corner.changes.find(v=>v.level==='GROUND'&&v.side===o.wall&&v.id===o.id)
  return {id:o.id,kind:o.kind,clearX:c?.clear??[o.centre-o.width/2,o.centre+o.width/2],sill:c?.sill??o.sill??0,head:c?.head??o.head,rawArchAdmission:false}
 })
 const authoredGradeComparatorMm=model.approaches.authoredExteriorGrade
 assert.equal(authoredGradeComparatorMm,-1800);assert.equal(model.approaches.front.rise,1800)
 return {southOpenings,authoredGradeComparatorMm,source:r.source,local:p.selected.fitted,localAccess:p.selected.access,account:{...g44Pin,checks,currentNativeDigest:native.binding.digest,g43Identity:p.identity,g44Identity:r.identity,scope:'Exact immutable Git objects; live source hashes and current native occupied recomputation. Fetch retained G44 branch to replay. No IAS source materialized into HAD.'}}
}
const dims=b=>[b[2]-b[0],b[3]-b[1]],xywh=([x,y,w,d])=>[x,y,x+w,y+d],grow=(b,t)=>[b[0]-t,b[1]-t,b[2]+t,b[3]+t]
const ov=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const gap=(a,b)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const row=(a,o)=>({id:o.id,boxMm:o.boxMm,gapMm:gap(a,o.boxMm),overlapMm2:ov(a,o.boxMm)})
export const feederStudyHost=Object.freeze({
 outerXYWH:[1000,-3550,3009,2209],roomXYWH:[1429.5,-3120.5,2150,1350],
 boardXYWH:[1479.5,-2095.5,650,300],pvXYWH:[2254.5,-2045.5,500,250],boardWorkingXYWH:[1479.5,-3095.5,650,1000],pvWorkingXYWH:[2204.5,-3045.5,600,1000],dryAisleXYWH:[2854.5,-3095.5,700,1300]
})
const defaults={axisX:3210,turnY:null,sectionZ:600,grossHalfMm:50,host:feederStudyHost,
 actual:{incomingWestService:null,independentBoardAndPvIsolation:null,carrierSupportsAndAnchorage:null,measuredStockAndFittedPassage:null,fireAndWeatherAperture:null,independentEndStationAndDryApproach:null,actualOffAxisCabinetConnection:null,actualWithdrawalAndReceiving:null,realElectricalTests:null}}
export function compareWetDryFeeder(bound=bindG44FeederSources(),choice={}){
 const q={...defaults,...choice}
 assert.deepEqual(Object.keys(q.actual).sort(),Object.keys(defaults.actual).sort(),'All actual evidence fields required');assert(Object.values(q.actual).every(x=>x===null),'No invented actual electrical evidence')
 assert(q.grossHalfMm>0&&Number.isFinite(q.grossHalfMm)&&Number.isFinite(q.axisX)&&Number.isFinite(q.sectionZ))
 const {source:s,local:f,localAccess:a,account}=bound,g=s.geometry,t=s.clearanceMm,r=q.grossHalfMm,x=q.axisX
 const cloak=g.cloakBoundsMm,hanging=g.storageBoxMm,terminal=s.local.terminal,axis=f.wall.axisYZMm
 assert.deepEqual(terminal,f.supply.terminalBoundary.installedCabinetReservationMm)
 assert.deepEqual([g.studyHostFaceXMm,g.cloakHostFaceXMm],[3303,3497])
 assert.equal(f.supply.terminalBoundary.enteredFrom,'Separately retained off-axis resident feeder, independently restrained; local segment remains straight.')
 const y=q.turnY??(hanging[3]+terminal[1])/2
 const room=xywh(q.host.roomXYWH),outer=xywh(q.host.outerXYWH),aisle=xywh(q.host.dryAisleXYWH),board=xywh(q.host.boardXYWH),pv=xywh(q.host.pvXYWH)
 const northRoom=room[3],southFace=s.externalFinishMm
 const eastIncoming=s.local.board.incoming
 assert.deepEqual(eastIncoming.path,[[12000,2200,1500],[9697,2200,1500]])
 const stock=s.stock,rawMouth=stock.diameterMm+2*stock.radialAllowanceMm,capMouth=stock.capDiameterMm+2*stock.radialAllowanceMm
 const studyRun=[x-r,southFace,x+r,y+r],externalRun=[x-r,outer[3],x+r,0]
 const northRun=[x-r,northRoom,x+r,y+r],branch=[x,y-r,cloak[0],y+r],newReceiver=[cloak[0],y-r,cloak[0]+s.receiverLengthMm,y+r]
 const oldReceiver=f.capture.study.planMm,oldCloakReceiver=f.capture.cloak.planMm,oldWorker=f.capture.studyWorker.planMm,oldCloakWorker=f.capture.cloakWorker.planMm
 const oldFront=f.frontRest.restPlanMm,lamp=f.choice.lampBasePlanMm
 const studyExtras=[...g.studyObstacles,{id:'local-study-worker',boxMm:oldWorker},{id:'local-study-receiver',boxMm:oldReceiver},{id:'local-study-front-rest',boxMm:oldFront},{id:'local-study-front-transit',boxMm:f.frontRest.frontTransitPlanMm},{id:'retained-lamp',boxMm:lamp},...a.study.accessStripsMm.map((boxMm,i)=>({id:'local-study-access-'+i,boxMm}))]
 const studyStatic=studyExtras.map(o=>row(studyRun,o)),branchStatic=studyExtras.map(o=>row(branch,o))
 const cloakStatic=[{id:'hanging',boxMm:hanging},{id:'local-cloak-worker',boxMm:oldCloakWorker},{id:'local-cloak-receiver',boxMm:oldCloakReceiver},{id:'local-terminal',boxMm:terminal},{id:'local-cloak-closure-rest',boxMm:s.local.closureRest},...a.cloak.entryStripsMm.map((boxMm,i)=>({id:'local-cloak-entry-'+i,boxMm}))].map(o=>row(newReceiver,o))
 const trimX=g.studyHostFaceXMm-g.trimMm
 const westernCorridor={rawMm:hanging[0]-cloak[0],trimmedMm:hanging[0]-(cloak[0]+g.trimMm)}
 const easternCorridor={rawMm:cloak[2]-hanging[2],trimmedMm:cloak[2]-g.trimMm-hanging[2]}
 const southShelf={freeMm:terminal[1]-hanging[3],grossRequiredMm:2*r+2*t,grossReserveMm:terminal[1]-hanging[3]-2*r-2*t,southernGapMm:y-r-hanging[3],northernGapMm:terminal[1]-y-r}
 const grossSlot=2*r+2*t
 for(const v of [westernCorridor,easternCorridor]){v.requiredMm=grossSlot;v.deficitMm=Math.max(0,grossSlot-v.trimmedMm)}
 const existingWestDirect=[southFace,axis[0]-r,cloak[0],axis[0]+r],sourceAlignedWestConflicts=studyExtras.map(o=>row(existingWestDirect,o)).filter(o=>o.overlapMm2>0)
 // Optimistic planar 600 square and 600 reach. Necessary west-side centre
 // region covered by expanded lamp and retained local worker (not global optimum).
 const w=s.platform.optimisticSquareMm,reach=s.platform.reachMm,h=w/2+t,centreRegion=[x-reach,y-reach,x+reach,y+reach]
 const westCentreRegion=[centreRegion[0],centreRegion[1],x-r-h,centreRegion[3]]
 const l=grow(lamp,h),ow=grow(oldWorker,h)
 const unionBlocksWestSide=l[0]<=westCentreRegion[0]&&l[2]>=westCentreRegion[2]&&ow[0]<=westCentreRegion[0]&&ow[2]>=westCentreRegion[2]&&Math.min(l[1],ow[1])<=westCentreRegion[1]&&Math.max(l[3],ow[3])>=westCentreRegion[3]&&Math.max(l[1],ow[1])<=Math.min(l[3],ow[3])
 const studyNorthLimit=g.walls.find(w=>w.id==='study-cloak-north').finishedFaces[0]-g.trimMm
 const studyReceiverNorth=[x-r,y,x+r,y+s.receiverLengthMm],podReceiver=[x-r,northRoom-s.receiverLengthMm,x+r,northRoom]
 const podChecks=[{id:'board',boxMm:board},{id:'PV',boxMm:pv},{id:'board-working',boxMm:xywh(q.host.boardWorkingXYWH)},{id:'PV-working',boxMm:xywh(q.host.pvWorkingXYWH)},{id:'retained-dry-aisle',boxMm:aisle}].map(o=>row(podReceiver,o))
 const span=y-northRoom,restNorth=studyNorthLimit-y,restSouth=dims(room)[1],shortSpan=cloak[0]-x
 const withdrawal=(length,available)=>({spanMm:length,rawCapLengthLowerBoundMm:length+stock.capLengthMm,rigidCarrierLengthLowerBoundMm:length+t,availableMm:available,rawReserveMm:available-length-stock.capLengthMm,rigidReserveMm:available-length-t,actualMovingFittedEnvelope:null})
 const inboundWall={outerSouthFaceY:0,innerSouthFaceY:southFace,routeX:x,axisZ:q.sectionZ,externalHostNorthWall:[northRoom,outer[3]],houseWeatherWallCrossing:[0,southFace],actualNewPortsAndWeatherRestoration:null}
 const westWindows=bound.southOpenings.filter(o=>o.kind==='window'&&o.clearX[1]<5000)
 const pier=[westWindows[0].clearX[1],westWindows[1].clearX[0]]
 const facadePier={retainedRoughPierX:pier,grossBandX:[x-r,x+r],grossBandZ:[q.sectionZ-r,q.sectionZ+r],leftJambGapMm:x-r-pier[0],rightJambGapMm:pier[1]-x-r,belowAdjacentWindowSillMm:Math.min(...westWindows.map(w=>w.sill))-q.sectionZ-r,existingOpeningAdmitted:false,actualPierBearingAndPenetration:null}
 const offAxis={axisYZ:[y,q.sectionZ],retainedAxisYZ:axis,axisPlanSeparationMm:Math.abs(y-axis[0]),desiredNewBand:[y-r,y+r],retainedBand:[axis[0]-s.receiverWidthMm/2,axis[0]+s.receiverWidthMm/2],bandGapMm:Math.abs(y-axis[0])-r-s.receiverWidthMm/2,
  separateGrossReceivingFieldFits:southShelf.southernGapMm>=t&&southShelf.northernGapMm>=t&&cloakStatic.every(c=>c.overlapMm2===0&&c.gapMm>=t),actualOffAxisPortAndConnectionToTerminal:null,actualWetDryBoundary:null,requiresReauthoredIndependentStationaryOffAxisFeed:true}
 const levelSensitivity={sourceAuthoredGradeComparatorMm:bound.authoredGradeComparatorMm,ifHostAtThatGradeLocalPortAxisMm:q.sectionZ-bound.authoredGradeComparatorMm,ifHostAtThatGradeLocalBandZ:[q.sectionZ-r-bound.authoredGradeComparatorMm,q.sectionZ+r-bound.authoredGradeComparatorMm],houseAxisZ:q.sectionZ,actualHostFloorZ:null,actualHostCeilingZ:null,actualRaisedEndStationAndSupportedTransition:null,scope:'Source grade comparator only; host floor and site unknown. High local port is not a low accessible end station.'}
 const coatAccess={temporaryReceiverOverlapsMm2:a.cloak.normalHangingAccess.stripsMm.map(b=>ov(newReceiver,b)),normalCoatUseDuringActiveClosureAndReceiverOperationRequired:false,sourceStagingScope:a.cloak.normalHangingAccess.scope,actualPermanentFeederAndNormalHangingAccessQualified:false,actualDryStagedWithdrawalAndRest:null}
 const maxTerminalSideWithoutCabinetChange=(dims(terminal)[1]-s.receiverWidthMm)/2
 const idealStraightCarrierPrismClear=trimX-(x+r)>=t&&studyStatic.every(c=>c.overlapMm2===0&&c.gapMm>=t)
 const rs=Object.fromEntries(studyStatic.map(c=>[c.id,c]))
 return {schema:'had-g112-dry-feeder/1',source:account,choice:{axisX:x,turnY:y,sectionZ:q.sectionZ,grossHalfMm:r,host:q.host},
 retained:{G43WallSpanMm:f.wall.spanMm,terminal,studyWorker:oldWorker,cloakWorker:oldCloakWorker,studyReceiver:oldReceiver,cloakReceiver:oldCloakReceiver,lamp,storage:hanging,escape:g.escape,sourceBoardWay:s.local.board.retainedWays,eastIncoming},
 route:{externalRun,studyRun,branch,newReceiver,northRun,inboundWall,facadePier,levelSensitivity,installedStraightStudyBandOnly:idealStraightCarrierPrismClear,studyStatic,branchStatic,sideTrimGapMm:trimX-(x+r),lampGapMm:rs['retained-lamp'].gapMm,oldStudyWorkerGapMm:rs['local-study-worker'].gapMm,sourceAlignedWestConflicts,cloakedDirectSouthRejected:{westernCorridor,easternCorridor},alternativeSouthOffAxis:{southShelf,offAxis,cloakStatic,coatAccess,maximumUnchangedCabinetSideMm:maxTerminalSideWithoutCabinetChange,requiredSeparateGrossSideMm:grossSlot,unchangedCabinetSideDeficitMm:Math.max(0,grossSlot-maxTerminalSideWithoutCabinetChange)}},
 operations:{podReceiver,podChecks,podAisleOverlapMm2:ov(podReceiver,aisle),studyReceiverNorth,studyReceiverConflicts:studyExtras.map(o=>row(studyReceiverNorth,o)).filter(o=>o.overlapMm2>0),cornerWorker:{westCentreRegion,expandedLamp:l,expandedRetainedWorker:ow,westSideExcludedByUnion:unionBlocksWestSide,scope:'Planar necessary west-side screen only; not exhaustive of new layouts, no physical reach claim.'},northStockWithdrawal:withdrawal(span,restNorth),southStockWithdrawal:withdrawal(span,restSouth),offAxisShortStockCloakWithdrawal:withdrawal(shortSpan,s.receiverLengthMm),rawMouthRequiredMm:rawMouth,capMouthStrictlyOverMm:capMouth,actualClearMouthMm:null,stationMinimumBodyAndOneCoilMm:[w+stock.coilFootprintMm+3*t,Math.max(w,stock.coilFootprintMm)+2*t],fullFittedRenewalQualified:false,actualRetainedCarrierAndIndependentPositiveCapture:null},
 requiredSequence:['Retain both local G43 ends, independent closures, lamp and hanging.','Author actual independently supplied west host and secured all-source dead state.','Separate pod feeder station from dry aisle and board/PV cargo/maintenance.','Provide actual dry supported visible carrier, weather/structural/fire/acoustic port admission and independent Study-side corner/receiving station; no loaded bend, no concealed door head.','Reauthor distinct off-axis stationary terminal connection; preserve occupied local bore; verify fitted body/passage, end-only release, supported capture, old rest, new presenter and reverse reinstatement.','Verify actual dead state, permanent restraint, closure, protective circuit, and tested reenergisation only after qualification.'],
 actual:q.actual,completeFeederQualified:false,ownerAcceptance:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false,
 conclusion:'Low installed strip and separated off-axis band are only necessary geometry. SW host north receiver occupies dry aisle, retained corner and receiving operations conflict, and both full-length rigid/raw withdrawals fail. No admitted route, fitting, west supply or independent dry station.'}
}
