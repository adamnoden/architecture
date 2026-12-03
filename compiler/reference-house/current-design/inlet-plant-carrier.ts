/** Shared current-source native adapter; optional comparison, never an adopted receiver. */
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {sha256SemanticFingerprint} from '../../core/identity.js'
import {fixedInletReceiverFacts} from './inlet-fixed-receiver.js'
import {makePlantSupportRequest,type ReceiverWall} from '../../../project/had/studies/inlet-plant-support-input.js'
import {checkPlantCarrierGeometry,drawPlantCarriers} from '../../../project/had/studies/plant-carrier-geometry.js'
import type {CurrentDesignResolution} from './resolve.js'
import {readBoundOccupiedServices} from './occupied-services.js'
import {readInletSourceEnvelopeCase,runInletSourceEnvelopeCase} from './inlet-source-envelope.js'
import type {runGroundSectionCase} from './structural-ground.js'
import type {runHouseVerticalProfileCase} from './house-vertical-profile.js'
import {admitPlantCarrierChoice} from './inlet-plant-carrier-choice.js'
import {runGWallJointDevelopment} from './inlet-plant-G-wall-joint.js'
const root=new URL('../../../',import.meta.url)
export const plantCarrierMethodPaths=['compiler/reference-house/current-design/inlet-plant-carrier.ts','compiler/reference-house/current-design/inlet-plant-carrier-choice.ts','project/had/studies/inlet-plant-carriers.ts','project/had/studies/plant_carrier_comparison.py','project/had/studies/plant-carrier-geometry.ts',
  'project/had/studies/inlet-plant-supports.ts','compiler/core/identity.ts','project/had/studies/inlet-plant-support-input.ts','project/had/studies/inlet_plant_supports.py','project/had/studies/tube_route_condensation.py','project/had/studies/tube_route_motion.py',
  'project/had/studies/service-interface-geometry.mjs','project/str/studies/joined_successor_kernel.py','project/str/studies/structural-linear.py',
  'compiler/reference-house/current-design/inlet-fixed-receiver.ts',
  'compiler/reference-house/current-design/inlet-plant-G-wall-joint-choice.ts','compiler/reference-house/current-design/inlet-plant-G-wall-joint.ts',
  'project/had/studies/plant_G_wall_joint.py','compiler/reference-house/current-design/inlet-cabinet-copper.ts']
