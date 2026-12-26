import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sha256SemanticFingerprint as digest} from '../core/identity.js'
import {compileRoofNormalActions,defaultRoofNormalInput,readRoofNormalStudy,roofNormalField} from '../../project/str/studies/court-east-roof-normal-actions.js'
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
const zero=(a:readonly number[])=>a.forEach(v=>near(v,0))
const {reverse,source,input,result}=readRoofNormalStudy()
test('canonical native north surface clips, true 3D area and both unit normal signs conserve wrench',()=>{
 assert.equal(JSON.stringify(result,null,2)+'\n',readFileSync(new URL('../../project/str/studies/court-east-roof-normal-actions-replay.json',import.meta.url),'utf8'))
 assert.deepEqual(source.portalSpanXMm,[4459.375,7540.625])
 const [p,s]=result.comparisons
 for(const [i,f] of p.fields.entries()){
  const g=s.fields[i],dx=(input.clipXMm[1]-input.clipXMm[0])/1000
  assert.ok(f.verticesXYZMm.every(a=>a[0]>=input.clipXMm[0]&&a[0]<=input.clipXMm[1]))
  assert.ok(f.areaM2>f.planAreaM2)
  near(f.planAreaM2,dx*f.depthYMm/1000)
  near(Math.hypot(...f.normalOutward),1)
  near(Math.hypot(...f.forceKn),f.areaM2)
  near(f.normalOutward[2],Math.cos(source.roof.pitchDeg*Math.PI/180))
  near(f.forceKn[2],-f.planAreaM2)
  f.forceKn.forEach((n,j)=>near(n,-g.forceKn[j]))
  f.momentKnm.forEach((n,j)=>near(n,-g.momentKnm[j]))
  const [x,y,z]=f.centroidXYZMm.map((n,j)=>(n-f.transferredAtXYZMm[j])/1000),[Fx,Fy,Fz]=f.forceKn
  near(f.momentKnm[0],y*Fz-z*Fy);near(f.momentKnm[1],z*Fx-x*Fz);near(f.momentKnm[2],x*Fy-y*Fx)
  zero(f.wrenchIntegrationResidual);zero(g.wrenchIntegrationResidual)
  assert.equal(f.actualHeelDistributionAccepted,false)
 }
 assert.ok(p.fields[0].forceKn[1]*p.fields[1].forceKn[1]<0)
 assert.equal(result.actualRoofActionsAvailable,false)
})
test('paired normal field hypothesis feeds simultaneous lower grid and connector controls; rejection retained',()=>{
 for(const c of result.comparisons){
  zero(c.integrated.fullWrenchResidual);zero(c.integrated.internalPairResidual);zero(c.integrated.lower.wrenchResidual)
  for(const p of c.integrated.portal)zero(p.wrenchResidual)
  assert.equal(c.integrated.actualCombinedDemandAccepted,false);
  assert.equal(c.integrated.fullWrenchResidualIsAccountingOnly,true)
  assert.ok(c.integrated.beforeUnqualifiedPlaceholders.actualUnresolvedWrenchKnKnm.some(v=>Math.abs(v)>.01))
  assert.ok(c.integrated.portal.every(p=>p.unresolvedWrenchBeforePlaceholderKnKnm.some(v=>Math.abs(v)>.01)))
  assert.equal(c.integrated.fullSignedStructuralPathAccepted,false)
  assert.equal(c.actualPressureCoefficientAndHeelDemandAvailable,false)
  assert.equal(c.allFourNativeSeatContacts.length,2)
  for(const p of c.allFourNativeSeatContacts){
   assert.equal(p.contacts.length,2);assert.equal(p.bothFiniteWitnesses,false)
   assert.ok(p.contacts.every(r=>!r.contact.nonnegativeFiniteWitness))
   assert.ok(p.minimumMissingTransverseMomentKnm!==null&&p.minimumMissingTransverseMomentKnm>15)
   assert.equal(p.actualTransverseRestraintAccepted,false)
  }
 }
 assert.ok(result.comparisons.every(c=>c.integrated.portal.some(p=>!p.compressionOnlySeatProjection)))
 near(result.comparisons[0].allFourNativeSeatContacts[0].minimumMissingTransverseMomentKnm!,16.241504541559987)
 near(result.comparisons[1].allFourNativeSeatContacts[0].minimumMissingTransverseMomentKnm!,17.93489120033863)
 assert.ok(result.comparisons[1].integrated.lower.negativeHeadIds.includes('P31'))
 assert.equal(result.completeSignedPathAccepted,false)
})
test('equal/opposite roll transfer necessary interval, closest boundary rejected and interior same-action trial',()=>{
 const [pressure,suction]=result.comparisons
 near(pressure.rollTransfer.aggregateOverlap![0],16.241504541559987)
 near(pressure.rollTransfer.aggregateOverlap![1],22.35546360285083)
 near(suction.rollTransfer.aggregateOverlap![0],-20.688586449129485)
 near(suction.rollTransfer.aggregateOverlap![1],-17.93489120033863)
 for(const c of result.comparisons){
  const r=c.rollTransfer,a=r.aggregateOverlap!,b=r.allocationOverlap!
  assert.ok(b[0]>=a[0]&&b[1]<=a[1])
  assert.equal(r.trials.length,3)
  assert.equal(r.trials[0].allFourFiniteGeometry,false)
  assert.equal(r.trials[1].allFourFiniteGeometry,false)
  const interior=r.trials[2]
  assert.equal(interior.allFourFiniteGeometry,true)
  assert.ok(interior.transferredRollCoupleKnm>b[0]&&interior.transferredRollCoupleKnm<b[1])
  for(const t of r.trials){zero(t.accountingResidual);zero(t.transferPairResidual);assert.equal(t.physicalClosureAccepted,false)}
  const C=interior.transferredRollCoupleKnm,old=c.integrated
  assert.ok(interior.unqualifiedLocalPortalWrenches.every(p=>p.unresolved.some(v=>Math.abs(v)>.01)))
  assert.equal(interior.actualTransferCouplePathAccepted,false)
  assert.equal(r.realTransferCouplePathAccepted,false)
  assert.equal(interior.lowerStockContained,true)
  assert.equal(old.beforeUnqualifiedPlaceholders.allPhysicalExitsOrReactionsQualified,false)
  near(interior.control.actions[0].momentKnm[0],c.fields[0].momentKnm[0]+C)
  near(interior.control.actions[1].momentKnm[0],c.fields[1].momentKnm[0]-C)
 }
})
test('source pitch and authored clipped field width edits reissue only roof-dependent receipt; stale identity fails',()=>{
 const variant=structuredClone(source)
 variant.roof.pitchDeg+=4
 variant.roof.buildDepth*=Math.cos(source.roof.pitchDeg*Math.PI/180)/Math.cos(variant.roof.pitchDeg*Math.PI/180)
 assert.throws(()=>compileRoofNormalActions(variant,input,reverse),/Stale roof/)
 const pitched=compileRoofNormalActions(variant,defaultRoofNormalInput(variant,reverse),reverse)
 const narrower=structuredClone(input);narrower.clipXMm[0]+=100
 const width=compileRoofNormalActions(source,narrower,reverse)
 for(const edit of [pitched,width]){
  assert.notEqual(edit.receipts.roofDependent,result.receipts.roofDependent)
  assert.equal(edit.receipts.nativeGravity,result.receipts.nativeGravity)
  assert.equal(digest(edit.receipts.unrelated),digest(result.receipts.unrelated))
  assert.notDeepEqual(edit.comparisons[0].fields,result.comparisons[0].fields)
 }
 assert.ok(width.comparisons[0].fields.every((f,i)=>f.areaM2<result.comparisons[0].fields[i].areaM2))
 assert.throws(()=>compileRoofNormalActions(source,{...input,clipXMm:[source.portalSpanXMm[0]-1,input.clipXMm[1]]},reverse),/clipped span/)
 assert.throws(()=>roofNormalField(source.roof,'roof-outer-2-0',[0,0],1,source.portalStations['portal-garden']),/Invalid field/)
})
