import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {readEngineeringDocument,compileEngineeringDocument} from './current-design/engineering-document.js'
import {readCurrentDesignResolution} from './current-design/resolve.js'
import {readInletSourceEnvelopeCase} from './current-design/inlet-source-envelope.js'
import {reviewPlantExchange} from './current-design/plant-exchange.js'
import {readBoundOccupiedServices} from './current-design/occupied-services.js'

test('ordinary saved compiler replays existing, wider deck and rejected short deck; physical holds never turn green',async()=>{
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
  if(output){mkdirSync(output,{recursive:true});const name=['existing','wider','failing'][k];writeFileSync(`${output}/${name}.document.json`,JSON.stringify(document,null,2)+'\n');writeFileSync(`${output}/${name}.svg`,review.reviewSvg);writeFileSync(`${output}/${name}.review.json`,JSON.stringify({...review,reviewSvg:undefined},null,2)+'\n')}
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
 // Separate kernel challenge: these body sizes are not admitted factory products
 // or an editable saved geometry field. The ordinary document replays above
 // retain the authoritative body unchanged.
 const model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model as any,plant=model.architecturalServices.plant,station=plant.primaryBuffer.station,emitter=model.architecturalServices.emitters.find((e:any)=>e.id==='plant-N'),ep=emitter.completePlanWithValvesAndBrackets,
  installed={buffer:{centreMm:[station[0]+station[2]/2,station[1]+station[3]/2] as [number,number],completeDiameterMm:plant.primaryBuffer.completeDiameter},emitter:{boxMm:[ep[0],ep[1],emitter.bottomLocal,ep[2],ep[3],emitter.topLocal-emitter.bottomLocal] as [number,number,number,number,number,number]}},
  branch=results[0].engineering.inletSourceEnvelope.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
 for(const radius of [380,390,400]){const changed=structuredClone(branch);changed.resolvedInput.cylindricalStore.radiusMm=radius;const review=reviewPlantExchange(changed,installed),load=review.loads.find(l=>l.id==='actual-cylinder-full-profile')!;assert.equal(load.failures.includes('body-exceeds-complete-carrier'),radius===400);assert.equal(review.completeOperationDemonstrated,false)}
 assert.equal(results[0].manifest.find((r:any)=>r.stage==='occupiedServices').applicability.state,'withheld-for-stage-change')
 const omitted=await compileEngineeringDocument({...doc,stages:{roofPitch:doc.stages.roofPitch}})
 assert.equal(omitted.engineering.plantExchangeReview,undefined)
 const stale=structuredClone(doc) as any;stale.bindings.implementations['compiler/reference-house/current-design/plant-exchange.ts']='0'.repeat(40)
 await assert.rejects(compileEngineeringDocument(stale),/Stale engineering/)
 const unsupported=structuredClone(doc);unsupported.stages.inletSourceEnvelope.splitPlantRoom.fittedFrame.clearWidthMm=900
 await assert.rejects(compileEngineeringDocument(unsupported),/Unsupported|requires|minimum/)
})
