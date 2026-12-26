/** Native /10 -> conditional renewal assembly integration. The native
 * compiler is deliberately rerun for the actual imposed-load edit, not a
 * postprocessed receipt or a synthetic old global reaction. */
import test from 'node:test'
import assert from 'node:assert/strict'
import {compileTwoHeadFloor,defaultFloorChoice,readTwoHeadFloorNative} from '../../project/str/studies/court-east-two-head-floor.js'
import {compileRenewalAssembly} from '../../project/str/studies/court-east-two-head-renewal-assembly.mjs'
import {renewalCapTrials} from '../../project/str/studies/court-east-two-head-renewal-coupling.mjs'

// One finite rotational/translation trial only. Native case generation is
// the heavy part; changed native and authored geometry tests run serially.
const trialList=[renewalCapTrials.find(t=>t.id==='k100-r100000')!]

test('actual native /10 floor edits reenter and withdraw the same-state renewal assembly',async t=>{
 const current=readTwoHeadFloorNative(),floor=compileTwoHeadFloor(current)
 const base=compileRenewalAssembly({floorEvidence:floor,trialList})
 await t.test('exact current native geometry and loads bind the local ledger and witness input, not release',()=>{
  assert.equal(floor.currentNativeBaseline,true)
  assert.equal(floor.geometry.fitAtFloorOnly,true)
  assert.equal(base.floorEvidenceCurrent,true)
  assert.equal(base.receipts.floorGeometry,floor.receipts.geometry)
  assert.ok(base.receipts.floorLoads)
  assert.ok(base.receipts.jointActionLedger)
  assert.ok(base.receipts.protectedWitnessInput)
  assert.ok(base.receipts.pinElastic)
  assert.ok(base.receipts.unrelated)
  assert.equal(base.actualReleaseAuthority,false)
  assert.equal(floor.receipts.oldWholeHouse,null)
 })

 await t.test('actual imposed-load edit recomputes native case and ledger, preserving floor geometry but invalidating joint actions and witness',()=>{
  const changedSource=readTwoHeadFloorNative({imposedLoadKnM2:2.5})
  const changedFloor=compileTwoHeadFloor(changedSource,defaultFloorChoice,floor.receipts)
  assert.equal(changedFloor.currentNativeBaseline,false)
  assert.notEqual(changedFloor.nativeCaseDigest,floor.nativeCaseDigest)
  assert.notEqual(changedFloor.nativeLedgerDigest,floor.nativeLedgerDigest)
  assert.equal(changedFloor.receipts.geometry,floor.receipts.geometry)
  assert.notEqual(changedFloor.receipts.newFloorActions,floor.receipts.newFloorActions)
  assert.notEqual(changedFloor.receipts.introducedStripDuty,floor.receipts.introducedStripDuty)
  assert(changedFloor.duties.panels.every((p,i)=>p.Q.totalKn>floor.duties.panels[i].Q.totalKn))
  assert(changedFloor.invalidated.includes('newFloorActions')&&changedFloor.invalidated.includes('introducedStripDuty'))
  const changed=compileRenewalAssembly({floorEvidence:changedFloor,trialList,previous:base.receipts})
  assert.equal(changed.floorEvidenceCurrent,false)
  assert.equal(changed.receipts.floorGeometry,base.receipts.floorGeometry)
  assert.notEqual(changed.receipts.floorLoads,base.receipts.floorLoads)
  assert.ok(changed.receipts.floorLoads)
  assert.equal(changed.receipts.jointActionLedger,null)
  assert.equal(changed.receipts.protectedWitnessInput,null)
  assert.equal(changed.receipts.pinElastic,base.receipts.pinElastic)
  assert.deepEqual(changed.receipts.unrelated,base.receipts.unrelated)
  assert.equal(changed.actualReleaseAuthority,false)
 })

 await t.test('authored split Y edit changes floor geometry and redistribution without inheriting old structural proof',()=>{
  const changedFloor=compileTwoHeadFloor(current,{...defaultFloorChoice,splitSouthEndYmm:8310},floor.receipts)
  assert.equal(changedFloor.currentNativeBaseline,true)
  assert.equal(changedFloor.nativeCaseDigest,floor.nativeCaseDigest)
  assert.equal(changedFloor.nativeLedgerDigest,floor.nativeLedgerDigest)
  assert.notEqual(changedFloor.receipts.geometry,floor.receipts.geometry)
  assert.notEqual(changedFloor.receipts.newFloorActions,floor.receipts.newFloorActions)
  assert.notEqual(changedFloor.receipts.introducedStripDuty,floor.receipts.introducedStripDuty)
  assert.deepEqual(changedFloor.invalidated,['geometry','introducedStripDuty','newFloorActions'])
  assert.equal(changedFloor.receipts.unrelatedWest,floor.receipts.unrelatedWest)
  assert.notEqual(changedFloor.duties.panels[1].ULS.totalKn,floor.duties.panels[1].ULS.totalKn)
  const changed=compileRenewalAssembly({floorEvidence:changedFloor,trialList,previous:base.receipts})
  assert.equal(changed.floorEvidenceCurrent,false)
  assert.equal(changed.receipts.floorGeometry,changedFloor.receipts.geometry)
  assert.notEqual(changed.receipts.floorGeometry,base.receipts.floorGeometry)
  assert.notEqual(changed.receipts.floorLoads,base.receipts.floorLoads)
  assert.ok(changed.receipts.floorLoads)
  assert.equal(changed.receipts.jointActionLedger,null)
  assert.equal(changed.receipts.protectedWitnessInput,null)
  assert.equal(changed.receipts.pinElastic,base.receipts.pinElastic)
  assert.deepEqual(changed.receipts.unrelated,base.receipts.unrelated)
  assert.equal(changed.actualReleaseAuthority,false)
 })
})
