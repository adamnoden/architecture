import {deriveStudyFeedRenewal} from './current-design/assemblies/study-lighting-feed-renewal.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {prepareCurrentDesignCompile} from './current-design/compile.js'
import {readEngineeringEditDocument} from './current-design/engineering-edit.js'
import {compileStudyLighting,readLightingComponents} from './current-design/assemblies/study-lighting.js'
import {resolveCurrentDesign} from './current-design/resolve.js'
const document=readEngineeringEditDocument(JSON.parse(readFileSync(new URL('../../project/ccr/studies/working-house-comparison.json',import.meta.url),'utf8')))
assert.ok(document.stages.studyRoomKit&&document.stages.distributedFloor&&document.stages.studyLighting)
const compiler=prepareCurrentDesignCompile(document.design)
const kit=await compiler.studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...document.stages.studyRoomKit},document.stages.distributedFloor)
const input={schema:'ias-study-lighting-case/1',units:'mm',...document.stages.studyLighting},components=readLightingComponents()
const run=(c=components)=>compileStudyLighting(resolveCurrentDesign(document.design),input,kit,c)
test('ordinary current compile separates travelling MI rejection from unsupported stationary installation',async()=>{
 const r=await compiler.studyLighting(input,kit),f=r.lighting.circuit.feedRenewal
 assert.ok(f.sourceSupported)
 assert.equal(f.status,'REUSABLE_PRETERMINATED_MI_REJECTED')
 assert.equal(f.travel.minimumBoreMm,14)
 for(const id of ['sealed-pot','gland-hex','installed-locknut'])assert.equal(f.travel.travelChecks.find(v=>v.id===id)!.passesNecessaryGeometry,false)
 assert.equal(f.stationary.straightBeforeBendMm,40)
 assert.equal(f.stationary.installedDatumKnown,false)
 assert.equal(f.qualifications.documentedSeparateCableTail,false)
 assert.equal(f.qualifications.readyToInstall,false)
 const circuit=r.lighting.circuit,feed=circuit.feeders[1]!,diagonal={...feed,verticesMm:feed.verticesMm.map((p,i)=>i===feed.verticesMm.length-2?p.map((v,j)=>j===1?v+1:v):p)}
 const unsupported=deriveStudyFeedRenewal(diagonal,circuit.sourceBox.boxMm,circuit.sourceBinding.wallPlan,components.circuitDesign)
 assert.equal(unsupported.sourceSupported,false);assert.equal(unsupported.stationary,null);assert.ok(unsupported.issues.includes('IAS_FEED_RENEWAL_X_SIDE_ENTRY_REQUIRED'))
})
test('current, plausible protected-tip and failing larger-tip replay recompute through current lighting compile',()=>{
 const a=run(),plausible=structuredClone(components),bad=structuredClone(components)
 Object.assign(plausible.circuitDesign,{installation:{...plausible.circuitDesign.installation,capOuterMm:11}})
 Object.assign(bad.circuitDesign,{installation:{...bad.circuitDesign.installation,capOuterMm:15}})
 const b=run(plausible),c=run(bad),tip=(r:typeof a)=>{const f=r.circuit.feedRenewal;assert.ok(f.sourceSupported);return f.travel.travelChecks.find(v=>v.id==='authored-protected-tip')!}
 assert.equal(tip(a).passesNecessaryGeometry,true);assert.equal(tip(b).passesNecessaryGeometry,true);assert.equal(tip(c).passesNecessaryGeometry,false)
 assert.notEqual(a.circuit.feedRenewal.designDigest,b.circuit.feedRenewal.designDigest)
 assert.notEqual(b.circuit.feedRenewal.designDigest,c.circuit.feedRenewal.designDigest)
 assert.deepEqual(a.circuit.feeders,b.circuit.feeders);assert.deepEqual(b.circuit.feeders,c.circuit.feeders)
 assert.equal(b.circuit.feedRenewal.qualifications.documentedPullHead,false)
 assert.equal(c.circuit.installation.sourceSupported,true)
 if(c.circuit.installation.sourceSupported)assert.ok(c.circuit.installation.issues.includes('capped-tip-or-sleeve-rejected'))
})
test('lost bore, unknown washer and missing versioned evidence cannot become a replacement pass',()=>{
 const tight=structuredClone(components);Object.assign(tight.circuitDesign,{installation:{...tight.circuitDesign.installation,mouthClearMm:10}})
 const a=run(tight).circuit.feedRenewal
 assert.ok(a.sourceSupported)
 assert.equal(a.travel.travelChecks.find(v=>v.id==='authored-protected-tip')!.passesNecessaryGeometry,false)
 assert.equal(a.stationary.remainingPassageMm,null)
 const missing=structuredClone(components);Reflect.deleteProperty(missing.circuitDesign,'feedRenewal')
 assert.throws(()=>run(missing),/IAS_FEED_RENEWAL_DOMAIN/)
})
test('installed washer and lost access remain separate adverse controls',()=>{
 const washer=structuredClone(components);Object.assign(washer.circuitDesign,{feedRenewal:{...washer.circuitDesign.feedRenewal,washerOuterMm:34}})
 const w=run(washer).circuit.feedRenewal
 assert.ok(w.sourceSupported)
 assert.equal(w.travel.travelChecks.find(v=>v.id==='installed-washer')!.passesNecessaryGeometry,false)
 assert.equal(w.stationary.installedDatumKnown,false)
 const lost=structuredClone(components);Object.assign(lost.circuitDesign,{installation:{...lost.circuitDesign.installation,releasedFrontIndices:[],carrierReleased:false}})
 const r=run(lost)
 assert.equal(r.circuit.feedRenewal.qualifications.physicalReplacement,false)
 assert.equal(r.circuit.installation.sourceSupported,true)
 if(r.circuit.installation.sourceSupported)assert.ok(r.circuit.installation.issues.some(v=>v.includes('retained-volume')))
})
