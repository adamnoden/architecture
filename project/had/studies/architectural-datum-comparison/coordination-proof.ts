import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {readGeorgianDesignSnapshot} from '../../../../compiler/reference-house/current-design/georgian-source.js'
const c=prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const q=await c.readSteelPrecastCase()
const root=new URL('../../../../',import.meta.url)
const read=(p:string)=>JSON.parse(readFileSync(new URL(p,root),'utf8'))
const sha=(p:string)=>createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex')
const settingsFiles=['project/str/studies/steel-precast-rear-endplate.json','project/str/studies/steel-precast-upper-envelope-core.json']
const cases=[]
let baseline:any
for(const [j,first,wall] of [[0,3575,3100],[0,3699,3100],[0,3700,3100],[0,3769,3100],[0,3770,3100],[0,3800,3100],[1,3575,3100],[1,3575,2750]]){
 const settings={...read(settingsFiles[j]).settings,caseId:'datum-coordination-'+j+'-'+first+'-'+wall,firstFflMm:first,groundCeilingMm:3100,...(j===1?{upperWallHeightMm:wall}:{})}
 try{
 const r=await c.steelPrecastCase({...q.comparison,settings})
 const out={schema:settings.schema,first,wall,section:r.section,stair:r.stair,diagnostics:r.diagnostics,source:r.source}
 cases.push(out)
 if(j===0&&first===3575)baseline=r
 }catch(e){if(j!==1||wall!==2750)throw e;cases.push({schema:settings.schema,first,wall,refusal:String(e)})}
}
const matFile='project/mat/studies/whole-house-service-baseline.json'
const mat=read(matFile)
const ground=mat.trunks.find((x:any)=>x.id==='ground-front-west')
const upper=mat.trunks.find((x:any)=>x.id==='upper-front-west')
const [width,height]=ground.ordinaryBand
const steelTop=baseline.section.topBearingSteelTopMm
const fire=baseline.settings.fireSideMm
const beams=baseline.beams.filter((x:any)=>['entrance-west','entrance-east','study-north-cap','stair-east-south'].includes(x.id)).map((b:any)=>({id:b.id,a:b.a,b:b.b,section:b.section.id,depth:b.section.depthMm,width:b.section.widthMm,bottom:steelTop-b.section.depthMm,overlap:ground.axisZ+height/2-(steelTop-b.section.depthMm)}))
const crossings=beams.filter((b:any)=>ground.selected3DProfile.some((a:any,i:number,arr:any[])=>{
 const z=arr[i+1];if(!z||a[2]!==ground.axisZ||z[2]!==ground.axisZ)return false
 if(b.a[0]===b.b[0]&&a[1]===z[1])return b.a[0]>=Math.min(a[0],z[0])&&b.a[0]<=Math.max(a[0],z[0])&&a[1]>=Math.min(b.a[1],b.b[1])&&a[1]<=Math.max(b.a[1],b.b[1])
 if(b.a[1]===b.b[1]&&a[0]===z[0])return b.a[1]>=Math.min(a[1],z[1])&&b.a[1]<=Math.max(a[1],z[1])&&a[0]>=Math.min(b.a[0],b.b[0])&&a[0]<=Math.max(b.a[0],b.b[0])
 return false
}))
const deepestStockAxis=Math.min(...beams.map((b:any)=>b.bottom))-fire-25-height/2
const axisMax=Math.min(...crossings.map((b:any)=>b.bottom))-fire-25-height/2
const occupied=read('project/had/studies/water-replan.json').model
const stair=occupied.archOpeningRegister.GROUND.find((a:any)=>a.id==='west-window-2')
const result={schema:'architectural-native-coordination/1',scope:'Existing technical stock and occupied geometry comparison only, not the selected corridor structural compile or physical acceptance',cases,bindings:Object.fromEntries([...settingsFiles,matFile,'project/had/studies/water-replan.json',...Object.keys(baseline.source.files)].map(p=>[p,sha(p)])),mat:{width,height,groundAxis:ground.axisZ,upperAxis:upper.axisZ,groundPath:ground.selected3DProfile,upperPath:upper.selected3DProfile,fire,beams,crossingIds:crossings.map((b:any)=>b.id),deepestStockAxis,axisMax,loweredTrialAxis:Math.floor(axisMax),upperAxisMax:6325-25-height/2},stair:{source:stair,midlanding:3575/2,requiredSill:3575/2+25,deficit:3575/2+25-stair.sill},rcSensitivity:{depth:200,above:80,portalDepth:280,rawCrown:occupied.insulatedPortal.rawCrown+occupied.insulatedPortal.ring,clearance:25,minimumFfl:occupied.insulatedPortal.rawCrown+occupied.insulatedPortal.ring+25+280+200+80}}
const path=new URL('./coordination-native.json',import.meta.url), output=JSON.stringify(result,null,2)+'\n'
if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==output)throw Error('Native coordination evidence changed')}else writeFileSync(path,output)
console.log('Native comparisons',cases.map(x=>[x.schema,x.first,x.wall,'section' in x?x.section?.ordinaryMarginMm:x.refusal]))
