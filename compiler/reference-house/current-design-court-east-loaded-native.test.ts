import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileLoadedNativeBudget,readLoadedNativeBudget} from '../../project/str/studies/court-east-loaded-native.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+name,import.meta.url),'utf8'))
const near=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`)
const baseline=readLoadedNativeBudget(),prior=compileLoadedNativeBudget(baseline)
test('actual native /10 cuts recover exact G121 gravity ledger and all four finite portal beam-end deliveries, without qualifying pad resistance',()=>{
 assert.deepEqual(prior,read('court-east-loaded-native-replay.json'))
 const saved=read('steel-precast-upper-envelope-core.json')
 assert.equal(prior.exactG121CaseMatches,true)
 assert.equal(baseline.nativeLedgerDigest,saved.fullLedgerSemanticSha256)
 assert.equal(baseline.geometry.stock.units.length,41)
 assert.equal(baseline.geometry.stock.closures.length,88)
 assert.equal(baseline.geometry.owner.firstFfl,3800)
 assert.equal(baseline.geometry.owner.groundClear,3100)
 assert.equal(baseline.ledger.coupleObligations,1336)
 near(baseline.ledger.source.permanentKn,baseline.ledger.delivered.permanentKn)
 near(baseline.ledger.source.variableKn,baseline.ledger.delivered.variableKn)
 assert.ok(baseline.ledger.maximumAbsoluteResidual<1e-9)
 for(const s of baseline.seats){
   const b=saved.beamTransfers.find((b:{id:string})=>b.id===s.member)!
   near(s.GKn,b.permanent.reactionsKn[s.end])
   near(s.QKn,b.variable.reactionsKn[s.end])
   near(s.ULSKn,b.ultimate.reactionsKn[s.end])
   assert.equal(s.completePadDemand,false)
   assert.equal(s.belowPadLoadPathAccepted,false)
 }
 const p=saved.floorProducts.find((p:{id:string})=>p.id==='east-gallery-north/P1')
 assert.deepEqual(prior.p1.G,p.permanent);assert.deepEqual(prior.p1.Q,p.variable)
 assert.deepEqual(prior.p1.ULS,p.ultimate)
 assert.equal(prior.priorComparison.oldActionReceiptsApplicableToRealLoads,false)
 assert.equal(prior.actualRailLoadsAvailable,false)
 assert.equal(prior.actualRoofPressureAvailable,false)
 assert.equal(prior.actualReceiverResistanceAvailable,false)
 assert.equal(prior.structuralAcceptance,false)
})
test('actual native imposed-load edit 2→2.5 recomputes P1 and whole-floor budget, withdraws affected receipts, preserves unaffected evidence',async()=>{
 const changed=readLoadedNativeBudget({imposedLoadKnM2:2.5}),after=compileLoadedNativeBudget(changed,prior.receipts)
 assert.notEqual(changed.basis.caseDigest,baseline.basis.caseDigest)
 assert.equal(after.exactG121CaseMatches,false)
 near(after.p1.Q.totalKn,prior.p1.Q.totalKn*1.25)
 near(after.p1.G.totalKn,prior.p1.G.totalKn)
 near(after.p1.ULS.totalKn,1.35*after.p1.G.totalKn+1.5*after.p1.Q.totalKn)
 assert.deepEqual(after.previousEvidence,[
    {stage:'geometry',state:'retained'},
    {stage:'seatPermanent',state:'retained'},
    {stage:'seatVariable',state:'retained'},
    {stage:'floorP1Permanent',state:'retained'},
    {stage:'floorP1Variable',state:'withdrawn'},
    {stage:'factoredActions',state:'withdrawn'},
    {stage:'nativeAccounting',state:'withdrawn'},
    {stage:'railPinGeometry',state:'retained'},
 ])
 assert.equal(after.priorComparison.priorNormalizedControlsMatchNativeBasis,false)
 assert.equal(after.priorComparison.oldActionReceiptsApplicableToRealLoads,false)
 assert.equal(after.structuralAcceptance,false)
 // Real mutated /10 receipt goes into the collector's owning replay, not a
 // mock case-digest or a trusted status bit. Its signed G121 control must
 // disappear and independent geometry survive.
 type NativePart=Pick<typeof after,'schema'|'sourceIdentity'|'nativeCaseDigest'|'exactG121CaseMatches'|'seats'|'p1'>
 type CollectorSource={nativeReceipt:NativePart}
 type CollectorResult={signedControlsHeld:boolean;heldReason:string|null;cases:unknown[];nativeTerminal:unknown;receipts:Record<string,string|null>;previousEvidence:{stage:string;state:string}[];physicalAcceptance:boolean}
 const moduleUrl=new URL('../../project/str/studies/court-east-collector-loaded.mjs',import.meta.url).href
 const api=await import(moduleUrl) as {readCollectorLoadedSource:()=>CollectorSource;compileCollectorLoaded:(s:CollectorSource,choice?:undefined,previous?:CollectorResult['receipts'])=>CollectorResult}
 const liveCollector=api.readCollectorLoadedSource(),oldCollector=api.compileCollectorLoaded(liveCollector)
 assert.equal(oldCollector.signedControlsHeld,false)
 const nativeReceipt:NativePart={schema:after.schema,sourceIdentity:after.sourceIdentity,nativeCaseDigest:after.nativeCaseDigest,exactG121CaseMatches:after.exactG121CaseMatches,seats:after.seats,p1:after.p1}
 const held=api.compileCollectorLoaded({...liveCollector,nativeReceipt},undefined,oldCollector.receipts)
 assert.equal(held.signedControlsHeld,true);assert.match(held.heldReason!,/Changed current native budget/)
 assert.deepEqual(held.cases,[]);assert.equal(held.nativeTerminal,null)
 const states=Object.fromEntries(held.previousEvidence.map(v=>[v.stage,v.state]))
 for(const id of ['signedElastic','nativeTerminal','inheritedGravity'])assert.equal(states[id],'withdrawn')
 for(const id of ['nativeStock','mastSeat','materialReentry','header','lowerGeometry','brace','inheritedUnrelated'])assert.equal(states[id],'retained')
 assert.equal(held.physicalAcceptance,false)
 assert.throws(()=>compileLoadedNativeBudget({...changed,identity:baseline.identity},prior.receipts),/Stale native budget identity/)
})
test('non-finite/unsupported load edits fail closed and identity prevents hand-edited seat force',()=>{
 assert.throws(()=>readLoadedNativeBudget({imposedLoadKnM2:NaN}),/Unsupported positive native load edit/)
 assert.throws(()=>readLoadedNativeBudget({finishLoadKnM2:0}),/Unsupported positive native load edit/)
 const tampered={...baseline,seats:baseline.seats.map((s,i)=>i? s:{...s,ULSKn:s.ULSKn-1})}
 assert.throws(()=>compileLoadedNativeBudget(tampered,prior.receipts),/Stale native budget identity/)
})
