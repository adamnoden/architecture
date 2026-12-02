import assert from'node:assert/strict'
import test from'node:test'
import{readCurrentDesignResolution}from'./current-design/resolve.js'
import{readInletSourceEnvelopeCase,runInletSourceEnvelopeCase}from'./current-design/inlet-source-envelope.js'
import{derivePlantFittedFrame,inletSplitPlantBranch}from'./current-design/inlet-split-plant-branch.js'
import{derivePlantReleaseProfiles}from'../../project/had/studies/plant-release-profiles.mjs'
const resolved=readCurrentDesignResolution(),request=readInletSourceEnvelopeCase(resolved),baseline=runInletSourceEnvelopeCase(resolved,request.sourceEnvelope),
 development=baseline.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment,result=development.comparison!
const minimum=(rows:readonly{reserveMm:number}[])=>Math.min(...rows.map(v=>v.reserveMm))
test('actual current stage joins source, valve, domestic tree and stored-water port without adopting rejected interfaces',()=>{
 assert.equal(development.state,'unadopted-current-source-branch-development');assert.equal(development.selected,false)
 assert.equal(result.connections.length,9);assert.equal(result.noUtilityColdHeaderOrPlantTransferThroughUtility,true)
 assert.equal(result.entryKind,'south-service-infill-within-existing-raw-arch');assert.deepEqual(result.sourceEntryInfillYMm,[3900,4050]);assert.equal(result.newMasonryHoleCredited,false)
 assert.ok(Math.abs(result.geometry.ingressBorePipePositionReserveMm-12.45)<1e-9);assert.equal(result.geometry.ingressInfillSideReserveMm,2.5)
 assert.ok(Math.abs(result.geometry.dropStoreReserveMm-44.09588170622105)<1e-8)
 assert.ok(minimum(result.geometry.roomBoundaryChecks)>-1e-7);assert.ok(minimum(result.geometry.crossPathChecks)>56.19)
 assert.ok(minimum(result.geometry.goodsChecks)>76.48);assert.ok(minimum(result.geometry.arms)>76.26)
 assert.equal(result.geometry.necessaryConnectedBranchGeometryComparison,true)
 assert.deepEqual(result.geometry.geometryDiagnostics,[])
 assert.equal(result.state,'explicit-connected-branch-development-with-unqualified-interfaces')
 assert.ok(minimum(result.geometry.removableObstacleChecks)>247)
 const drop=result.paths.find(p=>p.id==='plant/store-removable-drop')!,cylinder=result.resolvedInput.cylindricalStore
 const verticalCentre=drop.points.at(-1)!,analyticRadialGap=Math.hypot(verticalCentre[0]-cylinder.centreXYMm[0],verticalCentre[1]-cylinder.centreXYMm[1])-cylinder.radiusMm-result.resolvedInput.envelope.backboneRadiusMm-2*result.resolvedInput.envelope.settingsEachMm-drop.formedGeometry!.hausdorffError
 assert.ok(Math.abs(result.geometry.dropStoreReserveMm-analyticRadialGap)<1e-8,'vertical cylinder/drop distance independently closes with the plan-radius oracle')
 assert.equal(result.fullBranchArrangementComplete,false);assert.equal(result.nativeStructuralActionsAdopted,false);assert.equal(result.selected,false)
})
test('a conventional local drop revision clears actual cylinder and room boundaries; old positions remain adverse',()=>{
 const old=structuredClone(result.resolvedInput),q=old.choice
 const shift=(p:readonly number[],dx:number,dy=0)=>[p[0]+dx,p[1]+dy,p[2]] as const
 q.storeFixedPathMm=q.storeFixedPathMm.map((p,k)=>shift(p,k? -40:0,k===2? -25:0))
 q.storeRemovableDropMm=q.storeRemovableDropMm.map((p,k)=>shift(p,-40,k===0? -25:0))
 q.storeTerminalMm=q.storeTerminalMm.map((p,k)=>shift(p,k<2? -40:0))
 const rejected=inletSplitPlantBranch(old)
 assert.equal(rejected.geometry.necessaryConnectedBranchGeometryComparison,false)
 assert.ok(Math.abs(rejected.geometry.dropStoreReserveMm-13.378506179998157)<1e-8)
 assert.ok(minimum(rejected.geometry.roomBoundaryChecks)<-4.15)
 for(const suffix of['finished-room-boundary','full-backbone-drop-cylinder-clearance'])assert.ok(rejected.diagnostics.includes('SPLIT_PLANT_BRANCH/'+suffix))
 for(const id of['plant/upstream','plant/outlet-stem','plant/tree-fixed'])assert.deepEqual(result.paths.find(p=>p.id===id),rejected.paths.find(p=>p.id===id))
 assert.deepEqual(result.referenceValve,rejected.referenceValve)
 assert.deepEqual(result.choice.storePortTrialMm,rejected.choice.storePortTrialMm)
 assert.deepEqual(result.choice.coldTreeInterfaceMm,rejected.choice.coldTreeInterfaceMm)
 assert.deepEqual(result.incidentStations.stations.find(s=>s.role==='store-factory-port'),rejected.incidentStations.stations.find(s=>s.role==='store-factory-port'))
 assert.ok(result.referenceStraightStockKg<rejected.referenceStraightStockKg)
 assert.ok(result.pressureNetworkEquilibriumResidualN_Nm.every(v=>Math.abs(v)<2e-9))
})
test('the actual installed removable tube retains other room objects despite the dedicated cylinder interface',()=>{
 const blocked=structuredClone(result.resolvedInput)
 blocked.obstacles=[...blocked.obstacles,{id:'adverse-retained-object-on-drop',boxMm:[10200,3940,900,20,20,100] as const}]
 const r=inletSplitPlantBranch(blocked)
 assert.ok(r.diagnostics.includes('SPLIT_PLANT_BRANCH/removable-obstacle/adverse-retained-object-on-drop'))
 assert.equal(r.geometry.necessaryConnectedBranchGeometryComparison,false)
 assert.deepEqual(r.paths,result.paths)
 assert.equal(r.referenceStraightStockKg,result.referenceStraightStockKg)
 assert.ok(r.geometry.removableObstacleChecks.filter(v=>v.obstacle==='adverse-retained-object-on-drop').some(v=>v.reserveMm < -60))
 assert.ok(!r.geometry.removableObstacleChecks.some(v=>v.obstacle==='actual-vessel-home-conservative-box'))
 assert.equal(r.fullBranchArrangementComplete,false)
})
test('pressure network exports every source/corner/valve/tee/outlet cut with conserved six-wrench balance and explicit known gravity',()=>{
 assert.ok(result.pressureNetworkEquilibriumResidualN_Nm.every(v=>Math.abs(v)<2e-9))
 assert.ok(result.pressureNodalWrenches.find(n=>n.id.endsWith('/common-outlet-tee'))!.wrenchN_Nm[0]>490)
 assert.ok(result.pressureNodalWrenches.some(n=>n.id.endsWith('/source-entry')));assert.ok(result.pressureNodalWrenches.some(n=>n.id.endsWith('/factory-port')));assert.ok(result.pressureNodalWrenches.some(n=>n.id.endsWith('/tree-interface')))
 assert.ok(Math.abs(result.referenceGravityResultantWrenchN_Nm[2]+(result.referenceStraightStockKg+result.knownValveKg)*9.81)<1e-10)
 assert.equal(result.actualValveGuideAndSupportReactionsN,null)
})
test('shared-stage source pressure and jacket edits recompute Plant actions while source duties and unrelated stock remain controlled',()=>{
 const changed=runInletSourceEnvelopeCase(resolved,{...request.sourceEnvelope,settings:{...request.sourceEnvelope.settings,pipeJacketDensityComparisonKgM3:4000,sourceMaximumTotalBar:10}}),r=changed.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison!
 assert.deepEqual(r.geometry,result.geometry);assert.equal(r.paths[0].stock[0].referenceCopperKg,result.paths[0].stock[0].referenceCopperKg);assert.equal(r.paths[0].stock[0].referenceJacketKg,result.paths[0].stock[0].referenceJacketKg/2)
 assert.equal(r.resolvedInput.operating.plantDutyLmin,45);assert.equal(changed.branches[0].requiredDeliveryEachLmin,baseline.branches[0].requiredDeliveryEachLmin)
 assert.ok(r.pressureNodalWrenches.find(n=>n.id.endsWith('/common-outlet-tee'))!.wrenchN_Nm[0]>result.pressureNodalWrenches.find(n=>n.id.endsWith('/common-outlet-tee'))!.wrenchN_Nm[0])
})
test('cross-path routing and full-height adverse goods edits reject; local tee exemption never masks another path',()=>{
 const goods=structuredClone(result.resolvedInput);goods.goods[1].maximumCompleteHeightMm=3500
 assert.ok(inletSplitPlantBranch(goods).diagnostics.includes('SPLIT_PLANT_BRANCH/goods/actual-buffer-full-profile'))
 const crossing=structuredClone(result.resolvedInput);crossing.choice.treeFixedPathMm=[[11360,3975,2260],[11360,3800,2260],[10350,3800,2260],[10350,4200,2260],[10350,4200,2945],[10350,5000,2945]]
 assert.ok(inletSplitPlantBranch(crossing).diagnostics.includes('SPLIT_PLANT_BRANCH/cross-path-fixed-territory'))
 const ceiling=structuredClone(result.resolvedInput);ceiling.ceilingMm=2900
 assert.ok(inletSplitPlantBranch(ceiling).diagnostics.includes('SPLIT_PLANT_BRANCH/finished-room-boundary'))
})
test('strict geometry choices, current connected references, source identity and full insulation reject unsupported substitution',()=>{
 for(const mutate of[(x:any)=>x.choice.maximumGaugeBar=1,(x:any)=>x.retainedTreeInterfaceMm[0]++,(x:any)=>x.choice.sourceEntryMm[0]++,(x:any)=>x.envelope.backboneRadiusMm=37,(x:any)=>x.envelope.settingsEachMm=5,(x:any)=>x.sourceBindingDigest='']){
  const x=structuredClone(result.resolvedInput);mutate(x);assert.throws(()=>inletSplitPlantBranch(x),/Unsupported/)
 }
 const before=JSON.stringify(result.resolvedInput);inletSplitPlantBranch(result.resolvedInput);assert.equal(JSON.stringify(result.resolvedInput),before)
 assert.deepEqual(inletSplitPlantBranch(JSON.parse(JSON.stringify(result.resolvedInput))),inletSplitPlantBranch(result.resolvedInput))
})
test('infill-port perturbation can remove only its own necessary failure; full ground translation preserves local fit and shifts all pressure origins',()=>{
 const undersized=structuredClone(result.resolvedInput);undersized.choice.sourceEntryOpeningDiameterMm=110
 undersized.fittedFrame=derivePlantFittedFrame({...undersized.fittedFrame.resolvedInput,choice:{...undersized.fittedFrame.choice,sourceOpeningDiameterMm:110}})
 const r=inletSplitPlantBranch(undersized);assert.ok(Math.abs(r.geometry.ingressBoreAfterTwoIndependentSettingsMm+5.05)<1e-9)
 assert.ok(r.diagnostics.includes('SPLIT_PLANT_BRANCH/service-infill-port-pipe-position-envelope'));assert.equal(r.fullBranchArrangementComplete,false)
 assert.ok(Math.abs(result.geometry.ingressBoreAfterTwoIndependentSettingsMm-2.45)<1e-9)
 assert.ok(Math.abs(result.geometry.ingressBoreAdditionalIndependentMachiningAdverseMm+7.55)<1e-9)
 assert.equal(result.geometry.ingressPositionBudget.actualFabricatedInstalledPositionAndSealQualified,false)
 assert.ok(Math.abs(result.geometry.ingressBorePerCoordinatePositionAdverseMm+5.834271247461899)<1e-8);assert.match(result.geometry.ingressPositionBudget.norm,/Euclidean radial/)
 const translatedFrame=derivePlantFittedFrame({...result.fittedFrame.resolvedInput,groundFflMm:530,openingShiftMm:530}),shifted=inletSplitPlantBranch({...result.resolvedInput,groundFflMm:530,fittedFrame:translatedFrame});assert.deepEqual(shifted.geometry,result.geometry);assert.equal(shifted.referenceStraightStockKg,result.referenceStraightStockKg)
 result.paths[0].stock[0].absoluteOriginMm.forEach((v,k)=>assert.equal(shifted.paths[0].stock[0].absoluteOriginMm[k],v+(k===2?530:0)))
})
test('existing goods profile producer is reusable with actual room/buffer edits; no checked receipt is read by the current stage',()=>{
 const input={plant:{primaryBuffer:{station:[10125,5000,650,650]}},insideWestMm:9397,insideSouthMm:3797,openingHeightMm:2300},a=derivePlantReleaseProfiles(input),b=derivePlantReleaseProfiles({...input,insideWestMm:9447,openingHeightMm:2250})
 assert.equal(a.cylinder.pathMm[0][0]+50,b.cylinder.pathMm[0][0]);assert.equal(a.buffer.maximumCompleteHeightMm-50,b.buffer.maximumCompleteHeightMm);assert.equal(a.maximumHeightsAreDesignLimits,true);assert.equal(a.actualLoadedProfilesMeasuredOrFactoryQualified,false)
})


test('derived fitted geometry is rederived from the complete saved choice and rejects mixed or invented results',()=>{
 for(const mutate of[(f:any)=>f.effectiveOpenWidthMm++,(f:any)=>f.hingeMm[1]++,(f:any)=>f.sourceBoreSideReserveMm++,(f:any)=>f.choice.sourceOpeningDiameterMm=110,(f:any)=>f.resolvedInput.settingEachMm=0]){
  const bad=structuredClone(result.resolvedInput);mutate(bad.fittedFrame);assert.throws(()=>inletSplitPlantBranch(bad),/Unsupported/)
 }
 for(const change of[{rawOpeningYMm:[3890,5330] as const},{wallInnerXMm:11571.5}]){const bad=structuredClone(result.resolvedInput);bad.fittedFrame=derivePlantFittedFrame({...bad.fittedFrame.resolvedInput,...change});assert.throws(()=>inletSplitPlantBranch(bad),/Unsupported fitted Plant frame ground join/)}
})
