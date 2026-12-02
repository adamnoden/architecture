/** Owning local exploration, deliberately not a saved-house admission path. */
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {readInletSourceEnvelopeCase,runInletSourceEnvelopeCase} from '../../../compiler/reference-house/current-design/inlet-source-envelope.js'
import {makePlantSupportRequest,type ReceiverWall} from './inlet-plant-support-input.js'
export function readPlantSupportStudyInputs(){
 const resolved=readCurrentDesignResolution(),source=runInletSourceEnvelopeCase(resolved,readInletSourceEnvelopeCase(resolved).sourceEnvelope)
 const branch=source.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison
 if(!branch)throw Error('No supported current Plant branch; historical geometry is not substituted')
 const walls=(readBoundOccupiedServices(resolved).house.model as unknown as {groundWalls:ReceiverWall[]}).groundWalls
 const matches=walls.filter(w=>w.id==='plant-intermediate-arch');if(matches.length!==1)throw Error('Actual Plant receiver wall is absent or ambiguous')
 return {branch,wall:matches[0],choice:JSON.parse(readFileSync(new URL('inlet-plant-support-inputs.json',import.meta.url),'utf8')) as unknown}
}
export function readPlantSupportStudyRequest(){
 const {branch,wall,choice}=readPlantSupportStudyInputs();return makePlantSupportRequest(branch,wall,choice)
}
export function runPlantSupportStudy(request:ReturnType<typeof readPlantSupportStudyRequest>){
 return JSON.parse(execFileSync('python',['-B',fileURLToPath(new URL('inlet_plant_supports.py',import.meta.url))],{input:JSON.stringify(request),encoding:'utf8',maxBuffer:8*1024*1024}))
}
export function producePlantSupportStudy(check=false){
 const request=readPlantSupportStudyRequest(),result=runPlantSupportStudy(request)
 const receipt={...result,integration:{state:'local-engineering-exploration',savedHouseStage:false,publicCompilerCase:false,
  debt:'Before this support choice becomes an active house dependency, admit its source-bound authored case, method fingerprints and recomputation through the shared current model and public CLI. No active reaction or closure is changed here.'}}
 const output=JSON.stringify(receipt,null,2)+'\n',path=new URL('inlet-plant-supports.results.json',import.meta.url)
 if(check){if(readFileSync(path,'utf8')!==output)throw Error('Stale source-bound Plant support study')}
 else writeFileSync(path,output)
 console.log(JSON.stringify({members:result.condensedMemberCount,chords:result.representedChordCountAfterSupportSplits,massKg:result.representedTubeAndValveMassKg,closure:result.maximumClosureNOrNm,freeResidual:result.maximumFreeResidualNOrNmm,
  combinedMotion:Object.fromEntries(Object.entries(result.cases).map(([law,value])=>{const f=(value as any).families.combinedUniform;return[law,{retainedMaximumMm:f.maximumRetainedNodeTranslationMm,observedOriginalVertexMaximumMm:f.observedOriginalVertexTranslationMaximumMm,continuousUpperBoundMm:f.continuousRouteTranslationUpperBoundMm,entryFixedBoreMarginMm:f.entryWallCutMotion.remainingFixedBorePositionMarginMm}]}))}))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])producePlantSupportStudy(process.argv.includes('--check'))
