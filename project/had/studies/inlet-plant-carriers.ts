/** Thin producer for the same optional current-source compiler comparison. */
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {readPlantSupportStudyInputs} from './inlet-plant-supports.js'
import {makeCurrentPlantCarrierRequest,runPlantCarrierCase} from '../../../compiler/reference-house/current-design/inlet-plant-carrier.js'
import {drawPlantCarriers} from './plant-carrier-geometry.js'
export {runPlantCarrierCase} from '../../../compiler/reference-house/current-design/inlet-plant-carrier.js'
const root=new URL('../../../',import.meta.url)
export function readPlantCarrierRequest(){
 const {branch,wall,choice}=readPlantSupportStudyInputs(),model=readBoundOccupiedServices(readCurrentDesignResolution()).house.model
 const floor=JSON.parse(readFileSync(new URL('project/str/studies/open-loggia-support.json',root),'utf8'))
 return makeCurrentPlantCarrierRequest(branch,wall,model,floor,choice,JSON.parse(readFileSync(new URL('inlet-plant-carrier-choice.json',import.meta.url),'utf8')))
}
export function producePlantCarrierCase(check=false){
 const request=readPlantCarrierRequest(),result=runPlantCarrierCase(request),output=JSON.stringify(result,null,2)+'\n',drawing=drawPlantCarriers(request,result)
 for(const [name,body] of [['inlet-plant-carriers.results.json',output],['inlet-plant-carriers.svg',drawing]] as const){const path=new URL(name,import.meta.url);if(check){if(readFileSync(path,'utf8')!==body)throw Error('Stale finite Plant carrier '+name)}else writeFileSync(path,body)}
 console.log(JSON.stringify({knownCarrierStockKg:result.knownRhsAndPlateMassKg,cases:Object.fromEntries(Object.entries(result.cases).map(([k,v]:[string,any])=>[k,{continuousBoundMm:v.continuousTranslationUpperBoundMm,entryMarginMm:v.fixedBoreMarginMm}])),geometry:result.geometryCheck.summary}))
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])producePlantCarrierCase(process.argv.includes('--check'))