export function makeCurrentPlantCarrierRequest(branch:any,wall:ReceiverWall,model:any,floor:any,supportChoice:unknown,carrierChoice:unknown){
 const payload={schema:'had-plant-carrier-request/1',pipeRequest:makePlantSupportRequest(branch,wall,supportChoice),
  reference:{wall,sections:model.sections,roomPlanMm:branch.roomPlanMm,referenceValve:branch.referenceValve,
   floorFields:floor.floor_fields.map((f:any)=>({id:f.id,rectangle:f.rectangle})),
   paths:branch.paths.map((p:any)=>({id:p.id,removable:p.removable,radiusMm:p.radiusMm,points:p.points,corners:p.corners})),
   obstacles:branch.obstacles,goods:branch.goods,cylinder:branch.resolvedInput.cylindricalStore,settingsEachMm:branch.resolvedInput.envelope.settingsEachMm},
  choice:admitPlantCarrierChoice(carrierChoice),
  steelLaw:{elasticModulusMpa:fixedInletReceiverFacts.steel.elasticModulusMpa,poissonRatio:.3,shearAreaFactor:.5,densityKgM3:fixedInletReceiverFacts.steel.densityKgM3,
   scope:'Existing bare-stainless receiver E/density reference; authored nu.3 from the shared service-frame law. Sharp-corner authored RHS sections; half-area/two-wall shear reference; actual stock, joints and certificates unqualified.'}}
 return {...payload,source:{receiverGeometrySemanticSha256:sha256SemanticFingerprint(floor),currentBranch:payload.pipeRequest.source,mechanicsInputDigest:sha256SemanticFingerprint(payload),
  methodFingerprints:Object.fromEntries(plantCarrierMethodPaths.map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex')])),
  receiverReference:`Occupied RC floor top${model.sections.firstFloorRC.top}/soffit${model.sections.firstFloorRC.bottom} reference, explicitly unadopted; no floor stiffness or rated anchor is supplied. Optional steel/precast remains a separate receiver case.`}}
}
export function runPlantCarrierCase(request:ReturnType<typeof makeCurrentPlantCarrierRequest>){
 const choice=admitPlantCarrierChoice(request.choice)
 const {source,...mechanics}=request
 if(Object.keys(source.methodFingerprints).sort().join(',')!==[...plantCarrierMethodPaths].sort().join(','))throw Error('Missing finite carrier method binding')
 if(source.mechanicsInputDigest!==sha256SemanticFingerprint(mechanics))throw Error('Stale finite carrier mechanics request')
 for(const [path,digest] of Object.entries(source.methodFingerprints))if(createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex')!==digest)throw Error('Stale finite carrier method: '+path)
 // Version3 is a conditional component comparison driven by the SAME explicit
 // seized finite-carrier reference. Its new hardware/stiffness is not silently
 // injected into, or represented as having been solved by, the native carrier.
 const nativeMechanics=choice.schema==='had-plant-carrier-choice/3'?{...mechanics,choice:admitPlantCarrierChoice(Object.fromEntries(Object.entries({...choice,schema:'had-plant-carrier-choice/2'}).filter(([key])=>key!=='wallJoint')))}:mechanics
 const nativeRequest=choice.schema==='had-plant-carrier-choice/3'?{...nativeMechanics,source:{...source,mechanicsInputDigest:sha256SemanticFingerprint(nativeMechanics)}}:request
 const native=JSON.parse(execFileSync('python',['-B',fileURLToPath(new URL('project/had/studies/plant_carrier_comparison.py',root))],{input:JSON.stringify(nativeRequest),encoding:'utf8',maxBuffer:8*1024*1024}))
 const result=choice.schema==='had-plant-carrier-choice/3'?{...native,choice,source,nativeCarrierReference:{choice:native.choice,source:native.source},wallJointDevelopment:runGWallJointDevelopment(request,native)}:native
 const geometryCheck=checkPlantCarrierGeometry(request,result)
 const comparison={...result,geometryCheck,integration:{state:'source-bound-finite-carrier-comparison',savedHouseStage:true,publicCompilerCase:true,
  debt:'Actual carrier/collar/anchor/weld/bolt and release design remains unqualified. Independent signed copper-chord thermal collar/terminal force bounds are computed for this finite carrier; reference anchor-core wrench bounds are computed separately by component with attained force/moment witnesses; actual anchor resistance/movement, guide seizure, steel thermal movement and operating combinations remain unqualified.'}}
 return comparison
}

const carrierInputPaths=['project/had/studies/inlet-plant-carrier-choice.json','project/had/studies/inlet-plant-support-inputs.json','project/str/studies/open-loggia-support.json','project/had/studies/inlet-plant-G-wall-joint-choice.json'] as const
function currentBinding(resolved:CurrentDesignResolution){
 const family=resolved.disciplineBindings.find(f=>f.id==='had-fixed-inlet-arrangement')
 if(!family||resolved.design.source.kind!=='georgian-layout-revision')throw Error('Current Plant carrier requires the admitted current HAD source')
 const identities:Record<string,string>={},data:Record<string,any>={}
 for(const path of [...new Set([...carrierInputPaths,...plantCarrierMethodPaths])]){
  const bytes=readFileSync(new URL(path,root)),hash=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  if(family.identities[path]!==hash)throw Error('Stale or missing current Plant carrier binding: '+path)
  identities[path]=hash
  if((carrierInputPaths as readonly string[]).includes(path))data[path]=JSON.parse(bytes.toString('utf8'))
 }
 const occupied=readBoundOccupiedServices(resolved)
 return{identities,data,occupied,planDigest:sha256SemanticFingerprint(resolved.design),bindingDigest:sha256SemanticFingerprint({identities,occupied:occupied.binding.digest})}
}
export function readCurrentPlantCarrierCase(resolved:CurrentDesignResolution){
 const b=currentBinding(resolved)
 return{schema:'had-current-plant-carrier-case/1' as const,planDigest:b.planDigest,bindingDigest:b.bindingDigest,choice:admitPlantCarrierChoice(b.data[carrierInputPaths[0]])}
}
/** Recompute the same saved inlet request before deriving receiver geometry. No result receipt is accepted as input. */
export function runCurrentPlantCarrierCase(resolved:CurrentDesignResolution,input:unknown,inletCase?:unknown,ground?:ReturnType<typeof runGroundSectionCase>,profile?:ReturnType<typeof runHouseVerticalProfileCase>){
 const b=currentBinding(resolved)
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='bindingDigest,choice,planDigest,schema')throw Error('Versioned current Plant carrier case required')
 const q=input as ReturnType<typeof readCurrentPlantCarrierCase>
 if(q.schema!=='had-current-plant-carrier-case/1'||q.planDigest!==b.planDigest||q.bindingDigest!==b.bindingDigest)throw Error('Stale current Plant carrier source/design/method')
 const sourceCase=inletCase??readInletSourceEnvelopeCase(resolved).sourceEnvelope,source=runInletSourceEnvelopeCase(resolved,sourceCase,ground,profile),branch=source.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
 if(!branch)throw Error('PLANT_CARRIER/current-connected-branch-required')
 const model=b.occupied.house.model as any,walls=model.groundWalls.filter((w:any)=>w.id==='plant-intermediate-arch')
 if(walls.length!==1)throw Error('PLANT_CARRIER/actual-receiver-wall-required')
 const request=makeCurrentPlantCarrierRequest(branch,walls[0],model,b.data[carrierInputPaths[2]],b.data[carrierInputPaths[1]],admitPlantCarrierChoice(q.choice)),result=runPlantCarrierCase(request)
 return{...result,reviewSvg:drawPlantCarriers(request,result),currentSource:{planDigest:b.planDigest,bindingDigest:b.bindingDigest,inletCaseDigest:sha256SemanticFingerprint(sourceCase),branchBindingDigest:branch.sourceBindingDigest,receiverReference:request.source.receiverReference,coordinateDatum:'occupied-local-FFL' as const,groundTranslationMm:ground?.native.levelsMm.ffl??0,identities:b.identities},
  evidence:{state:'unadopted-RC-receiver-comparison' as const,selectedHouseAdmitted:false as const,steelPrecastReceiverAdmitted:false as const,installedAcceptance:false as const}}
}
