import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readRailHostSource,compileRailHost,hostTrial} from './court-east-positive-rail-host.mjs'
const src=readRailHostSource(),r=compileRailHost(src),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('finite cast-in positive head actual girder face, independent setting and known stock; no blanket reinforcement claim',()=>{
 assert.deepEqual(r,JSON.parse(readFileSync(new URL('court-east-positive-rail-host-replay.json',import.meta.url),'utf8')))
 const g=r.geometry;assert.deepEqual(g.girderBox,[7650,3950,-630,8250,8050,-180]);assert.equal(g.plateAreaMm2,7200)
 assert.equal(g.minimumKnownStockReserveMm,389);assert.equal(g.headSpacingMm,9);assert.equal(g.headLigamentReserveMm,6)
 assert.equal(g.retainedMovingProfileReserveMm,5);assert.equal(g.holeRodRadialReserveMm,.5)
 assert.equal(g.embeddedHeadCoverAfterOpposingMm,115);assert.equal(g.comparisonCoverReserveMm,75);assert.equal(g.stripPlanReserveMm,1);assert.equal(g.stripHoleReserveMm,2)
 assert.equal(g.fabrication.rodEngagementMm,12);assert.equal(g.fabrication.throughPlateAndSeam,true);assert.equal(g.fabrication.grooveLigamentReserveMm,3)
 assert.equal(r.geometricHostComparison,true);assert.equal(r.actualGirderReinforcementInventoryAvailable,false);assert.equal(r.actualAnchorDevelopmentAccepted,false)
})
test('opposite rod rows and finite compressive strips balance both rail signs; single 175 mm eccentric action',()=>{
 const [d,u]=r.contactChecks;near(d.railMomentXKnm,.175);near(u.railMomentXKnm,-.175)
 assert.equal(d.activeRodRowYmm,7430);assert.equal(u.activeRodRowYmm,7470)
 near(d.rodRowTensionKn,3.818181818181818);near(u.rodRowTensionKn,2.545454545454545)
 near(d.stripCompressionKn,2.818181818181818);near(u.stripCompressionKn,3.545454545454545)
 for(const q of r.contactChecks){assert.equal(q.nominalStripAreaMm2,480);near(q.forceResidual,0);near(q.momentResidual,0);assert.equal(q.actualPressureLawAndResistanceAccepted,false)}
})
test('same-case G/Q roof/grid controls plus signed rail load retain P36/P37 projection and eccentric girder moment obligation',()=>{
 assert.equal(r.signed.length,4)
 for(const q of r.signed){near(q.p36DirectProjectionKn+q.p37ProjectionKn,q.railDownKn);near(q.p37ProjectionKn,q.railDownKn*1175/1950);near(q.unresolvedLocalGirderMomentKnm[1],-q.railDownKn*1175/1950*.12);[...q.partitionForceResidualKn,...q.partitionMomentResidualKnm,...q.accountingResidual].forEach(v=>near(v,0));assert.equal(q.p36UpliftUnqualified,q.railDownKn<0);assert.equal(q.physicalClosureAccepted,false)}
 assert.equal(r.foundationResistanceAccepted,false);assert.equal(r.structuralAdequacyAccepted,false)
})
test('plate width edit closes moving clearance, stale result withdrawn; unrelated collar/native gravity retained; false head and seam rejected',()=>{
 const changed=compileRailHost(src,{...hostTrial,plateBox:[7905,7405,-642,7995,7495,-630]},r.receipts)
 assert.equal(changed.geometry.retainedMovingProfileReserveMm,0);assert.equal(changed.geometricHostComparison,false)
 assert.deepEqual(changed.previousEvidence.map(x=>x.state),['withdrawn','withdrawn','retained','retained'])
 for(const edits of [{headSquare:16},{rodBottomZ:-630},{continuousShopGroove:false},{continuousPostSeam:false}])assert.equal(compileRailHost(src,{...hostTrial,...edits}).geometricHostComparison,false)
 assert.throws(()=>compileRailHost(src,{...hostTrial,settingMm:9}),/weakened/)
 const bad=structuredClone(src);bad.grid.heads[0].xy[0]+=5;assert.throws(()=>compileRailHost(bad),/Stale/)
 assert.throws(()=>compileRailHost(src,{...hostTrial,plateBox:[7905,7410,-650,7995,7490,-640]}),/face-touch/)
})
