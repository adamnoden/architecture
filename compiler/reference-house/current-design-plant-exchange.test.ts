import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {readEngineeringDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {readCurrentDesignResolution} from './current-design/resolve.js'
import {readInletSourceEnvelopeCase} from './current-design/inlet-source-envelope.js'
import {reviewPlantExchange,admitPlantDisconnectChoice,reviewPlantInterfaceTopology,type PlantDisconnectChoice} from './current-design/plant-exchange.js'
import {readBoundOccupiedServices} from './current-design/occupied-services.js'

test('ordinary saved compiler replays route and release changes while hardware and operation remain unqualified',async()=>{
 const base=await readEngineeringDocument(readGeorgianDesignSnapshot()),inlet=readInletSourceEnvelopeCase(readCurrentDesignResolution()).sourceEnvelope,
  doc={...base,stages:{roofPitch:base.stages.roofPitch,inletSourceEnvelope:{...inlet.settings,splitPlantRoom:inlet.splitPlantRoom!}}},
  nominal=structuredClone(doc),alternative=structuredClone(doc),failing=structuredClone(doc)
 const widerDeck=[...inlet.splitPlantRoom!.fittedFrame.externalWorkDeckPlanMm] as [number,number,number,number],shortDeck=[...widerDeck] as [number,number,number,number]
 widerDeck[2]+=200;shortDeck[2]=500
 alternative.stages.inletSourceEnvelope.splitPlantRoom.fittedFrame.externalWorkDeckPlanMm=widerDeck
 failing.stages.inletSourceEnvelope.splitPlantRoom.fittedFrame.externalWorkDeckPlanMm=shortDeck
 const results=[nominal,alternative,failing].map((document,k)=>{
  const bundle=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(document),encoding:'utf8',maxBuffer:64*1024*1024})),review=bundle.engineering.plantExchangeReview
  assert.equal(review.overallVerdict,'HOLD_ON_NAMED_EVIDENCE');assert.equal(review.installedAcceptance,false);assert.equal(review.completeOperationDemonstrated,false)
  assert.ok(bundle.coordinationDiagnostics.some((d:any)=>d.code==='PLANT_EXCHANGE_OPERATION_NOT_DEMONSTRATED'))
  assert.ok(bundle.manifest.find((r:any)=>r.stage==='plantExchangeReview').dependsOn.includes('inletSourceEnvelope'))
  assert.ok(review.loads.every((l:any)=>l.reverseGeometryIdentical))
  assert.ok(review.reviewSvg.includes(review.sourceDigest));assert.ok(review.reviewSvg.includes(String(review.geometry.deckPlanMm[2])))
  const output=process.env.PLANT_EXCHANGE_EVIDENCE_DIR
  if(output){mkdirSync(output,{recursive:true});const name=['existing','wider','failing'][k];writeFileSync(`${output}/${name}.document.json`,JSON.stringify(document,null,2)+'\n');if(k===0)writeFileSync(`${output}/existing.bundle.json`,JSON.stringify(bundle)+'\n');writeFileSync(`${output}/${name}.svg`,review.reviewSvg);writeFileSync(`${output}/${name}.review.json`,JSON.stringify({...review,reviewSvg:undefined},null,2)+'\n')}
  return bundle
 })
 const [a,b,c]=results.map(r=>r.engineering.plantExchangeReview)
 assert.ok(a.loads.every((l:any)=>!l.failures.length));assert.ok(b.loads.every((l:any)=>!l.failures.length));assert.ok(c.loads.every((l:any)=>l.failures.includes('first-rest/eastAfterSettingMm')))
 assert.equal(b.loads[0].staging.eastAfterSettingMm-a.loads[0].staging.eastAfterSettingMm,200)
 assert.deepEqual(a.loads[0].checks,b.loads[0].checks);assert.deepEqual(a.loads[0].checks,c.loads[0].checks)
 assert.deepEqual(results[0].plans,results[1].plans);assert.deepEqual(results[0].plans,results[2].plans)
 assert.deepEqual(results[0].engineering.roofPitch,results[2].engineering.roofPitch)
 assert.deepEqual(results[0].engineering.plantColdIsolationReview,results[2].engineering.plantColdIsolationReview)
 assert.notEqual(a.sourceDigest,b.sourceDigest);assert.notEqual(a.sourceDigest,c.sourceDigest)
 assert.notEqual(results[0].manifest.find((r:any)=>r.stage==='plantExchangeReview').resultDigest,results[2].manifest.find((r:any)=>r.stage==='plantExchangeReview').resultDigest)
 assert.ok(results[2].coordinationDiagnostics.some((d:any)=>d.code==='PLANT_EXCHANGE_GEOMETRY_REJECTED'))
 assert.ok(a.throat.remainingWidthBesideCylinderMm<600);assert.equal(a.throat.simultaneousLateralOperatorFits,false)
 assert.ok(a.cylinderContainment.remainingRadialGaugeMm<17)
 assert.equal(a.loads[0].staging.westAfterSettingMm,35);assert.equal(a.loads[0].staging.westIfGuardContinuousAfterSettingMm,-15)
 assert.equal(a.loads[0].staging.westEntryTransition,'UNASSESSED');assert.equal(a.loads[0].staging.requiresOpenWestEntryComparison,true)
 // Separate kernel challenge: these body sizes are not admitted factory products
 // or an editable saved geometry field. The ordinary document replays above
 // retain the authoritative body unchanged.
 const model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model as any,plant=model.architecturalServices.plant,station=plant.primaryBuffer.station,emitter=model.architecturalServices.emitters.find((e:any)=>e.id==='plant-N'),ep=emitter.completePlanWithValvesAndBrackets,
  installed={buffer:{centreMm:[station[0]+station[2]/2,station[1]+station[3]/2] as [number,number],completeDiameterMm:plant.primaryBuffer.completeDiameter,article:plant.primaryBuffer.article,bodyDiameterMm:plant.primaryBuffer.body[2],bodyHeightMm:plant.primaryBuffer.height,maxRetainedHeightMm:plant.primaryBuffer.maxRetainedHeight,dryMassKg:plant.primaryBuffer.dryFullKg[0]},emitter:{boxMm:[ep[0],ep[1],emitter.bottomLocal,ep[2],ep[3],emitter.topLocal-emitter.bottomLocal] as [number,number,number,number,number,number]}},
  branch=results[0].engineering.inletSourceEnvelope.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
 for(const radius of [380,390,400]){const changed=structuredClone(branch);changed.resolvedInput.cylindricalStore.radiusMm=radius;const review=reviewPlantExchange(changed,installed),load=review.loads.find(l=>l.id==='actual-cylinder-full-profile')!;assert.equal(load.failures.includes('body-exceeds-complete-carrier'),radius===400);assert.equal(review.completeOperationDemonstrated,false)}
 // Current source stations are topology, not actual socket faces. Missing
 // dimensions stay null even when the transport route has no geometry failure.
 assert.ok(a.disconnectReview.interfaces.every((r:any)=>r.state==='UNASSESSED'&&r.socketFaceLocalMm===null&&r.requiredWithdrawalMm===null))
 assert.ok(results[0].coordinationDiagnostics.some((r:any)=>r.code==='PLANT_DISCONNECT_UNASSESSED'))
 assert.equal(a.geometry.cylinderBody.heightMm,branch.resolvedInput.cylindricalStore.heightMm)
 assert.equal(a.geometry.installedBuffer.article,'UK Cylinders FCBVS0300')
 assert.equal(a.geometry.installedBuffer.bodyHeightMm,1975)
 const high=a.disconnectReview.topologyAudit.find((r:any)=>r.stationRole==='store-high-split'),low=a.disconnectReview.topologyAudit.find((r:any)=>r.stationRole==='store-low-split')
 assert.ok(Math.abs(high.includedAngleDeg-32.597453839)<=1e-6);assert.ok(Math.abs(high.changeInDirectionDeg-147.402546161)<=1e-6)
 assert.equal(high.directStraightUnionGeometry,'INCOMPATIBLE');assert.equal(low.includedAngleDeg,180);assert.equal(low.changeInDirectionDeg,0)
 assert.equal(low.directStraightUnionGeometry,'NECESSARY_COAXIAL_CONDITION_ONLY');assert.equal(low.actualInterfaceQualified,false)
 // Synthetic method replay only: changing a terminal direction invalidates the
 // straight-union condition; these are not replacement house pipe coordinates.
 const topologyTrial=(end:readonly number[])=>reviewPlantInterfaceTopology([{role:'synthetic-union',localPointMm:[0,0,0]}],[{id:'retained',points:[[-100,0,0],[0,0,0]]},{id:'released',points:[[0,0,0],end]}])[0]
 assert.equal(topologyTrial([100,0,0]).directStraightUnionGeometry,'NECESSARY_COAXIAL_CONDITION_ONLY')
 const diagonal=reviewPlantInterfaceTopology([{role:'synthetic-diagonal',localPointMm:[0,0,0]}],[{id:'a',points:[[-100,-100,0],[0,0,0]]},{id:'b',points:[[0,0,0],[100,100,0]]}])[0]
 assert.equal(diagonal.includedAngleDeg,180);assert.equal(diagonal.directStraightUnionGeometry,'NECESSARY_COAXIAL_CONDITION_ONLY')
 assert.equal(topologyTrial([0,100,0]).includedAngleDeg,90);assert.equal(topologyTrial([0,100,0]).directStraightUnionGeometry,'INCOMPATIBLE')
 // These explicitly synthetic dimensions exercise the reusable screen. They
 // describe no purchased fitting or admissible plant operation. The actual
 // missing withdrawal dimension cannot be substituted by 26 mm insertion.
 const choice:PlantDisconnectChoice={schema:'had-plant-disconnect-trial/1',qualification:'unqualified-design-trial',sourceGeometryDigest:a.disconnectReview.sourceGeometryDigest,
  interfaces:[{id:'unqualified-replay/local-end',stationRole:'common-outlet-tee',documentRef:'synthetic-regression-dimension-only',
   socketFaceOffsetMm:[-100,100,0],withdrawalAxis:[-1,0,0],requiredWithdrawalMm:40,insertionDepthMm:26,releaseTranslationMm:[-50,0,0],releasedEndRadiusMm:15,toolSphereRadiusMm:40}]}
 const releaseTrial=(change:Partial<PlantDisconnectChoice['interfaces'][number]>)=>({...doc,stages:{...doc.stages,plantExchange:{choice:{...choice,interfaces:[{...choice.interfaces[0],...change}]}}}})
 const compileTrial=(document:unknown,name:string)=>{
  const bundle=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(document),encoding:'utf8',maxBuffer:64*1024*1024})),review=bundle.engineering.plantExchangeReview,
   row=review.disconnectReview.interfaces.find((r:any)=>r.id===choice.interfaces[0].id)
  assert.equal(review.completeOperationDemonstrated,false);assert.equal(row.physicalInterfaceQualified,false)
  assert.equal(review.disconnectReview.actualDrainageAssessed,false);assert.equal(review.disconnectReview.humanHandlingAssessed,false)
  assert.deepEqual(bundle.engineering.plantColdIsolationReview,results[0].engineering.plantColdIsolationReview)
  assert.deepEqual(bundle.plans,results[0].plans);assert.deepEqual(review.loads,a.loads)
  const output=process.env.PLANT_EXCHANGE_EVIDENCE_DIR
  if(output){writeFileSync(`${output}/${name}.document.json`,JSON.stringify(document,null,2)+'\n');writeFileSync(`${output}/${name}.review.json`,JSON.stringify({...review,reviewSvg:undefined},null,2)+'\n');writeFileSync(`${output}/${name}.svg`,review.reviewSvg)}
  return {bundle,review,row}
 }
 const adequate=compileTrial(releaseTrial({}),'release-trial'),short=compileTrial(releaseTrial({releaseTranslationMm:[-20,0,0]}),'release-short'),insertionOnly=compileTrial(releaseTrial({requiredWithdrawalMm:null}),'insertion-only')
 assert.equal(adequate.row.state,'NECESSARY_LOCAL_SCREENS_ONLY');assert.equal(adequate.row.withdrawalTravelReserveMm,10)
 assert.ok(short.row.failures.includes('insufficient-withdrawal-travel'));assert.equal(short.row.withdrawalTravelReserveMm,-20)
 assert.ok(short.bundle.coordinationDiagnostics.some((r:any)=>r.code==='PLANT_DISCONNECT_GEOMETRY_REJECTED'&&r.message==='insufficient-withdrawal-travel'))
 assert.equal(insertionOnly.row.state,'UNASSESSED');assert.equal(insertionOnly.row.withdrawalTravelReserveMm,null);assert.equal(insertionOnly.row.insertionDepthUsedAsWithdrawal,false)
 assert.ok(insertionOnly.row.unknown.includes('independent-withdrawal-dimension'))
 assert.notEqual(adequate.review.sourceDigest,short.review.sourceDigest)
 assert.notEqual(adequate.bundle.manifest.find((r:any)=>r.stage==='plantExchangeReview').resultDigest,short.bundle.manifest.find((r:any)=>r.stage==='plantExchangeReview').resultDigest)
 // Fast counterexamples reuse the exact compiled branch. Tool body obstruction
 // and invalid references cannot be rescued by a sufficient axial stroke.
 const toolBlocked=reviewPlantExchange(branch,installed,{...choice,interfaces:[{...choice.interfaces[0],toolSphereRadiusMm:600}]}).disconnectReview.interfaces.find(r=>r.id===choice.interfaces[0].id)!
 assert.equal(toolBlocked.withdrawalTravelReserveMm,10);assert.ok(toolBlocked.failures.some(v=>v.startsWith('tool-sphere/')))
 const tee=branch.incidentStations.stations.find((r:any)=>r.role==='common-outlet-tee')!,bufferFace=[installed.buffer.centreMm[0]-tee.localPointMm[0],installed.buffer.centreMm[1]-tee.localPointMm[1],1000-tee.localPointMm[2]] as [number,number,number],bufferHit=reviewPlantExchange(branch,installed,{...choice,interfaces:[{...choice.interfaces[0],socketFaceOffsetMm:bufferFace}]}).disconnectReview.interfaces.find(r=>r.id===choice.interfaces[0].id)!
 assert.ok(bufferHit.failures.includes('released-end/actual-retained-buffer-complete-circle'));assert.ok(bufferHit.failures.includes('tool-sphere/actual-retained-buffer-complete-circle'))
 for(const [z,boundary] of [[-500,'room-floor'],[branch.resolvedInput.ceilingMm+500,'room-ceiling']] as const){
  const offset=[...choice.interfaces[0].socketFaceOffsetMm!] as [number,number,number];offset[2]=z-tee.localPointMm[2]
  const outside=reviewPlantExchange(branch,installed,{...choice,interfaces:[{...choice.interfaces[0],socketFaceOffsetMm:offset}]}).disconnectReview.interfaces.find(r=>r.id===choice.interfaces[0].id)!
  assert.ok(outside.failures.includes('released-end/'+boundary));assert.ok(outside.failures.includes('tool-sphere/'+boundary))
 }
 const changedBranch=results[1].engineering.inletSourceEnvelope.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
 assert.throws(()=>reviewPlantExchange(changedBranch,installed,choice),/Stale Plant/)
 assert.throws(()=>reviewPlantExchange(branch,installed,{...choice,sourceGeometryDigest:'0'.repeat(64)}),/Stale Plant/)
 assert.throws(()=>reviewPlantExchange(branch,installed,{...choice,interfaces:[{...choice.interfaces[0],stationRole:'invented-face'}]}),/Missing source/)
 assert.throws(()=>admitPlantDisconnectChoice({...choice,interfaces:[{...choice.interfaces[0],withdrawalAxis:[2,0,0]}]}),/Unsupported Plant/)
 assert.throws(()=>admitPlantDisconnectChoice({...choice,interfaces:[{...choice.interfaces[0],physicalInterfaceQualified:true}]}),/Unsupported Plant/)
 const absent={...doc,stages:{roofPitch:doc.stages.roofPitch,plantExchange:{choice}}}
 await assert.rejects(compileEngineeringDocument(absent),/requires the same saved/)
 assert.equal(results[0].manifest.find((r:any)=>r.stage==='occupiedServices').applicability.state,'withheld-for-stage-change')
 const omitted=await compileEngineeringDocument({...doc,stages:{roofPitch:doc.stages.roofPitch}})
 assert.equal(omitted.engineering.plantExchangeReview,undefined)
 const stale=structuredClone(doc) as any;stale.bindings.implementations['compiler/reference-house/current-design/plant-exchange.ts']='0'.repeat(40)
 await assert.rejects(compileEngineeringDocument(stale),/Stale engineering/)
 // Narrowing below the authored minimum explicitly rejects at ordinary document admission.
 const unsupported=structuredClone(doc);unsupported.stages.inletSourceEnvelope.splitPlantRoom.fittedFrame.clearWidthMm=900
 await assert.rejects(compileEngineeringDocument(unsupported),/Unsupported|requires|minimum/)
})
