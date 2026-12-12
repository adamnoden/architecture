/** Negative/conditional development, read from the current saved house. */
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {prepareCurrentDesignCompile} from '../../../compiler/reference-house/current-design/compile.js'
import {readEngineeringEditDocument} from '../../../compiler/reference-house/current-design/engineering-edit.js'
import {lightingBasis,readLightingComponents,deriveStudyLighting} from '../../../compiler/reference-house/current-design/assemblies/study-lighting.js'
import {staticBodies} from '../../../compiler/reference-house/current-design/assemblies/study-cable-installation.js'
import {deriveFirstLightingWholeCut} from '../../../compiler/reference-house/current-design/assemblies/first-lighting-whole-cut.js'
const methods=['compiler/reference-house/current-design/assemblies/first-lighting-whole-cut.ts','compiler/reference-house/current-design/assemblies/study-cable-installation.ts','project/had/studies/incoming-water-geometry.mjs','project/had/studies/service-interface-geometry.mjs','project/ias/studies/first-lighting-whole-cut.ts']
const methodIdentity=()=>Object.fromEntries(methods.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]))
const methodBefore=methodIdentity()
const document=readEngineeringEditDocument(JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8')))
const kit=await prepareCurrentDesignCompile(document.design).studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...document.stages.studyRoomKit!},document.stages.distributedFloor)
const basis=lightingBasis(resolveCurrentDesign(document.design),kit),components=readLightingComponents(),lighting=deriveStudyLighting({schema:'ias-study-lighting-case/1',units:'mm',...document.stages.studyLighting!},basis,components)
const q=components.circuitDesign.installation,h=lighting.construction.localHomeRunComparison
const installation=lighting.circuit.installation
if(!installation.sourceSupported)throw Error('First-lighting transfer requires the current supported local family')
const obstacles=[...staticBodies(h,h.bayPlanMm[3]!+basis.room.generalDepthMm,q.releasedFrontIndices,q.carrierReleased),...basis.electrical.furnitureSolids.map(v=>({id:v.id,box:v.box})),...(h.saddle?[{id:h.saddle.id,box:h.saddle.bodyBox},{id:h.saddle.id+'/receiver',box:h.saddle.receiverBox}]:[]),...installation.rests.map(r=>({id:'rest/'+r.id,box:[r.box[0]!,r.box[1]!,0,r.box[2]!-r.box[0]!,r.box[3]!-r.box[1]!,basis.room.ceilingZMm]})),...lighting.construction.fixedRails.map(r=>({id:r.id,box:[r.xMm[0]!,lighting.construction.coreFaceYMm-r.depthMm[1]!,r.zMm[0]!,r.xMm[1]!-r.xMm[0]!,r.depthMm[1]!-r.depthMm[0]!,r.zMm[1]!-r.zMm[0]!]}))]
const crew=installation.firstLightingOperation.crew,cuts=lighting.circuit.feeders.map(f=>f.lengthMm+2*components.circuitDesign.tailOrderAllowanceMm)
const result=deriveFirstLightingWholeCut(basis,lighting.circuit.feeders,components.circuitDesign,q,obstacles,crew,cuts)
// Transfer-only trial. This does not move actual boxes or adopt new ports.
const moved=lighting.circuit.feeders.map((f,i)=>i===0?f:{...f,entryMm:f.entryMm.map((v,k)=>k===1?v-40:v),verticesMm:f.verticesMm.map((p,i)=>i>=f.verticesMm.length-4?p.map((v,k)=>k===1?v-40:v):p),lengthMm:f.lengthMm+40,pathMm:[]})
const trial=deriveFirstLightingWholeCut(basis,moved,components.circuitDesign,q,obstacles,crew,cuts)
if(JSON.stringify(methodBefore)!==JSON.stringify(methodIdentity()))throw Error('First-lighting method changed during computation')
const artifact={...result,source:{scope:components.circuitDesign.installation.installedFeed?'Legacy D0 distributed-bow control; current source-owned installed feed is separately derived and checked.':'Original pre-selection distributed-bow comparison.',savedDocument:'project/ccr/studies/working-house-comparison.json',savedDocumentDigest:sha256SemanticFingerprint(document),currentLightingSource:lighting.source,methodSHA256:methodBefore},inletNormalTrial:{scope:'Unadopted40mm roomward lighting-inlet recipe only; boxes, ports and other house choices are unchanged and not approved by this trial.',result:trial}}
const output='project/ias/studies/first-lighting-whole-cut.results.json'
if(process.argv.includes('--write'))writeFileSync(output,JSON.stringify(artifact,null,2)+'\n')
else if(process.argv.includes('--check')&&readFileSync(output,'utf8')!==JSON.stringify(artifact,null,2)+'\n')throw Error('Stale first-lighting whole-cut development')
console.log(JSON.stringify({status:result.status,phaseCount:result.phaseCount,failedPhases:result.phases.filter(p=>p.failures.length).length,maximumAnalyticResidualMm:Math.max(...result.phases.map(p=>Math.abs(p.analyticCutResidualMm))),failures:[...new Set(result.phases.flatMap(p=>p.failures))]}))
