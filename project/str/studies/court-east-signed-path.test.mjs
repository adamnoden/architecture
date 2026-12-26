import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {compileSignedPath,readSignedSource,readSignedGeometry,checkSignedActions,rebaseGravity,plateFacePressure,mapTriangle} from './court-east-signed-path.mjs'
const source=readSignedSource(),geometry=readSignedGeometry(),proof=compileSignedPath(source,geometry)
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`)
const eq=(a,b)=>a.forEach((v,i)=>near(v,b[i]))
const zeros=a=>eq(a,a.map(()=>0))

test('exact prior G/Q stock is withdrawn once and altered solid volume is conserved',()=>{
 const g=proof.gravity
 assert.equal(source.joined.source.basis.caseDigest,proof.basis.nativeCase)
 near(source.beam.permanent.totalKn,19.820292752973998)
 near(source.p1.permanent.totalKn,6.388135625000001)
 near(source.p1.variable.totalKn,1.0026875)
 eq(g.portalGResult.map(v=>v.downKn),[9.256593067560095,12.287756568206975])
 eq(g.p1GResult.map(v=>v.downKn),[4.481390457536843,2.516376097170081])
 near(g.removedSolidM3,.0035646875);near(g.removedSolidKn,.0891171875)
 assert.equal(g.elsewhereWithdrawals.length,4)
 zeros(g.sourceLedgerResidual)
 assert.ok(g.missingWeightAndActions.length>=5)
 assert.equal(g.fullNativeLoadLedgerReissued,false)
 const stale=structuredClone(source);stale.beam.permanent.reactionsKn[0]+=.01;stale.beam.permanent.reactionsKn[1]-=.01
 assert.throws(()=>rebaseGravity(stale),/cannot be reconstructed/)
 const stalePanel=structuredClone(source);stalePanel.p1.permanent.reactionsKn[0]+=.02;stalePanel.p1.permanent.reactionsKn[1]-=.02
 assert.throws(()=>rebaseGravity(stalePanel),/does not reconstruct/)
})

test('source G/Q and actual signed tie-direction control conserve full force and moment; reverse has no top stop',()=>{
 const [base,t,rev,fg,ft]=proof.simultaneousComparison
 for(const r of [base,t,rev,fg,ft]){
  zeros(r.completeSignedWrenchResidual);zeros(r.lowerIdealAllocation.residual)
  assert.equal(r.completeSignedJointPathAccepted,false)
  assert.equal(r.actualSimultaneousRoofAndGroundActionAccepted,false)
 }
 eq(base.lowerIdealAllocation.heads.map(v=>v.downKn),[17.90248370145044,4.303744328270154,1.1700227460232255])
 eq(t.localAnchorWrenchAtP37CutKnKnm,[0,0,1,.0325,.19,0])
 eq(t.upperConnectorWrenchAtFastenerCentroidKnKnm,[0,0,-1,0,.3,0])
 eq(rev.localAnchorWrenchAtP37CutKnKnm,t.localAnchorWrenchAtP37CutKnKnm.map(v=>-v))
 eq(rev.upperConnectorWrenchAtFastenerCentroidKnKnm,t.upperConnectorWrenchAtFastenerCentroidKnKnm.map(v=>-v))
 assert.equal(t.upperTensionContactDirectionPossible,true);assert.equal(rev.upperTensionContactDirectionPossible,false)
 assert.equal(rev.lowerOpposedNutContactDirectionPossible,true)
 near(fg.Gfactor,1.35);near(fg.Qfactor,1.5);near(ft.TensionParameterKn,1)
 const at8=checkSignedActions(source,proof.gravity,geometry,8)
 zeros(at8.completeSignedWrenchResidual);assert.deepEqual(at8.negativeHeadIds,['P37-relocated'])
 const co=proof.headAffine
 near(co[1].zeroTensionParameterKn,7.324964880122473)
 for(let i=0;i<3;i++)near(at8.lowerIdealAllocation.heads[i].downKn,co[i].interceptKn+8*co[i].perUnitTension)
 // A static force-moment solution is not automatically compression only.
 assert.equal(at8.lowerIdealAllocation.siteResistanceAccepted,false)
 assert.throws(()=>mapTriangle([] ,[[0,0],[1,0],[2,0]]),/Degenerate/)
})

test('opposed nuts provide separate finite bearing faces, not unbound full contact under an arbitrary moment',()=>{
 const p=proof.anchorPressure
 near(p.nominal.netConcreteFaceAreaMm2,8320.769515458673)
 near(p.nominal.idealNutFaceUpperBoundMm2,659.0977734569615)
 near(p.nominal.minimumMpa,.12018119215322072)
 assert.ok(p.allRadialPlayPressureLowerBoundMpa>0)
 for(let deg=0;deg<360;deg+=7){
  const q=plateFacePressure(geometry,{shift:[Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180)]})
  assert.ok(q.minimumMpa>=p.allRadialPlayPressureLowerBoundMpa-1e-9)
  zeros(q.exactForceAndFirstMomentResidual)
 }
 assert.equal(p.rejectIndependent20.finiteFaceFit,false)
 assert.equal(p.rejectAddedCouple.fullFaceCompressionComparison,false)
 assert.ok(p.rejectAddedCouple.minimumMpa<0)
 zeros(p.rejectAddedCouple.exactForceAndFirstMomentResidual)
 assert.equal(p.loadIntroductionAndCageResistanceAccepted,false)
 near(proof.stemPartial.nominal.loadedLengthMm,93.513312005205)
 near(proof.stemPartial.nominal.peakMpa,2.124541546207,1e-6)
 near(proof.stemPartial.adverse.peakMpa,3.1280515,1e-6)
 assert.equal(proof.stemPartial.actualResistanceAccepted,false)
})

test('finite plate geometry is distinct from the unresolved low west tie/chord and dry transfer',()=>{
 const r=proof.lowerReceiver
 assert.ok(r.positivePlateToCommonConcreteGeometricReservation)
 assert.ok(r.opposedCaptureGeometricReservation)
 near(r.plateCapMarginAfterOpposing20Mm,45)
 near(r.lowerDuctToUpperNutMm,115);near(r.lowerNutToCapBottomMm,175)
 near(r.straightHorizontalOverlapDepthMm,80);near(r.nominalStraightBarDeficitMm,20)
 assert.ok(r.siteResistances.every(h=>h.siteResistance===null))
 assert.equal(r.lowerGridConnectionAccepted,false)
 assert.equal(r.lowerMasonryDryDpcTransferAccepted,false)
 assert.equal(r.shaftDevelopmentAccepted,false)
})

test('authored plate edit changes pressure and invalidates only relevant signed/anchor receipt; stale layout cannot silently pass',()=>{
 const edit=structuredClone(geometry);edit.plate[0]+=5
 const changed=compileSignedPath(source,edit)
 assert.notEqual(changed.anchorPressure.nominal.minimumMpa,proof.anchorPressure.nominal.minimumMpa)
 assert.notEqual(changed.receipts.anchor,proof.receipts.anchor)
 assert.notEqual(changed.receipts.signed,proof.receipts.signed)
 assert.deepEqual(changed.receipts.gravity,proof.receipts.gravity)
 assert.deepEqual(changed.receipts.unrelated,proof.receipts.unrelated)
 const bad=structuredClone(geometry);bad.axis[0]+=2
 assert.throws(()=>compileSignedPath(source,bad),/rebind upper and lower/)
 const saved=JSON.parse(readFileSync(new URL('court-east-signed-path-replay.json',import.meta.url),'utf8'))
 assert.deepEqual(saved,JSON.parse(JSON.stringify(proof)))
 assert.equal(saved.structuralAcceptance,false)
 assert.equal(saved.constructionReadiness,false)
})
