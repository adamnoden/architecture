import test from 'node:test'
import assert from 'node:assert/strict'
import {compileRenewalReciprocity,validateRenewalReciprocity,renewalReciprocalPorts} from './court-east-two-head-renewal-reciprocity.mjs'
import {renewalCapTrials} from './court-east-two-head-renewal-coupling.mjs'
const trial=renewalCapTrials.find(v=>v.id==='k100-r100000')
const ids=['unit-normal-pressure','unit-normal-suction']
const zeros=()=>Object.fromEntries(ids.map(id=>[id,Array(17).fill(0)]))
function diagonal(){
 const d=[...trial.translationKnPerMm.map(k=>1/k),...trial.rotationKnmPerRad.map(r=>1000/r)]
 return [...d,...d,2,2,2,2,1].map((x,i)=>Array.from({length:17},(_,j)=>i===j?x:0))
}
const set=(C,i,j,v)=>{C[i][j]=C[j][i]=v;return C}
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,`${a} != ${b}`)

test('explicit reciprocal cross-grid coupling feeds back same-stage imposed east actions to finite west springs',()=>{
 const C=diagonal()
 set(C,1,12,0.001);set(C,7,12,0.001);set(C,1,16,0.001);set(C,12,16,0.005)
 const offsets=zeros()
 // Explicit trial offsets, not surveyed or measured. Opposite signed fields.
 offsets[ids[0]][16]=0.01;offsets[ids[1]][16]=-0.01
 const a=compileRenewalReciprocity({trial,compliance:C,offsetByState:offsets,otherClosingMm:0.01})
 assert(a.validation.normalizedCholeskyMinimumPivot>0)
 assert.deepEqual(a.rows.map(r=>r.id),ids)
 assert.equal(renewalReciprocalPorts[15],'R2-openZ')
 assert.equal(renewalReciprocalPorts[16],'rail-seat-relative-closing')
 for(const r of a.rows){
  const F=r.forceKnNormalized
  near(F[12],-3.929576143212588)
  near(F[13],-5.9577444751932775)
  near(F[14],-0.7149293370231933)
  near(F[15],2.132597378579672)
  assert.equal(F[16],0)
  near(r.eastInducedWestOffsetMm[1],0.001*F[12])
  near(r.imposedWestCapMotionMm[7],0.001*F[12])
  assert(r.capMotionResidualMm.every(v=>Math.abs(v)<1e-7))
  near(r.reciprocalGeneralizedMotionMm[12],C[12][1]*F[1]+C[12][7]*F[7]+2*F[12])
  near(r.closing.signedClosingMm,0.001*F[1]+0.005*F[12]+offsets[r.id][16])
  near(r.closing.absoluteClosingBudgetMm,0.001*Math.abs(F[1])+0.005*Math.abs(F[12])+Math.abs(offsets[r.id][16])+0.01)
  assert(r.closing.strictConditionalPass)
  assert(r.jointWrenchResidual.forceKn.every(v=>Math.abs(v)<1e-7))
  assert(r.jointWrenchResidual.momentKnm.every(v=>Math.abs(v)<1e-7))
  assert.equal(r.actualR2Support,null)
  assert.equal(r.actualReleaseAuthority,false)
 }
 assert(a.conditionalEnvelopePass)
 assert.notDeepEqual(a.rows[0].capShaftForcesKnNormalized,a.rows[1].capShaftForcesKnNormalized)
 // Same source positive/negative wind roots, not reversed east gravity.
 assert.deepEqual(a.rows[0].eastForceKnNormalized,a.rows[1].eastForceKnNormalized)
 assert.equal(a.actualRailIndependentlySupported,false)
 assert.equal(a.actualCompliance,null)
 assert.equal(a.actualFittedRenewalAccepted,false)
 assert.equal(a.actualReleaseAuthority,false)
 assert.equal(a.carrierLockEngaged,true)
})

test('still-SPD reciprocal cross action fails finite movement and conservative same-state gap',()=>{
 const C=diagonal()
 set(C,1,12,0.045);set(C,7,12,0.045);set(C,12,16,0.16)
 const a=compileRenewalReciprocity({trial,compliance:C,offsetByState:zeros(),otherClosingMm:0})
 assert(a.validation.normalizedCholeskyMinimumPivot>0)
 assert(a.rows.every(r=>r.closing.remainingGapMm<0))
 // Signed cross-port closure is negative; its proposed cancellation is
 // never taken as a positive measured gap reserve.
 assert(a.rows.every(r=>r.closing.signedClosingMm<0))
 assert(a.rows.some(r=>r.westMastReserveMm<0))
 assert(a.rows.every(r=>r.capMotionResidualMm.every(v=>Math.abs(v)<1e-7)))
 assert.equal(a.conditionalEnvelopePass,false)
 assert.equal(a.actualReleaseAuthority,false)
})

test('nonreciprocal, indefinite, singular, off-diagonal-west and false-unit trial rejected',()=>{
 const C=diagonal()
 C[1][12]=0.001
 assert.throws(()=>validateRenewalReciprocity(trial,C),/Nonreciprocal/)
 assert.throws(()=>validateRenewalReciprocity(trial,set(diagonal(),12,16,2)),/indefinite/)
 assert.throws(()=>validateRenewalReciprocity(trial,set(diagonal(),1,12,Math.sqrt(0.02))),/singular/)
 assert.throws(()=>validateRenewalReciprocity(trial,set(diagonal(),1,7,0.001)),/West-west/)
 const wrong=diagonal();wrong[3][3]=1/trial.rotationKnmPerRad[0]
 assert.throws(()=>validateRenewalReciprocity(trial,wrong),/West-west/)
 assert.throws(()=>validateRenewalReciprocity(trial,null),/17×17/)
})
