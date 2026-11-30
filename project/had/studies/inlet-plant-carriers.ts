/** Prospective finite receivers; the current three-guide rejection remains separate. */
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {fixedInletReceiverFacts} from '../../../compiler/reference-house/current-design/inlet-fixed-receiver.js'
import {readPlantSupportStudyInputs} from './inlet-plant-supports.js'
import {makePlantSupportRequest} from './inlet-plant-support-input.js'
import {checkPlantCarrierGeometry,drawPlantCarriers} from './plant-carrier-geometry.js'
const root=new URL('../../../',import.meta.url)
const methods=['project/had/studies/inlet-plant-carriers.ts','project/had/studies/plant_carrier_comparison.py','project/had/studies/plant-carrier-geometry.ts',
  'project/had/studies/inlet-plant-supports.ts','compiler/core/identity.ts','project/had/studies/inlet-plant-support-input.ts','project/had/studies/inlet_plant_supports.py','project/had/studies/tube_route_condensation.py','project/had/studies/tube_route_motion.py',
  'project/had/studies/service-interface-geometry.mjs','project/str/studies/joined_successor_kernel.py','project/str/studies/structural-linear.py',
  'compiler/reference-house/current-design/inlet-fixed-receiver.ts']
export function readPlantCarrierRequest(){
 const {branch,wall,choice}=readPlantSupportStudyInputs(),model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model as any
 const floor=JSON.parse(readFileSync(new URL('project/str/studies/open-loggia-support.json',root),'utf8'))
 const payload={schema:'had-plant-carrier-request/1',pipeRequest:makePlantSupportRequest(branch,wall,choice),
  reference:{wall,sections:model.sections,roomPlanMm:branch.roomPlanMm,referenceValve:branch.referenceValve,
   floorFields:floor.floor_fields.map((f:any)=>({id:f.id,rectangle:f.rectangle})),
   paths:branch.paths.map(p=>({id:p.id,removable:p.removable,radiusMm:p.radiusMm,points:p.points,corners:p.corners})),
   obstacles:branch.obstacles,goods:branch.goods,cylinder:branch.resolvedInput.cylindricalStore,settingsEachMm:branch.resolvedInput.envelope.settingsEachMm},
  choice:JSON.parse(readFileSync(new URL('inlet-plant-carrier-choice.json',import.meta.url),'utf8')),
  steelLaw:{elasticModulusMpa:fixedInletReceiverFacts.steel.elasticModulusMpa,poissonRatio:.3,shearAreaFactor:.5,densityKgM3:fixedInletReceiverFacts.steel.densityKgM3,
   scope:'Existing bare-stainless receiver E/density reference; authored nu.3 from the shared service-frame law. Sharp-corner authored RHS sections; half-area/two-wall shear reference; actual stock, joints and certificates unqualified.'}}

 return {...payload,source:{receiverGeometrySourceSha256:createHash('sha256').update(readFileSync(new URL('project/str/studies/open-loggia-support.json',root))).digest('hex'),currentBranch:payload.pipeRequest.source,mechanicsInputDigest:sha256SemanticFingerprint(payload),
  methodFingerprints:Object.fromEntries(methods.map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex')])),
  receiverReference:`Occupied RC floor top${model.sections.firstFloorRC.top}/soffit${model.sections.firstFloorRC.bottom} reference, explicitly unadopted; no floor stiffness or rated anchor is supplied. Optional steel/precast remains a separate receiver case.`}}
}
export function runPlantCarrierCase(request:ReturnType<typeof readPlantCarrierRequest>){
 const {source,...mechanics}=request
 if(Object.keys(source.methodFingerprints).sort().join(',')!==[...methods].sort().join(','))throw Error('Missing finite carrier method binding')
 if(source.mechanicsInputDigest!==sha256SemanticFingerprint(mechanics))throw Error('Stale finite carrier mechanics request')
 for(const [path,digest] of Object.entries(source.methodFingerprints))if(createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex')!==digest)throw Error('Stale finite carrier method: '+path)
 const result=JSON.parse(execFileSync('python',['-B',fileURLToPath(new URL('plant_carrier_comparison.py',import.meta.url))],{input:JSON.stringify(request),encoding:'utf8',maxBuffer:8*1024*1024}))
 return {...result,geometryCheck:checkPlantCarrierGeometry(request,result),integration:{state:'prospective-local-carrier-comparison',savedHouseStage:false,publicCompilerCase:false,
  debt:'Actual carrier/collar/anchor/weld/bolt and release design remains unqualified. Before recurring house use, admit the authored case and full method/source closure through the shared saved model and public CLI. Independent signed copper-chord thermal collar/terminal force bounds are computed for this finite carrier; anchor thermal envelopes, guide seizure, steel thermal movement and actual operating combinations remain unqualified.'}}
}
export function producePlantCarrierCase(check=false){
 const request=readPlantCarrierRequest(),result=runPlantCarrierCase(request),output=JSON.stringify(result,null,2)+'\n',drawing=drawPlantCarriers(request,result)
 for(const [name,body] of [['inlet-plant-carriers.results.json',output],['inlet-plant-carriers.svg',drawing]] as const){const path=new URL(name,import.meta.url);if(check){if(readFileSync(path,'utf8')!==body)throw Error('Stale finite Plant carrier '+name)}else writeFileSync(path,body)}
 console.log(JSON.stringify({knownCarrierStockKg:result.knownRhsAndPlateMassKg,cases:Object.fromEntries(Object.entries(result.cases).map(([k,v]:[string,any])=>[k,{continuousBoundMm:v.continuousTranslationUpperBoundMm,entryMarginMm:v.fixedBoreMarginMm}])),geometry:result.geometryCheck.summary}))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])producePlantCarrierCase(process.argv.includes('--check'))
