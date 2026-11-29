/** Pure, exploratory request adapter. No fixture/receipt reads or active-house adoption. */
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {inletCabinetProductFacts} from '../../../compiler/reference-house/current-design/inlet-cabinet-copper.js'
import type {inletSplitPlantBranch} from '../../../compiler/reference-house/current-design/inlet-split-plant-branch.js'
type Point = readonly [number, number, number]
type Branch = ReturnType<typeof inletSplitPlantBranch>
export type ReceiverWall = {id:string;a:readonly number[];b:readonly number[];structuralCore:readonly number[];holes:readonly (readonly number[])[]}
const keys=(v:unknown,expected:readonly string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...expected].sort().join(',')
const tuple=(v:unknown,n:number):v is number[]=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x))
const length=(a:Point,b:Point)=>Math.hypot(...a.map((v,k)=>b[k]-v))
export function makePlantSupportRequest(branch:Branch,wall:ReceiverWall,choice:unknown){
 if(!keys(choice,['schema','receiverWallId','elasticModulusMpa','poissonRatio','supports','terminalMovementsMmRad'])||choice.schema!=='had-plant-support-choice/1'
  ||typeof choice.elasticModulusMpa!=='number'||!Number.isFinite(choice.elasticModulusMpa)||choice.elasticModulusMpa<110000||choice.elasticModulusMpa>130000
  ||typeof choice.poissonRatio!=='number'||!Number.isFinite(choice.poissonRatio)||choice.poissonRatio<=0||choice.poissonRatio>=.5
  ||!Array.isArray(choice.supports)||choice.supports.length!==3
  ||!keys(choice.terminalMovementsMmRad,['source','store','tree'])||!Object.values(choice.terminalMovementsMmRad).every(v=>tuple(v,6)))throw Error('Explicit Plant support comparison choice required')
 if(branch.schema!=='had-split-plant-branch-result/1'||!branch.geometry.necessaryConnectedBranchGeometryComparison||!branch.sourceBindingDigest)throw Error('A freshly resolved connected current Plant branch is required')
 if(choice.receiverWallId!==wall.id||wall.id!=='plant-intermediate-arch'||!tuple(wall.a,2)||!tuple(wall.b,2)||wall.a[1]!==wall.b[1]
  ||!tuple(wall.structuralCore,2)||wall.structuralCore[1]<=wall.structuralCore[0]||wall.a[1]!== (wall.structuralCore[0]+wall.structuralCore[1])/2
  ||!Array.isArray(wall.holes)||wall.holes.some(h=>!tuple(h,2)||h[1]<=h[0]))throw Error('Actual horizontal Plant receiver wall/core/hole source required')
 const paths=branch.paths.map(p=>{
  const pointsMm=p.formedGeometry?.path??p.points
  const stock=p.stock.reduce((n,s)=>n+s.referenceCopperKg+s.referenceWaterKg+s.referenceJacketKg+s.referenceInsulationKg,0)
  if(!Number.isFinite(stock)||stock<=0||!Number.isFinite(p.centrelineLengthMm)||p.centrelineLengthMm<=0)throw Error('Current path stock reference required')
  return{id:p.id,pointsMm,chordMassKg:pointsMm.slice(1).map((b,k)=>length(pointsMm[k],b)*stock/p.centrelineLengthMm)}
 })
 const supports=choice.supports.map(s=>{
  if(!keys(s,['id','pathId','stationAxis','stationMm','axes'])||!['F','G','H'].includes(s.id as string)||typeof s.pathId!=='string'
   ||!Number.isInteger(s.stationAxis)||!([0,1,2] as unknown[]).includes(s.stationAxis)||typeof s.stationMm!=='number'||!Number.isFinite(s.stationMm)
   ||!Array.isArray(s.axes)||s.axes.some(a=>!Number.isInteger(a)||![0,1,2].includes(a))||new Set(s.axes).size!==s.axes.length)throw Error('Named support/path/station and explicit free rotations required')
  const p=paths.find(p=>p.id===s.pathId);if(!p)throw Error('Support path is absent from current branch')
  const axis=s.stationAxis as number,station=s.stationMm,found:Point[]=[]
  for(let k=1;k<p.pointsMm.length;k++){
   const a=p.pointsMm[k-1],b=p.pointsMm[k],d=b[axis]-a[axis]
   if(Math.abs(d)<1e-10){if(Math.abs(station-a[axis])<1e-9)throw Error('Support station lies along an ambiguous constant-axis chord');continue}
   const t=(station-a[axis])/d
   if(t>=-1e-10&&t<=1+1e-10){const q=a.map((v,j)=>v+t*(b[j]-v)) as unknown as Point;if(!found.some(x=>length(x,q)<1e-7))found.push(q)}
  }
  if(found.length!==1)throw Error('Support station must identify exactly one current route point')
  const pointMm=found[0],x=pointMm[0]
  if(x<=Math.min(wall.a[0],wall.b[0])||x>=Math.max(wall.a[0],wall.b[0])||wall.holes.some(h=>x>=h[0]&&x<=h[1]))throw Error('Support receiver lies outside a solid source wall pier')
  return{id:s.id as string,pointMm,axes:s.axes as number[],receiverPointMm:[x,wall.a[1],pointMm[2]]}
 })
 if(new Set(supports.map(s=>s.id)).size!==3)throw Error('Distinct F/G/H support choices required')
 const connection=(id:string)=>{const rows=branch.connections.filter(c=>c.id===id);if(rows.length!==1)throw Error('Missing or ambiguous actual Plant port: '+id);return rows[0].pointMm}
 const facts=inletCabinetProductFacts.pipe,D=facts.outerDiameterMm,d=D-2*facts.nominalWallMm,A=Math.PI*(D**2-d**2)/4,I=Math.PI*(D**4-d**4)/64
 const bore=facts.maximumOuterDiameterIncludingOvalityMm-2*facts.minimumWallMm,E=choice.elasticModulusMpa,nu=choice.poissonRatio
 const request={schema:'had-plant-support-request/2',source:{branchBindingDigest:branch.sourceBindingDigest,branchId:branch.id,
   branchGeometryDigest:sha256SemanticFingerprint({paths:branch.paths,connections:branch.connections,valve:branch.referenceValve}),
   receiverWallDigest:sha256SemanticFingerprint(wall),choiceDigest:sha256SemanticFingerprint(choice),
   referenceVirtualStraightStockAndValveKg:branch.referenceStraightStockKg+branch.knownValveKg,
   massScope:'Source per-path adverse straight-stock line densities integrated over actual formed chords; known valve mass at its reference axis. Formed total differs from virtual-corner stock. Fittings, actual centroid, terminal wrapper and supports are excluded.',
   mechanicsScope:'Nominal copper Euler-Bernoulli/chord law; fixed corners treated as rigid joints, real formed chords retained. Actual elbow/tee/valve compliance, ovality, stress intensification and pressure-hoop/Poisson coupling excluded.',
   receiverScope:'Candidate points on the actual solid pier/core axis. Bracket bodies, anchors, collar grip, sliding travel and receiver capacity remain unqualified.'},paths,supports,
  valve:{pointMm:branch.referenceValve.axisMm,portPointsMm:[connection('valve-in'),connection('valve-out')],knownKg:branch.knownValveKg},
  terminals:{source:connection('source-entry'),store:connection('factory-port'),tree:connection('tree-interface')},
  entryWallCut:{id:branch.id+'/source-inner-cut',pointMm:branch.choice.insideEntryMm,
   radialPositionReserveMm:branch.geometry.ingressBoreAfterTwoIndependentSettingsMm},
  pipe:{areaMm2:A,inertiaMm4:I,torsionMm4:2*I,elasticModulusMpa:E,shearModulusMpa:E/(2*(1+nu)),alphaPerK:facts.expansionMmMK/1000},
  pressureEndForceN:branch.resolvedInput.operating.maximumGaugeBar*.1*Math.PI*bore**2/4,
  temperatureExcursionK:branch.resolvedInput.operating.temperatureChangeK,terminalMovementsMmRad:choice.terminalMovementsMmRad}
 const {source,...mechanics}=request
 return {...request,source:{...source,mechanicsInputDigest:sha256SemanticFingerprint(mechanics)}}
}
