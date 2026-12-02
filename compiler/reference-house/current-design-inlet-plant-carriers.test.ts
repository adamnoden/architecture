import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {sha256SemanticFingerprint} from '../core/identity.js'
import {readPlantCarrierRequest,runPlantCarrierCase} from '../../project/had/studies/inlet-plant-carriers.js'
import {checkPlantCarrierGeometry,drawPlantCarriers} from '../../project/had/studies/plant-carrier-geometry.js'
const request=readPlantCarrierRequest(),result=runPlantCarrierCase(request)
test('finite carriers retain source RC reference and separate non-interface/body release holds',()=>{
 assert.equal(request.reference.sections.firstFloorRC.bottom,3170)
 assert.equal(result.supports.length,8)
 assert.equal(result.geometryCheck.summary.unexpectedConflicts,0)
 assert.equal(result.geometryCheck.summary.unreleasedCargoConflicts,0)
 assert.equal(result.geometryCheck.cargo.length,2)
 assert.equal(result.geometryCheck.summary.unexpectedToolConflicts,0)
 assert.ok(result.geometryCheck.summary.minimumNormalNonInterfaceReserveMm>=request.choice.clearanceTargetMm)
 assert.deepEqual(JSON.parse(readFileSync(new URL('../../project/had/studies/inlet-plant-carriers.results.json',import.meta.url),'utf8')),result)
 assert.equal(readFileSync(new URL('../../project/had/studies/inlet-plant-carriers.svg',import.meta.url),'utf8'),drawPlantCarriers(request,result))
 assert.ok(result.geometryCheck.intendedInterfaces.length>0)
 assert.equal(result.geometryCheck.actualInstalledClearanceAccepted,false)
 assert.equal(result.nativeHouseActionsAdopted,false)
 assert.equal(result.integration.savedHouseStage,true)
 assert.ok(result.cases.free.continuousTranslationUpperBoundMm<3)
 assert.ok(result.cases.free.fixedBoreMarginMm>2)
})
test('finite carrier thermal families preserve the prior uniform control and expose attained chord bounds',()=>{
 const controls={free:[2.1576996602697913,2.1667020832061787],fixedXYZ:[2.6230734720502484,2.1555046139363427],fixed6:[2.787386151400757,2.201816037328947]}
 for(const [law,control] of Object.entries(controls)){
  const c=result.cases[law],e=c.independentSignedChordThermal
  assert.ok(Math.abs(c.continuousTranslationUpperBoundMm-control[0])<1e-9)
  assert.ok(Math.abs(c.fixedBoreMarginMm-control[1])<1e-9)
  assert.equal(e.chordIds.length,202)
  assert.equal(e.attainingChordTemperaturesK.length,e.chordIds.length)
  const at=result.guideDOFs.findIndex((v:any)=>JSON.stringify(v)===JSON.stringify(e.governingSelectedDof))
  assert.ok(at>=0)
  assert.ok(Math.abs(e.attainingThermalWitness.pipeOnCarrierSelectedForcesN[at]-e.governingBoundN)<1e-7)
  assert.ok(e.governingBoundN>Math.abs(c.families.uniformThermal.pipeOnCarrierSelectedForcesN[at]))
  assert.equal(e.thermalBoundsAreNotOneSimultaneousWrenchState,true)
  assert.equal(e.anchorEnvelopeComputed,true)
  assert.equal(e.anchorEnvelopeIsReferenceRestraintOnly,true)
  assert.ok(e.maximumAnchorCoreUniformInfluenceResidualNOrNm<1e-7)
  assert.deepEqual(e.anchorCoreAttainingWitnesses.map((w:any)=>w.kind),['force','moment'])
  for(const w of e.anchorCoreAttainingWitnesses){
   assert.equal(w.unit,w.componentIndex<3?'N':'Nm')
   assert.ok(Math.abs(w.attainingThermalWitness.anchorCoreReferenceWrenchesN_Nm[w.frameId][w.anchorId].wrenchN_Nm[w.componentIndex]-w.bound)<1e-7)
  }
  assert.equal(e.operatingEnvelopeAccepted,false)
  assert.equal(result.nativeHouseActionsAdopted,false)
 }
})
test('a permanent lower carrier and cylinder clash remain adverse geometry controls',()=>{
 const permanent=structuredClone(result)
 for(const g of permanent.geometry)if(g.id==='L-offset-removable')for(const e of g.members)if(e.id==='removable-lower'||e.id==='lower-arm')e.id='retained-'+e.id
 assert.ok(checkPlantCarrierGeometry(request,permanent).summary.unreleasedCargoConflicts>0)
 const q:any=structuredClone(request);q.choice.dimensionsMm.lowerPostOffsetX=200
 const {source,...payload}=q;q.source={...source,mechanicsInputDigest:sha256SemanticFingerprint(payload)}
 const clash=runPlantCarrierCase(q)
 assert.ok(clash.geometryCheck.unexpected.some((c:any)=>c.obstacle==='actual-cylinder'))
})
test('stale mechanics/method data reject and independent carrier controls pass',()=>{
 const stale=structuredClone(request);stale.steelLaw.elasticModulusMpa/=2
 assert.throws(()=>runPlantCarrierCase(stale),/Stale finite carrier mechanics/)
 const missing=structuredClone(request);delete missing.source.methodFingerprints['project/had/studies/plant_carrier_comparison.py']
 assert.throws(()=>runPlantCarrierCase(missing),/Missing finite carrier method/)
 const method=structuredClone(request);method.source.methodFingerprints['project/had/studies/plant_carrier_comparison.py']='0'.repeat(64)
 assert.throws(()=>runPlantCarrierCase(method),/Stale finite carrier method/)
 execFileSync('python',['-B',fileURLToPath(new URL('../../project/had/studies/plant_carrier_comparison_test.py',import.meta.url))],{input:JSON.stringify(request),encoding:'utf8'})
})

test('a lowered carrier release joint keeps its actual cylinder/tool conflict visible',()=>{
 const q:any=structuredClone(request);q.choice.lowerPostReleaseZMm=1600
 const {source,...payload}=q;q.source={...source,mechanicsInputDigest:sha256SemanticFingerprint(payload)}
 const low=runPlantCarrierCase(q)
 assert.ok(low.geometryCheck.unexpectedToolConflicts.some((v:any)=>v.obstacle==='actual-cylinder'))
 assert.equal(low.installedClearanceAccepted,false)
})
