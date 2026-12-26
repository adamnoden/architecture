import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {compilePositiveInterface,readPositiveInterfaceSource} from './court-east-positive-interface.mjs'
const src=readPositiveInterfaceSource(),r=compilePositiveInterface(src)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('actual MAT downstand crosses four connected full profiles, not twelve holes',()=>{
 assert.equal(r.band.worldY,11450);assert.equal(r.band.qMm,550)
 near(r.band.zMm[0],6640);near(r.band.zMm[1],6918.7591915328285)
 assert.deepEqual(r.profiles.map(p=>p.comparisonReservationXZ),[[4531,6637,4637,6983],[4763,6637,4869,6983],[7131,6637,7237,6983],[7363,6637,7469,6983]])
 assert.deepEqual(r.gaps.map(p=>p.grossGapMm),[126,2262,126])
 for(const p of r.profiles){assert.equal(p.members.length,3);assert.equal(p.widthMm,106);assert.equal(p.heightMm,346);near(p.oldBandLowerDeficitMm,3);near(p.oldBandUpperDeficitMm,64.24080846717152);assert.equal(p.oldBandContainsReservation,false)}
 assert.equal(r.material.combinedCutCount,4);assert.equal(r.material.clippedCrossingCount,12)
 assert.equal(r.material.oldBandContainsAll,false);assert.equal(r.MATadmitted,false);assert.equal(r.RWTadmitted,false)
})
test('actual return-wall head pockets and owner ceiling/arch duty held',()=>{
 assert.deepEqual(r.headPockets.map(p=>p.wall),['rear-west-return','rear-divider'])
 assert.deepEqual(r.headPockets.map(p=>p.reservationZMm),[[6817,6983],[6817,6983]])
 assert.equal(r.owner.upperClearHeightMm,2750);assert.equal(r.owner.profileBelowReservationToCeilingTopMm,17)
 near(r.owner.minRoofMemberArchAfterMotion.marginMm,1.971526749926852);near(r.owner.minMastArchAfterMotion.marginMm,1.294117647058556)
 assert.equal(r.owner.actualCeilingDrop,false);assert.equal(r.owner.actualArchPocketAndCeilingConnectionAccepted,false);assert.equal(r.HADadmitted,false)
})
test('fresh authored roof raise variations recompute reservation and withdraw affected evidence; old band and unrelated preserved',()=>{
 const c=src.baselineChoice
 const higher=compilePositiveInterface(src,{...c,roof:{...c.roof,raiseRailMm:c.roof.raiseRailMm+5}},r)
 near(higher.profiles[0].oldBandUpperDeficitMm,69.24080846717152);near(higher.profiles[0].comparisonReservationXZ[3],6988)
 const lower=compilePositiveInterface(src,{...c,roof:{...c.roof,raiseRailMm:c.roof.raiseRailMm-5}},r)
 near(lower.profiles[0].oldBandUpperDeficitMm,59.24080846717152);assert.equal(lower.owner.collectorConditionalMotionClear,false);assert.ok(lower.owner.minRoofMemberArchAfterMotion.marginMm<0)
 const dispositions=Object.fromEntries(lower.previousEvidence.map(p=>[p.stage,p.disposition]))
 for(const k of ['connected-profile-reservations','head-pocket-reservations','owner-ceiling-and-arch'])assert.equal(dispositions[k],'withdrawn-stale')
 for(const k of ['warm-air-band','inherited-gravity','unrelated-evidence'])assert.equal(dispositions[k],'preserved')
 const restore=compilePositiveInterface(src,c,higher);assert.deepEqual(restore.profiles,r.profiles)
})
test('forged collector, stale MAT bytes and weak reserves rejected',()=>{
 const stale=structuredClone(src);stale.collectorReplay.roof.members[0].box[0]+=1;assert.throws(()=>compilePositiveInterface(stale),/Stale or altered collector/)
 const m=JSON.parse(src.matBytes);m.sections.clearBay.warmAirPolylineQZ[0][1]+=5;const bytes=Buffer.from(JSON.stringify(m))
 assert.throws(()=>compilePositiveInterface({...src,matBytes:bytes}),/Tampered MAT source/)
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
 assert.throws(()=>compilePositiveInterface({...src,matBytes:bytes,matBlob:blob}),/Stale MAT warm-air/)
 assert.throws(()=>compilePositiveInterface(src,{...src.baselineChoice,movementScreenMm:2}),/Weakened/)
 assert.deepEqual(JSON.parse(readFileSync(new URL('court-east-positive-interface-replay.json',import.meta.url),'utf8')),JSON.parse(JSON.stringify(r)))
})
