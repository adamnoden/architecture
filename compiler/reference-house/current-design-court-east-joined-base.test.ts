import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {readJoinedBaseSource} from '../../project/str/studies/court-east-joined-base.js'
import {admitJoinedBase,compileJoinedBase,editJoinedBaseStem,joinedBaseCandidateIdentity,joinedBaseSourceIdentity} from './structural-court-east-joined-base.js'
import type {Box} from './structural-court-east-restraint.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+name,import.meta.url),'utf8'))
const candidate=admitJoinedBase(read('court-east-joined-base-inputs.json')),source=readJoinedBaseSource(),baseline=compileJoinedBase(source,candidate)
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)
const edit=(box:Box,base=candidate)=>editJoinedBaseStem(base,{schema:'str-court-east-joined-base-stem-edit/1',units:'mm',baseRevision:joinedBaseCandidateIdentity(base),objectId:base.stem.id,box})
test('actual native /10 roots, origin routes and retained remainders balance independently',()=>{
 assert.deepEqual(baseline,read('court-east-joined-base-replay.json'))
 assert.equal(source.basis.caseDigest,read('court-east-restraint-replay.json').source.basis.caseDigest)
 assert.equal(source.previousComparison.revision,read('court-east-restraint-replay.json').revision)
 assert.equal(source.control.id,'east-gallery/P4')
 const a=baseline.checks.allocation
 assert.equal(a.originCount,583);assert.equal(a.originConservationFailures.length,0)
 assert.equal(a.nativeOriginConservation,true);assert.equal(a.partialCore.length,0);assert.equal(a.unrelatedProjections.length,0)
 assert.equal(a.internalCoreProjectionOverlapMm2,30100)
 const forces=Object.fromEntries(a.wallRows.map(w=>[w.id,w.selected.forceKn]))
 close(forces['court-north'],6.03911);close(forces['court-east'],.19096);close(forces['rear-divider'],3.224);close(forces['rear-east'],2.88176);close(a.selected.forceKn,12.33583)
 for(const row of a.wallRows){close(row.source.forceKn,row.selected.forceKn+row.retained.forceKn);row.source.firstMomentsKnm.forEach((m,i)=>close(m,row.selected.firstMomentsKnm[i]+row.retained.firstMomentsKnm[i]))}
 assert.equal(baseline.evidence.sourceLedgerIdentityWithdrawnForCandidate,source.nativeGravityIdentity)
 assert.equal(baseline.evidence.actualStructuralAdequacyAccepted,false)
})
test('finite joined transfer, stock clearances, signed pressure duties and complete first moments',()=>{
 const g=baseline.checks.geometry,e=baseline.checks.equilibrium
 assert.equal(g.nominalGeometry,true);assert.equal(g.upperBedReserveMm,10);assert.equal(g.mainStemContactAreaMm2,7200);assert.equal(g.mainStemOverlapAreaMm2,0);assert.equal(g.unionAreaMm2,161550);close(g.plateUnionEnvelopeVolumeM3,.006462)
 assert.equal(g.directBlockContactAreaMm2,11600);assert.equal(g.directUnionAreaMm2,9262.5);close(g.directBlockEnvelopeVolumeM3,.002686125)
 assert.equal(g.seatChecks[2].minStockGapMm,10);assert.equal(g.seatChecks[3].minStockGapMm,11.25)
 assert.ok(g.seatChecks.slice(2).every(s=>s.opposing20MmSettingSpareMm!<0))
 assert.equal(e.forceAndFirstMomentsBalanced,true);assert.equal(e.finitePositiveContact,true);assert.equal(e.fullFaceCompressionShortcutPass,false)
 const expected=[2.7027268827930753,3.527343117206925,4.2217993846154105,1.8839606153845894]
 e.reactions.forEach((r,i)=>close(r.forceKn,expected[i]));close(e.reactions[2].atXYMm[0],7643.828895998265)
 assert.ok(e.contact[2].kernIndex>1&&e.contact[2].edgeMarginAfterRelativeSettingMm>0)
 close(e.balance.forceKn,0);e.balance.firstMomentsKnm.forEach(v=>close(v,0))
 assert.ok(baseline.diagnostics.includes('FULL_FACE_COMPRESSION_SHORTCUT_FAILED'));assert.equal(baseline.evidence.constructionRelease,false)
})
test('serialised authored stem edit recomputes selected divider stock and retains unrelated source evidence',()=>{
 const b=candidate.stem.box,changed=edit([b[0],b[1],b[2],b[3],b[4]+10,b[5]])
 const r=compileJoinedBase(source,JSON.parse(JSON.stringify(changed)),baseline.receipts)
 const old=baseline.checks.allocation.wallRows.find(w=>w.id==='rear-divider')!,next=r.checks.allocation.wallRows.find(w=>w.id==='rear-divider')!
 close(next.selected.forceKn-old.selected.forceKn,.12896);close(old.retained.forceKn-next.retained.forceKn,.12896)
 assert.equal(r.checks.allocation.nativeOriginConservation,true)
 assert.notEqual(r.revision,baseline.revision)
 const state=Object.fromEntries(r.previousEvidence.map(s=>[s.stage,s.state]))
 assert.deepEqual(state,{'enclosure-reallocation':'retained','internal-reallocation':'withdrawn','finite-stock':'withdrawn','four-seat-comparison':'withdrawn','unrelated-source-unit':'retained','previous-tie-receiver-comparison':'retained'})
 assert.notEqual(r.checks.equilibrium.reactions[2].forceKn,baseline.checks.equilibrium.reactions[2].forceKn)
 assert.deepEqual(r.checks.control,baseline.checks.control);assert.deepEqual(compileJoinedBase(source,edit(b,changed)),baseline)
 assert.throws(()=>editJoinedBaseStem(changed,{schema:'str-court-east-joined-base-stem-edit/1',units:'mm',baseRevision:baseline.revision,objectId:candidate.stem.id,box:b}),/Stale/)
})
test('adverse partial wall width, discontinuous seat, stock clash and stale/missing native source fail closed',()=>{
 const b=candidate.stem.box,partial=compileJoinedBase(source,edit([b[0],b[1],b[2],b[3],8300,b[5]]),baseline.receipts)
 assert.ok(partial.checks.allocation.partialCore.some(p=>p.wallId==='rear-east'))
 assert.equal(partial.evidence.nominalGeometryAndReallocationComparison,false)
 const moved={...candidate,seats:candidate.seats.map(s=>s.id==='south'?{...s,box:[7560,8245,3460,7688,8287.5,3750] as Box}:s)}
 assert.equal(compileJoinedBase(source,moved).checks.geometry.seatChecks[2].finiteGeometry,false)
 const gap={...candidate,stem:{...candidate.stem,box:[b[0],b[1]+1,b[2],b[3],b[4],b[5]] as Box}}
 assert.equal(compileJoinedBase(source,gap).checks.geometry.mainStemGeometry,false)
 const overheight=(box:Box):Box=>[box[0],box[1],box[2],box[3],box[4],3801]
 const raised=compileJoinedBase(source,{...candidate,main:{...candidate.main,box:overheight(candidate.main.box)},stem:{...candidate.stem,box:overheight(candidate.stem.box)}})
 assert.equal(raised.checks.geometry.upperBedReserveMm,-1);assert.equal(raised.evidence.nominalGeometryAndReallocationComparison,false)
 const openingSource={...source,support:{...source.support,wallOpeningRangesMm:[[8240,8250] as const]}}
 const openingCut=compileJoinedBase(openingSource,{...candidate,sourceIdentity:joinedBaseSourceIdentity(openingSource)})
 assert.deepEqual(openingCut.checks.geometry.seatChecks[2].wallOpeningOverlapIds,[0]);assert.equal(openingCut.checks.geometry.nominalGeometry,false)
 const domainEdge=compileJoinedBase(source,{...candidate,main:{...candidate.main,box:[7455,candidate.main.box[1],candidate.main.box[2],candidate.main.box[3],candidate.main.box[4],candidate.main.box[5]] as Box}})
 assert.equal(domainEdge.checks.geometry.domainContained,false)
 const tensile=compileJoinedBase(source,{...candidate,seats:candidate.seats.map(s=>s.id==='west'?{...s,box:[7860,7992.5,3679.6,7940,8172.5,3750] as Box}:s)})
 const negative=tensile.checks.equilibrium.contact.find(r=>r.id==='east')!
 assert.ok(negative.forceKn<0);assert.equal(negative.fullFaceCompressionShortcutPass,false);assert.equal(negative.finitePositiveContact,false)
 assert.throws(()=>compileJoinedBase(source,{...candidate,sourceIdentity:'0'.repeat(64)}),/Stale/)
 assert.throws(()=>compileJoinedBase(source,{...candidate,stem:{...candidate.stem,box:[b[3],b[1],b[2],b[0],b[4],b[5]]}}),/Invalid/)
 const stale={...source,internalWalls:source.internalWalls.filter(w=>w.id!=='rear-east')}
 assert.throws(()=>compileJoinedBase(stale,candidate),/Stale/)
 assert.throws(()=>compileJoinedBase(stale,{...candidate,sourceIdentity:joinedBaseSourceIdentity(stale)}),/Missing/)
})
