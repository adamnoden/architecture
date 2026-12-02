/** Explicit unadopted sleeve/lining comparison from the frozen current house. */
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {prepareCurrentDesignCompile} from '../../../compiler/reference-house/current-design/compile.js'
import {readEngineeringEditDocument} from '../../../compiler/reference-house/current-design/engineering-edit.js'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from '../../../compiler/reference-house/current-design/assemblies/study-lighting.js'
import {admitFirstLightingLiningChoice} from '../../../compiler/reference-house/current-design/assemblies/first-lighting-lining-choice.js'
import {prepareFirstLightingLiningContext} from '../../../compiler/reference-house/current-design/assemblies/first-lighting-lining-context.js'
import {drawFirstLightingLining} from '../../../compiler/reference-house/current-design/assemblies/first-lighting-lining-view.js'
const methods=['compiler/reference-house/current-design/assemblies/first-lighting-lining-choice.ts','compiler/reference-house/current-design/assemblies/first-lighting-lining-context.ts','compiler/reference-house/current-design/assemblies/first-lighting-lining-case.ts','compiler/reference-house/current-design/assemblies/first-lighting-lining.ts','compiler/reference-house/current-design/assemblies/first-lighting-lining-view.ts','compiler/reference-house/current-design/assemblies/first-lighting-whole-cut.ts','compiler/reference-house/current-design/assemblies/study-cable-installation.ts','project/had/studies/incoming-water-geometry.mjs','project/had/studies/service-interface-geometry.mjs','project/ias/studies/first-lighting-lining.ts','project/ias/studies/first-lighting-lining-inputs.json']
const identity=()=>Object.fromEntries(methods.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')])),methodBefore=identity()
const d=readEngineeringEditDocument(JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8'))),components=readLightingComponents(),q=components.circuitDesign.installation,s=components.circuitDesign
const kit=await prepareCurrentDesignCompile(d.design).studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit!},d.stages.distributedFloor),b=lightingBasis(resolveCurrentDesign(d.design),kit)
const lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting!},b,components),ins=lighting.circuit.installation,h=lighting.construction.localHomeRunComparison
if(!ins.sourceSupported)throw Error('IAS_LINING_REQUIRES_CURRENT_LOCAL_FAMILY')
const ctx=prepareFirstLightingLiningContext(b,lighting,components),{f,cuts,baseline}=ctx
const c=admitFirstLightingLiningChoice(JSON.parse(readFileSync('project/ias/studies/first-lighting-lining-inputs.json','utf8')))
if(!c)throw Error('The owning lining study requires its explicit non-null reference profile')
const nominal=ctx.compare(c),narrow=ctx.compare({...c,roomMouthClearDiameterMm:14}),oversize=ctx.compare(c,{...q,sleeveOuterMm:20})
const outsideSleeve=baseline.phases.every(p=>p.failures.every(id=>id==='wall/'+c.wallId)),source={savedDocument:'project/ccr/studies/working-house-comparison.json',savedDocumentDigest:sha256SemanticFingerprint(d),currentLightingSource:lighting.source,methodSHA256:methodBefore}
const result={schema:'ias-first-lighting-lining-development/1',source,choice:c,originalStraightControl:{designDigest:baseline.designDigest,phaseCount:baseline.phaseCount,failedPhases:baseline.phases.filter(p=>p.failures.length).length,failures:[...new Set(baseline.phases.flatMap(p=>p.failures))]},unchanged:{physicalCutLengthsMm:cuts,rawSiblingDigest:baseline.rawSiblingDigest,crewDigest:baseline.crewDigest,entryMm:f.entryMm,inletAndPortGeometryChanged:false,wholeCutOutsideSleeveClear:outsideSleeve},nominal,narrowMouthControl:narrow,oversizeCoreBodyControl:oversize,necessaryCombinedGeometry:outsideSleeve&&nominal.necessaryGeometry,acceptance:'Explicit unadopted geometry only; no supplied fabrication/support, seal/fire/air/acoustic, material, own-cable self-contact, installed or owner acceptance.'}
if(JSON.stringify(methodBefore)!==JSON.stringify(identity()))throw Error('First-lighting lining method changed during computation')
const output='project/ias/studies/first-lighting-lining.results.json',bytes=JSON.stringify(result,null,2)+'\n'
const svg=drawFirstLightingLining(nominal,f,s.bendRadiusMm,c),view='project/ias/studies/first-lighting-lining.svg'
if(process.argv.includes('--write')){writeFileSync(output,bytes);writeFileSync(view,svg)}
else if(process.argv.includes('--check')&&(readFileSync(output,'utf8')!==bytes||readFileSync(view,'utf8')!==svg))throw Error('Stale source-bound first-lighting lining comparison')
console.log(JSON.stringify({necessaryCombinedGeometry:result.necessaryCombinedGeometry,minimumCableReserveMm:nominal.minimumCableReserveMm,coreBodyReserveMm:nominal.profile.coreBodyToBoreReserveMm,minimumBodyReserveMm:Math.min(...nominal.hardware.map(v=>v.minimumRetained.reserveMm)),minimumRawReserveMm:Math.min(...nominal.hardware.map(v=>v.rawSocketReserveMm)),hand:nominal.handProjection,narrowPass:narrow.necessaryGeometry,oversizePass:oversize.necessaryGeometry}))
