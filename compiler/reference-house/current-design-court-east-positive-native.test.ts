import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileNativeAccess,readPositiveNativeStock,type AccessStock} from '../../project/str/studies/court-east-positive-native.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+name,import.meta.url),'utf8'))
const live=readPositiveNativeStock()
const nativeBasis=read('court-east-restraint-replay.json').source.basis
const stock=live.stock.units.find(v=>v.id==='over-loggia/P1')!,closure=live.stock.closures.find(v=>v.id==='closure-38')!
const x=(stock.rect[2]+closure.rect[0])/2
const access:AccessStock[]=[{id:'east-return-bare-20-control',box:[x-10,8500,live.stock.zMm[0],x+10,8520,live.stock.zMm[1]],settingMm:20}]
const before=compileNativeAccess(live,access)
test('live native /10 exact basis, all 41 planks and 88 closures, all four seats, owner level intact',()=>{
 assert.deepEqual(live,read('court-east-positive-native-source.json'))
 assert.deepEqual(live.basis,nativeBasis)
 assert.equal(live.stock.units.length,41);assert.equal(live.stock.closures.length,88)
 assert.equal(live.geometry.seats.length,4);assert.equal(live.geometry.firstFfl,3800);assert.equal(live.geometry.groundClear,3100)
 assert.equal(closure.rect[0]-stock.rect[2],63.75);assert.equal(before.checks[0].allStockClear,true)
 assert.equal(before.capacityAccepted,false);assert.equal(before.physicalAdmission,false)
})
test('actual native bearing-length setting edit regenerates plank stock, withdraws tested access, retains independent geometry',()=>{
 const changed=readPositiveNativeStock({nominalMasonryBearingMm:105})
 assert.notEqual(changed.basis.caseDigest,live.basis.caseDigest)
 const afterStock=changed.stock.units.find(v=>v.id===stock.id)!
 assert.equal(afterStock.rect[2]-stock.rect[2],5)
 assert.equal(afterStock.bearings.find(b=>b.supportId==='loggia-east-weather')!.afterPositionLossMm,80)
 const after=compileNativeAccess(changed,access,before.receipts)
 assert.equal(after.checks[0].plankStockClear,false)
 assert.ok(after.checks[0].planks.some(p=>p.id===stock.id&&p.signedPlanMarginMm===-3.125))
 assert.deepEqual(after.previousEvidence,[{stage:'floorAccess',state:'withdrawn'},{stage:'portalSeat',state:'retained'},{stage:'archAndRoof',state:'retained'},{stage:'ownerLevels',state:'retained'}])
 assert.throws(()=>compileNativeAccess({...changed,identity:live.identity},access,before.receipts),/Stale/)
 assert.equal(after.physicalAdmission,false);assert.equal(after.capacityAccepted,false)
})
