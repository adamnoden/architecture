/** One bounded MI installation comparison. No installer, human or material simulator. */
import {finiteBends} from '../../../../project/had/studies/incoming-water-geometry.mjs'
import {segmentBoxDistance,segmentDistance} from '../../../../project/had/studies/service-interface-geometry.mjs'
import {sha256SemanticFingerprint} from '../../../core/identity.js'
import type {LightingBasis} from './study-lighting.js'
import type {deriveLightingCornerDetail} from './study-lighting-corner.js'
type P=readonly number[]
type H=ReturnType<typeof deriveLightingCornerDetail>['localHomeRunComparison']
type Feeder={way:string;verticesMm:readonly P[];pathMm:readonly P[];lengthMm:number;entryMm:P;sourceInterfaceMm:P;chordErrorMm:number;cable:{diameterMm:number;kgKm:number};wallCrossings:readonly{wallId:string;centreMm:P;boreDiameterMm:number;coreNormalRangeMm:P}[]}
export interface StudyCableInstallationDesign{
 readonly schema:'ias-study-cable-installation/1';readonly roomwardMm:number;readonly phaseStepMm:number;readonly spatialStepMm:number;readonly rawCuEndLiftMm:number;readonly rawCuWorkOffsetXMm:number
 readonly coilRadiusMm:number;readonly coilPitchMm:number;readonly coilTurns:number;readonly coilFootprintMm:number;readonly coilStackMm:number
 readonly sleeveOuterMm:number;readonly sleeveWallMm:number;readonly mouthClearMm:number;readonly capOuterMm:number;readonly capLengthMm:number;readonly guideEccentricityMm:number;readonly guideRadialClearanceMm:number
 readonly glandBareClearRequirementMm:number;readonly releasedFrontIndices:readonly number[];readonly carrierReleased:boolean
 readonly carrierParkXYXYMm:P;readonly rawCoilCentresXYMm:readonly P[];readonly accessoryRestXYXYMm:P
 readonly upperOperatorXYMm:P;readonly lowOperatorXYMm:P;readonly upperShoulderMm:number;readonly lowShoulderMm:number;readonly platformFootprintMm:number;readonly platformDeckMm:number;readonly standingBodyHeightMm:number;readonly reachMm:number
 readonly hands:{readonly lowerFingerSizeMm:P;readonly lowerPalmSizeMm:P;readonly upperFingerSizeMm:P;readonly upperPalmSizeMm:P;readonly seatFingerSizeMm:P;readonly seatPalmSizeMm:P;readonly lowerContactFromPortMm:number;readonly upperContactBeforeRiserMm:number;readonly upperVerticalBelowHighMm:number;readonly seatContactZMm:number;readonly lowerPalmRearOfWireMm:number;readonly seatPalmRearOfWireMm:number}
 readonly rawPark:{readonly laneScale:number;readonly prefixRadiusMm:number;readonly afterWCWallMm:number;readonly eastOfStudyReturnMm:number;readonly pastStudyFaceMm:number;readonly westShiftMm:number;readonly upperRiseMm:number;readonly bowEndYMm:number;readonly turnRadiusMm:number;readonly northTurnYMm:number;readonly northTurnRadiusMm:number;readonly returnFromPortXMm:number;readonly returnYMm:number;readonly slackLoopRadiusMm:number}
 readonly evidence:readonly{url:string;section:string;finding:string}[]
}
const dist=(a:P,b:P)=>Math.hypot(...a.map((x,i)=>x-b[i]!))
const length=(p:readonly P[])=>p.slice(1).reduce((s,v,i)=>s+dist(p[i]!,v),0)
const boxGap=(a:P,b:P)=>Math.hypot(...[0,1,2].map(i=>Math.max(a[i]!-b[i]!-b[i+3]!,b[i]!-a[i]!-a[i+3]!,0)))
const worst=<T extends{reserveMm:number}>(rows:readonly T[])=>rows.length?rows.reduce((a,b)=>a.reserveMm<b.reserveMm?a:b):null
const h3=(t:number)=>t*t*(3-2*t)
function pathBoxBound(path:readonly P[],box:P){
 let d=Infinity
 const at=(p:P)=>Math.hypot(...p.map((v,j)=>Math.max(box[j]!-v,v-box[j]!-box[j+3]!,0)))
 for(let i=1;i<path.length;i++){const a=path[i-1]!,p=path[i]!,step=dist(a,p);d=Math.min(d,step>5?segmentBoxDistance(a,p,box):Math.min(at(a),at(p))-step/2)}
 return d
}
// Composite Simpson integration, independently tested against quadrature. Radius
// closure is bisected on the physical entry-run bound, never a frozen R53 golden.
export function cableBowLength(height:number,offset:number){
 let s=0;const n=256
 for(let i=0;i<=n;i++){const t=i/n;s+=(i===0||i===n?1:i%2?4:2)*Math.hypot(height,6*offset*t*(1-t))}
 return s/(3*n)
}
export function cableEntryBow(topZ:number,entryZ:number,runMm:number,finalRadiusMm:number,offsetMm:number){
 const factor=2-Math.PI/2,excess=(r:number)=>{const H=topZ-entryZ-r;return cableBowLength(H,offsetMm)-H-factor*(r-finalRadiusMm)}
 if(![topZ,entryZ,runMm,finalRadiusMm,offsetMm].every(Number.isFinite)||offsetMm<0||finalRadiusMm<=0||runMm<finalRadiusMm||topZ-entryZ<=runMm)throw TypeError('IAS_CABLE_BOW_DOMAIN')
 if(excess(runMm)>1e-8)return{status:'entry-run-too-short' as const,radiusMm:null,heightMm:null,extraMm:null,closureMm:null,straightMm:null}
 let lo=finalRadiusMm,hi=runMm
 for(let n=0;n<60;n++){const r=(lo+hi)/2;if(excess(r)>0)lo=r;else hi=r}
 const radiusMm=(lo+hi)/2,heightMm=topZ-entryZ-radiusMm,extraMm=cableBowLength(heightMm,offsetMm)-heightMm
 return{status:'closed' as const,radiusMm,heightMm,extraMm,closureMm:extraMm-factor*(radiusMm-finalRadiusMm),straightMm:runMm-radiusMm}
}
function line(out:number[][],a:P,b:P,step:number){const n=Math.max(1,Math.ceil(dist(a,b)/step));for(let i=0;i<=n;i++)out.push(a.map((v,j)=>v+(b[j]!-v)*i/n))}
function arc(out:number[][],centre:P,u:P,v:P,r:number,a:number,z:number,step:number){const n=Math.max(1,Math.ceil(Math.abs(z-a)*r/step));for(let i=0;i<=n;i++){const q=a+(z-a)*i/n;out.push(centre.map((x,j)=>x+r*(u[j]!*Math.cos(q)+v[j]!*Math.sin(q))))}}
/** Fixed X-entry; only the upper straight moves along the Y-normal wall sleeve. */
export function cableStudyPose(f:Feeder,offsetMm:number,finalRadiusMm:number,stepMm:number){
 const p=f.verticesMm,x=p.at(-2)![0]!,xin=p.at(-4)![0]!,y=f.entryMm[1]!,high=p.at(-3)![2]!,entry=f.entryMm[2]!,top=high-finalRadiusMm
 const bow=cableEntryBow(top,entry,x-f.entryMm[0]!,finalRadiusMm,offsetMm)
 if(bow.status!=='closed')return{bow,pathMm:[] as number[][],errorMm:0}
 const R=finalRadiusMm,B=bow.radiusMm!,H=bow.heightMm!,yc=y-offsetMm,path:number[][]=[]
 const face=f.wallCrossings.find(w=>w.wallId==='study-L-north')!.coreNormalRangeMm[1]!
 line(path,[xin,face,high],[xin,yc+R,high],stepMm)
 arc(path,[xin+R,yc+R,high],[1,0,0],[0,1,0],R,Math.PI,1.5*Math.PI,stepMm)
 line(path,[xin+R,yc,high],[x-R,yc,high],stepMm)
 arc(path,[x-R,yc,top],[1,0,0],[0,0,1],R,Math.PI/2,0,stepMm)
 const n=Math.ceil(H/stepMm)
 for(let j=n;j>=0;j--){const t=j/n;path.push([x,y-offsetMm*h3(t),entry+B+H*t])}
 arc(path,[x-B,y,entry+B],[1,0,0],[0,0,1],B,0,-Math.PI/2,stepMm)
 line(path,[x-B,y,entry],f.entryMm,stepMm)
 // Circular sagitta <= ds²/(8R); Hermite second derivative <=6D/H².
 return{bow,pathMm:path,errorMm:stepMm**2/(8*R)+6*offsetMm/H**2*stepMm**2/8}
}
function staticBodies(h:H,coreY:number,released:readonly number[],carrierReleased:boolean){
 const bodies=h.hardLands.map(v=>({...v}))
 if(!carrierReleased)for(const [i,p]of h.carrierStripsXZMm.entries())bodies.push({id:'carrier/'+i,box:[p[0]!,coreY-h.carrierDepthMm[1]!,p[1]!,p[2]!-p[0]!,h.carrierDepthMm[1]!-h.carrierDepthMm[0]!,p[3]!-p[1]!]})
 for(const [i,c]of h.boxes.entries())for(const part of h.caseRenewal[i]!.parts){
  if(part.id==='device-shadow'&&released.includes(i))continue
  const x=(c.xMm[0]!+c.xMm[1]!)/2,z=(c.zMm[0]!+c.zMm[1]!)/2
  bodies.push({id:c.id+'/'+part.id,box:[x-part.width/2,coreY-part.front,z-part.height/2,part.width,part.front-part.rear,part.height]})
 }
 return bodies
}
function rawPrefix(b:LightingBasis,f:Feeder,lift:number,workOffset:number,q:StudyCableInstallationDesign['rawPark'],laneOffsetMm:number){
 const v=f.verticesMm,returnWall=b.electrical.walls.find(w=>w.id==='study-L-return'),wc=b.electrical.walls.find(w=>w.id==='wc-north'),study=b.electrical.walls.find(w=>w.id==='study-L-north')
 if(!returnWall||!wc||!study)throw Error('IAS_RAW_ROUTE_CURRENT_WALL_REQUIRED')
 const high=v[1]![2]!,north=Math.max(wc.a[1]!,wc.b[1]!)+wc.t/2,inside=study.a[1]!-study.t/2
 const vertices=[f.sourceInterfaceMm.map((x,i)=>x+(i===2?lift:0)),v[1]!,v[2]!,v[3]!,[v[3]![0]!,north+q.afterWCWallMm+laneOffsetMm*q.laneScale,high],[returnWall.a[0]!+q.eastOfStudyReturnMm,v[4]![1]!,high],v[5]!,[v[5]![0]!,inside-q.pastStudyFaceMm,high]]
 for(let i=0;i<3;i++)vertices[i]=vertices[i]!.map((v,j)=>v+(j===0?workOffset:0))
 const formed=finiteBends(vertices,q.prefixRadiusMm,.5)
 return{...formed,vertices,insideFaceMm:inside}
}
function parkedSocketTail(f:Feeder,start:P,step:number,q:StudyCableInstallationDesign['rawPark']){
 const out:number[][]=[],y=f.entryMm[1]!,z=f.entryMm[2]!,sx=start[0]!-q.westShiftMm,high=start[2]!+q.upperRiseMm,H=start[1]!-q.bowEndYMm,T=q.turnRadiusMm,X=f.entryMm[0]!+q.returnFromPortXMm
 const n=Math.ceil(Math.hypot(H,q.westShiftMm,q.upperRiseMm)/step)
 for(let i=0;i<=n;i++){const t=i/n;out.push([start[0]!-q.westShiftMm*h3(t),start[1]!-H*t,start[2]!+q.upperRiseMm*h3(t)])}
 arc(out,[sx,q.bowEndYMm,high-T],[0,1,0],[0,0,1],T,Math.PI/2,Math.PI,step)
 line(out,[sx,q.bowEndYMm-T,high-T],[sx,q.bowEndYMm-T,z+T],step)
 arc(out,[sx,q.bowEndYMm,z+T],[0,1,0],[0,0,1],T,Math.PI,1.5*Math.PI,step)
 line(out,[sx,q.bowEndYMm,z],[sx,q.northTurnYMm,z],step)
 arc(out,[sx+q.northTurnRadiusMm,q.northTurnYMm,z],[1,0,0],[0,1,0],q.northTurnRadiusMm,Math.PI,Math.PI/2,step)
 line(out,[sx+q.northTurnRadiusMm,q.returnYMm,z],[X,q.returnYMm,z],step)
 const r=(y-q.returnYMm)/2
 arc(out,[X,q.returnYMm+r,z],[1,0,0],[0,1,0],r,-Math.PI/2,Math.PI/2,step)
 line(out,[X,y,z],f.entryMm,step)
 return{path:out,minimumCentrelineRadiusMm:Math.min(T,q.northTurnRadiusMm,r,H*H/(6*Math.hypot(q.westShiftMm,q.upperRiseMm))),scope:'Temporary supported normal-radius raw route; not a finished multi-bend pulling route.'}
}
function insertSlackLoop(path:readonly P[],slack:number,R:number){
 if(slack<2*Math.PI*R-4*R)return{path:[...path],status:'insufficient-loop-stock',slackMm:slack,residualMm:slack}
 // The long straight diagonal lies entirely between WC and Study crossings.
 let k=-1
 for(let j=0;j<path.length-1;j++)if(dist(path[j]!,path[j+1]!)>4*R+200&&path[j]![0]!>4000&&path[j+1]![0]!<5000)k=j
 if(k<0)return{path:[...path],status:'loop-straight-unavailable',slackMm:slack,residualMm:slack}
 const a=path[k]!,z=path[k+1]!,u=z.map((v,i)=>(v-a[i]!)/dist(a,z)),down=[0,0,-1],L=(slack-(2*Math.PI*R-4*R))/2,out:number[][]=[],start=a.map((v,i)=>v+200*u[i]!)
 const at=(s:number,d:number)=>start.map((v,i)=>v+s*u[i]!+d*down[i]!)
 line(out,a,start,5)
 arc(out,at(0,R),u,down,R,-Math.PI/2,0,1)
 line(out,at(R,R),at(R,R+L),1)
 arc(out,at(2*R,R+L),u,down,R,Math.PI,0,1)
 line(out,at(3*R,R+L),at(3*R,R),1)
 arc(out,at(4*R,R),u,down,R,Math.PI,1.5*Math.PI,1)
 line(out,at(4*R,0),z,5)
 const joined=[...path.slice(0,k),...out,...path.slice(k+2)]
 return{path:joined,status:'stored',slackMm:slack,loopRadiusMm:R,loopDropMm:2*R+L,residualMm:length(joined)-length(path)-slack}
}
// Presentation-only reduction; no check or length uses these compact samples.
function drawingPath(path:readonly P[]){
 const keep=new Set([0,path.length-1]),stack=[[0,path.length-1]]
 while(stack.length){const[a,z]=stack.pop()!,u=path[z]!.map((x,j)=>x-path[a]![j]!),uu=u.reduce((n,x)=>n+x*x,0);let max=1,k=-1
  for(let i=a+1;i<z;i++){const p=path[i]!,t=uu?Math.max(0,Math.min(1,p.reduce((n,x,j)=>n+(x-path[a]![j]!)*u[j]!,0)/uu)):0,d=dist(p,path[a]!.map((x,j)=>x+t*u[j]!));if(d>max){max=d;k=i}}
  if(k>=0){keep.add(k);stack.push([a,k],[k,z])}
 }
 return[...keep].sort((a,b)=>a-b).map(i=>Array.from(path[i]!))
}
function betweenPaths(a:readonly P[],b:readonly P[]){
 const blocks=(p:readonly P[])=>Array.from({length:Math.ceil((p.length-1)/32)},(_,i)=>{const j=i*32,end=Math.min(j+32,p.length-1),pts=p.slice(j,end+1),lo=[0,1,2].map(k=>Math.min(...pts.map(v=>v[k]!))),hi=[0,1,2].map(k=>Math.max(...pts.map(v=>v[k]!)));return{j,end,box:[...lo,...hi.map((v,k)=>v-lo[k]!)]}})
 let d=Infinity
 for(const x of blocks(a))for(const y of blocks(b)){if(boxGap(x.box,y.box)>=d)continue;for(let i=x.j;i<x.end;i++)for(let j=y.j;j<y.end;j++)d=Math.min(d,segmentDistance(a[i]!,a[i+1]!,b[j]!,b[j+1]!))}
 return d
}
/** Inputs are current public-compiler volumes; no generated receipt is consumed. */
function computeStudyCableInstallation(b:LightingBasis,h:H,feeders:readonly Feeder[],sourceBox:P,s:{bendRadiusMm:number;settingMm:number;clearanceMm:number;tailOrderAllowanceMm:number;gland:{projectionMm:number;locknutCornersMm:number};retainedFixedSolids:readonly{id:string;box:P}[]},q:StudyCableInstallationDesign){
 if(!q||q.schema!=='ias-study-cable-installation/1')throw TypeError('IAS_CABLE_INSTALLATION_INPUT_REQUIRED')
 const numbers=[q.roomwardMm,q.phaseStepMm,q.spatialStepMm,q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.coilRadiusMm,q.coilPitchMm,q.coilTurns,q.coilFootprintMm,q.coilStackMm,q.sleeveOuterMm,q.sleeveWallMm,q.mouthClearMm,q.capOuterMm,q.capLengthMm,q.guideEccentricityMm,q.guideRadialClearanceMm,q.glandBareClearRequirementMm,q.platformFootprintMm,q.platformDeckMm,q.standingBodyHeightMm,q.upperShoulderMm,q.lowShoulderMm,q.reachMm,...q.carrierParkXYXYMm,...q.rawCoilCentresXYMm.flat(),...q.accessoryRestXYXYMm,...q.upperOperatorXYMm,...q.lowOperatorXYMm]
 if(!numbers.every(Number.isFinite)||numbers.some(v=>v<0)||q.phaseStepMm<=0||q.phaseStepMm>10||q.spatialStepMm<=0||q.spatialStepMm>5||q.roomwardMm>250||q.coilPitchMm<=0||q.coilTurns<=0||q.sleeveWallMm<=0||q.reachMm!==600||q.releasedFrontIndices.some(i=>![0,1,2].includes(i))||[q.carrierParkXYXYMm,q.accessoryRestXYXYMm].some(p=>p.length!==4||p[2]!<=p[0]!||p[3]!<=p[1]!)||[q.upperOperatorXYMm,q.lowOperatorXYMm,...q.rawCoilCentresXYMm].some(p=>p.length!==2))throw TypeError('IAS_CABLE_INSTALLATION_DOMAIN')
 if(feeders.length!==2||feeders.some(f=>f.wallCrossings.length!==3)||!b.electrical.furnitureSolids.length)throw Error('IAS_CABLE_INSTALLATION_CURRENT_SOURCE_REQUIRED '+JSON.stringify(feeders.map(f=>({way:f.way,walls:f.wallCrossings.map(w=>w.wallId)}))))
 const settings=2*s.settingMm,coreY=h.bayPlanMm[3]!+b.room.generalDepthMm,issues:string[]=[],bodies=[...staticBodies(h,coreY,q.releasedFrontIndices,q.carrierReleased),...s.retainedFixedSolids]
 const rows=feeders.map((f,i)=>{
  const count=Math.max(1,Math.ceil(q.roomwardMm/q.phaseStepMm))
  const phases=Array.from({length:count+1},(_,j)=>q.roomwardMm*(1-j/count)).map(D=>{
   const pose=cableStudyPose(f,D,s.bendRadiusMm,q.spatialStepMm)
   if(!pose.pathMm.length)return{offsetMm:D,...pose,minimumRetained:null,glandReserveMm:-Infinity}
   // For D/H<=.2 implicit radius derivative is <1; fixed-t bow/arc
   // positions move <2mm per1mm D. The nearest sampled phase is <=step/2.
   if(q.roomwardMm/(f.verticesMm.at(-3)![2]!-s.bendRadiusMm-f.entryMm[2]!-(f.verticesMm.at(-2)![0]!-f.entryMm[0]!))>.2)throw TypeError('IAS_CABLE_PHASE_BOUND_DOMAIN')
   const checks=bodies.map(body=>({id:body.id,reserveMm:pathBoxBound(pose.pathMm,body.box)-f.cable.diameterMm/2-settings-pose.errorMm-q.phaseStepMm}))
   return{offsetMm:D,...pose,minimumRetained:worst(checks),glandReserveMm:pose.bow.straightMm!-s.gland.projectionMm-settings-s.clearanceMm}
  })
  if(s.bendRadiusMm-f.cable.diameterMm/2<6*f.cable.diameterMm)issues.push(f.way+'/normal-bend-domain')
  if(phases.some(p=>p.glandReserveMm<0))issues.push(f.way+'/entry-gland-straight')
  if(phases.some(p=>p.minimumRetained&&p.minimumRetained.reserveMm<s.clearanceMm))issues.push(f.way+'/staged-retained-volume')
  return{way:f.way,phases,maximumLocalLengthResidualMm:Math.max(...phases.map(p=>Math.abs(p.bow.closureMm??Infinity))),minimumGlandReserveMm:Math.min(...phases.map(p=>p.glandReserveMm)),minimumRetained:worst(phases.flatMap(p=>p.minimumRetained?[p.minimumRetained]:[]))}
 })
 const inside=(a:P)=>Math.abs(b.room.bands.reduce((n,r)=>n+Math.max(0,Math.min(a[2]!,r[2]!)-Math.max(a[0]!,r[0]!))*Math.max(0,Math.min(a[3]!,r[3]!)-Math.max(a[1]!,r[1]!)),0)-(a[2]!-a[0]!)*(a[3]!-a[1]!))<1e-5
 const footprint=(centre:P,size:number)=>[centre[0]!-size/2,centre[1]!-size/2,centre[0]!+size/2,centre[1]!+size/2]
 const upperFoot=footprint(q.upperOperatorXYMm,q.platformFootprintMm),lowFoot=footprint(q.lowOperatorXYMm,600)
 const rests=[{id:'carrier',box:q.carrierParkXYXYMm},{id:'removed-accessory-fronts',box:q.accessoryRestXYXYMm},...q.rawCoilCentresXYMm.map((p,i)=>({id:'raw-coil/'+i,box:footprint(p,q.coilFootprintMm)}))]
 const floorChecks=rests.map(rest=>({id:rest.id,contained:inside(rest.box),reserveMm:Math.min(...b.room.occupied.map(([,p])=>boxGap([rest.box[0]!,rest.box[1]!,0,rest.box[2]!-rest.box[0]!,rest.box[3]!-rest.box[1]!,1],[p[0]!,p[1]!,0,p[2]!-p[0]!,p[3]!-p[1]!,1])))-settings}))
 if(floorChecks.some(p=>!p.contained||p.reserveMm<s.clearanceMm))issues.push('staging-rest-furniture-or-boundary')
 const restPairs=rests.flatMap((a,i)=>rests.slice(i+1).map(z=>({a:a.id,b:z.id,reserveMm:boxGap([a.box[0]!,a.box[1]!,0,a.box[2]!-a.box[0]!,a.box[3]!-a.box[1]!,1],[z.box[0]!,z.box[1]!,0,z.box[2]!-z.box[0]!,z.box[3]!-z.box[1]!,1])-settings})))
 if(restPairs.some(p=>p.reserveMm<s.clearanceMm))issues.push('separate-supported-rests-overlap')
 const clearID=q.sleeveOuterMm-2*q.sleeveWallMm,minimumID=Math.min(clearID,q.mouthClearMm),requiredID=q.capOuterMm+2*q.guideEccentricityMm+2*q.guideRadialClearanceMm
 const maximumCableDiameterMm=Math.max(...feeders.map(f=>f.cable.diameterMm))
 if(q.capOuterMm<maximumCableDiameterMm||q.capLengthMm<=0)issues.push('temporary-cap-envelope-too-small')
 const bareGlandRadialReserveMm=(q.glandBareClearRequirementMm-maximumCableDiameterMm)/2
 if(bareGlandRadialReserveMm<0)issues.push('bare-gland-clearance-requirement-rejected')
 const guides=feeders.flatMap(f=>f.wallCrossings.map(w=>({way:f.way,...w,sleeveOuterMm:q.sleeveOuterMm,sleeveClearMm:clearID,mouthClearMm:q.mouthClearMm,capEnvelopeMm:[q.capOuterMm,q.capLengthMm],capDiametralReserveMm:minimumID-requiredID,boreDiametralReserveMm:w.boreDiameterMm-q.sleeveOuterMm,
  fullWallLengthMm:Math.abs(b.electrical.walls.find(p=>p.id===w.wallId)!.t),coreLengthMm:w.coreNormalRangeMm[1]!-w.coreNormalRangeMm[0]!,suppliedHardwareQualified:false})))
 if(guides.some(g=>g.capDiametralReserveMm<0||g.boreDiametralReserveMm<0))issues.push('capped-tip-or-sleeve-rejected')
 const coilCapacityMm=q.coilTurns*Math.hypot(2*Math.PI*q.coilRadiusMm,q.coilPitchMm),coilEnvelopeOK=2*q.coilRadiusMm+feeders[0]!.cable.diameterMm<=q.coilFootprintMm&&q.coilTurns*q.coilPitchMm+feeders[0]!.cable.diameterMm<=q.coilStackMm
 if(!coilEnvelopeOK)issues.push('raw-coil-envelope')
 const rawStock=feeders.map(f=>({way:f.way,initialCutLengthMm:f.lengthMm+2*s.tailOrderAllowanceMm,knownCableKg:(f.lengthMm+2*s.tailOrderAllowanceMm)*f.cable.kgKm/1e6,coilCapacityReserveMm:coilCapacityMm-f.lengthMm-2*s.tailOrderAllowanceMm}))
 if(rawStock.some(r=>r.coilCapacityReserveMm<0))issues.push('raw-cut-storage-capacity')
 const socket=feeders[0]!,light=feeders[1]!,R=s.bendRadiusMm,hand=q.hands
 if(!hand||[hand.lowerFingerSizeMm,hand.lowerPalmSizeMm,hand.upperFingerSizeMm,hand.upperPalmSizeMm,hand.seatFingerSizeMm,hand.seatPalmSizeMm].some(p=>p.length!==3)||![...hand.lowerFingerSizeMm,...hand.lowerPalmSizeMm,...hand.upperFingerSizeMm,...hand.upperPalmSizeMm,...hand.seatFingerSizeMm,...hand.seatPalmSizeMm,...Object.values(hand).filter(x=>typeof x==='number')].every(x=>Number.isFinite(x)&&x>0))throw TypeError('IAS_CABLE_HAND_INPUT_REQUIRED')
 const sx=socket.verticesMm.at(-2)![0]!,sy=socket.entryMm[1]!,sz=socket.entryMm[2]!,high=socket.verticesMm.at(-3)![2]!,H=rows[0]!.phases[0]!.bow
 const lower=[socket.entryMm[0]!+hand.lowerContactFromPortMm,sy,sz],upper=[sx-hand.upperContactBeforeRiserMm,sy-q.roomwardMm,high],vz=high-hand.upperVerticalBelowHighMm
 const vertical=[sx,sy-q.roomwardMm*h3((vz-sz-H.radiusMm!)/H.heightMm!),vz],seat=[sx,sy,hand.seatContactZMm]
 const seatShift=q.roomwardMm*h3((hand.seatContactZMm-sz-H.radiusMm!)/H.heightMm!)
 const hf=hand.lowerFingerSizeMm,hp=hand.lowerPalmSizeMm,uf=hand.upperFingerSizeMm,up=hand.upperPalmSizeMm,sf=hand.seatFingerSizeMm,sp=hand.seatPalmSizeMm
 const contacts=[
  {id:'lower-tail-fingers',contact:lower,box:[lower[0]!-hf[0]!/2,sy-hand.lowerPalmRearOfWireMm,sz-hf[2]!/2,...hf],operator:[...q.lowOperatorXYMm,q.lowShoulderMm]},
  {id:'lower-tail-palm',contact:lower,box:[lower[0]!-hp[0]!/2,sy-hand.lowerPalmRearOfWireMm-hp[1]!,sz-hf[2]!/2-hp[2]!,...hp],operator:[...q.lowOperatorXYMm,q.lowShoulderMm]},
  ...[upper,vertical].flatMap((c,i)=>[{id:'upper-'+i+'/fingers',contact:c,box:[c[0]!-uf[0]!/2,c[1]!-uf[1]!/2,c[2]!-uf[2]!/2,...uf],operator:[...q.upperOperatorXYMm,q.upperShoulderMm]},{id:'upper-'+i+'/palm',contact:c,box:[c[0]!-up[0]!/2,c[1]!-uf[1]!/2-up[1]!,c[2]!-up[2]!/2,...up],operator:[...q.upperOperatorXYMm,q.upperShoulderMm]}]),
  {id:'east-seat-finger-sweep',contact:seat,box:[sx-3,sy-hand.seatPalmRearOfWireMm-seatShift,hand.seatContactZMm-sf[2]!/2,sf[0]!,sf[1]!+seatShift,sf[2]!],operator:[...q.lowOperatorXYMm,q.lowShoulderMm]},
  {id:'east-seat-palm-sweep',contact:seat,box:[sx-3+sf[0]!,sy-hand.seatPalmRearOfWireMm-seatShift-sp[1]!,hand.seatContactZMm-sp[2]!/2,sp[0]!,sp[1]!+seatShift,sp[2]!],operator:[...q.lowOperatorXYMm,q.lowShoulderMm]},
 ]
 const handBodies=[...bodies,{id:'sourcebox',box:sourceBox},{id:'core',box:[0,coreY,0,12000,100,b.room.ceilingZMm]},
  {id:'door-stop-reservation',box:[h.bayPlanMm[2]!,h.frontYMm,0,b.room.door.rough[0]!-h.bayPlanMm[2]!,h.totalDepthMm,b.room.ceilingZMm]},
  ...feeders.map(f=>({id:f.way+'/gland',box:[f.entryMm[0]!,f.entryMm[1]!-s.gland.locknutCornersMm/2,f.entryMm[2]!-s.gland.locknutCornersMm/2,s.gland.projectionMm,s.gland.locknutCornersMm,s.gland.locknutCornersMm]}))]
 const handChecks=contacts.map(c=>({id:c.id,contactMm:c.contact,boxMm:c.box,shoulderMm:c.operator,reachMm:dist(c.contact,c.operator),minimumFixed:worst(handBodies.map(o=>({id:o.id,reserveMm:boxGap(c.box,o.box)-settings}))),
  retainedLightingReserveMm:Math.min(...light.pathMm.slice(1).map((p,j)=>segmentBoxDistance(light.pathMm[j]!,p,c.box)))-light.cable.diameterMm/2-settings-light.chordErrorMm}))
 if(handChecks.some(c=>c.reachMm>q.reachMm||c.minimumFixed!.reserveMm<s.clearanceMm||c.retainedLightingReserveMm<s.clearanceMm))issues.push('ordinary-hand-reach-or-retained-volume')
 const bodiesXY=[...b.room.occupied.map(([id,p])=>({id,box:p})),...rests]
 const crew=[{id:'upper-platform',box:upperFoot},{id:'low-worker',box:lowFoot}].map(c=>({id:c.id,contained:inside(c.box),minimum:worst(bodiesXY.map(o=>({id:o.id,reserveMm:boxGap([c.box[0]!,c.box[1]!,0,c.box[2]!-c.box[0]!,c.box[3]!-c.box[1]!,1],[o.box[0]!,o.box[1]!,0,o.box[2]!-o.box[0]!,o.box[3]!-o.box[1]!,1])-settings})))}))
 if(crew.some(c=>!c.contained||c.minimum!.reserveMm<s.clearanceMm)||q.platformDeckMm+q.standingBodyHeightMm+settings+s.clearanceMm>b.room.ceilingZMm)issues.push('working-platform-or-body')
 if(!q.rawPark||!Object.entries(q.rawPark).every(([k,v])=>Number.isFinite(v)&&(k==='laneScale'?v>=0:v>0))||q.rawPark.returnYMm!==q.rawPark.northTurnYMm+q.rawPark.northTurnRadiusMm)throw TypeError('IAS_RAW_PARK_INPUT')
 const rawFullPaths:number[][][]=[]
 const rawPoses=feeders.map((f,i)=>{
  const laneOffsetMm=f.verticesMm[4]![1]!-feeders[0]!.verticesMm[4]![1]!
  const prefix=rawPrefix(b,f,q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.rawPark,laneOffsetMm),start=prefix.path.at(-1)!,local=i===0?parkedSocketTail(f,start,q.spatialStepMm,q.rawPark):null
  const lightPose=rows[1]!.phases[0]!.pathMm,first=lightPose.findIndex(p=>p[1]!<=start[1]!&&Math.abs(p[0]!-start[0]!)<1e-6)
  const path=[...prefix.path,...(local?.path??lightPose.slice(first))]
  // Sourcebox end allowance is physically inside the open case, not hidden
  // extra cable below the floor. CU end remains raw at its raised work pose.
  line(path,f.entryMm,[f.entryMm[0]!-s.tailOrderAllowanceMm,f.entryMm[1]!,f.entryMm[2]!],q.spatialStepMm)
  const localStep=local?Math.max(...local.path.slice(1).map((p,j)=>dist(p,local.path[j]!))):q.spatialStepMm
  const cut=f.lengthMm+2*s.tailOrderAllowanceMm,loop=insertSlackLoop(path,cut-length(path),q.rawPark.slackLoopRadiusMm),chord=prefix.hausdorffError+localStep**2/(8*Math.min(q.rawPark.prefixRadiusMm,local?.minimumCentrelineRadiusMm??R))
  const dense:number[][]=[]
  for(let j=1;j<loop.path.length;j++)line(dense,loop.path[j-1]!,loop.path[j]!,Math.max(1,q.spatialStepMm))
  const minRadius=Math.min(q.rawPark.prefixRadiusMm,q.rawPark.slackLoopRadiusMm,local?.minimumCentrelineRadiusMm??R)
  const retained=bodies.map(o=>({id:o.id,reserveMm:pathBoxBound(loop.path,o.box)-f.cable.diameterMm/2-settings-chord})),furnitureChecks=b.electrical.furnitureSolids.map(o=>({id:o.id,authority:o.authority,reserveMm:pathBoxBound(loop.path,o.box)-f.cable.diameterMm/2-settings-chord}))
  const walls=b.electrical.walls.map(w=>{
   const normal=w.a[0]===w.b[0]?0:1,along=1-normal,core=w.structuralCore??[w.a[normal]!-w.t/2,w.a[normal]!+w.t/2],wallLo=w.a[normal]!-w.t/2,wallHi=w.a[normal]!+w.t/2,lo=Math.min(w.a[along]!,w.b[along]!),hi=Math.max(w.a[along]!,w.b[along]!)
   const intended=f.wallCrossings.find(g=>g.wallId===w.id),inWall=dense.filter(p=>p[normal]!>=wallLo-q.capOuterMm/2&&p[normal]!<=wallHi+q.capOuterMm/2&&p[along]!>=lo&&p[along]!<=hi)
   const maxAxisError=intended&&inWall.length?Math.max(...inWall.map(p=>Math.hypot(p[along]!-intended.centreMm[along]!,p[2]!-intended.centreMm[2]!))):null
   return{wallId:w.id,crossingObserved:inWall.length>0,intended:Boolean(intended),coreLengthMm:core[1]!-core[0]!,maximumAxisErrorMm:maxAxisError,
    reserveMm:!inWall.length||!intended?null:minimumID/2-q.capOuterMm/2-q.guideRadialClearanceMm-q.guideEccentricityMm-(maxAxisError??0)}
  })
  const work=b.electrical.consumerWorkingFieldXYWHMm,end=prefix.path[0]!,freeCUEndWorkingReserveMm=Math.min(end[0]!-work[0]!,work[0]!+work[2]!-end[0]!,end[1]!-work[1]!,work[1]!+work[3]!-end[1]!)-q.capOuterMm/2-settings
  const missingCrossings=f.wallCrossings.filter(c=>!walls.find(w=>w.wallId===c.wallId)?.crossingObserved).map(w=>w.wallId)
  const geometricFailure=freeCUEndWorkingReserveMm<s.clearanceMm||loop.status!=='stored'||Math.abs(loop.residualMm)>.2||minRadius-f.cable.diameterMm/2<6*f.cable.diameterMm||[...retained,...furnitureChecks].some(r=>r.reserveMm<s.clearanceMm)||missingCrossings.length>0||walls.some(w=>w.crossingObserved&&(!w.intended||w.reserveMm!<0))
  if(geometricFailure)issues.push(f.way+'/whole-raw-park-pose')
  rawFullPaths.push(loop.path.map(p=>Array.from(p)))
  return{way:f.way,laneOffsetMm,freeCUEndMm:prefix.path[0],freeCUEndWorkingReserveMm,cutLengthMm:cut,pathMm:drawingPath(loop.path),drawingPathToleranceMm:1,pathAuthority:'Compact drawing samples only; length, wall, body and pair checks use the full unabridged constructed path.',receivingRecipe:{utilityVerticesMm:prefix.vertices,prefixRadiusMm:q.rawPark.prefixRadiusMm,studyEnd:i===0?'socket-park':'lighting-D80'},referencePathLengthMm:length(loop.path),stockResidualMm:length(loop.path)-cut,slackStorage:{status:loop.status,slackMm:loop.slackMm,residualMm:loop.residualMm},minimumCentrelineRadiusMm:minRadius,
   minimumRetained:worst(retained),furnitureChecks,minimumFurniture:worst(furnitureChecks),wallChecks:walls,missingCrossings,geometricFailure,rawStockOnly:true,continuousTransferToFinishedPoseQualified:false}
 })
 const rawPairReserveMm=betweenPaths(rawFullPaths[0]!,rawFullPaths[1]!)-q.capOuterMm-settings-.05
 const parkedSocketToSeatedLightingReserveMm=betweenPaths(rawFullPaths[0]!,light.pathMm)-(socket.cable.diameterMm+light.cable.diameterMm)/2-settings-.05
 if(rawPairReserveMm<s.clearanceMm||parkedSocketToSeatedLightingReserveMm<s.clearanceMm)issues.push('raw-park-sibling-cable')
 const offsetFamily=rows.map(r=>({...r,phases:r.phases.map(p=>{const{pathMm,...summary}=p;return summary})}))
 return{schema:'ias-study-cable-installation-result/1',sourceSupported:true as const,designDigest:sha256SemanticFingerprint({q,feeders,basis:b.source,room:b.room,electrical:b.electrical,corner:h,sourceBox,settings:s}),status:issues.length?'NECESSARY_GEOMETRY_REJECTED':'NECESSARY_LOCAL_GEOMETRY_COMPARISON',issues,offsetFamily,rests,floorChecks,restPairs,upperFoot,lowFoot,
  rawPoses,rawPairReserveMm,parkedSocketToSeatedLightingReserveMm,doorBoundaryScope:'Adjacent openings are held closed. Raw wall checks retain every gross wall plane including openings; no open doorway exemption or moving-door/handle operation is qualified.',rawPhaseAuthority:'Whole cut length is conserved at the declared all-bores-threaded receiving poses. CU ends are deliberately still raw/raised; slack is not borrowed from a completed CU riser. The supported transfer from these poses into the local D80 family remains a separate unqualified operation; no installed multi-corner pull is credited.',
  handChecks,crew,handAuthority:'Authored palm and finger envelopes; only declared local own-cable contacts are intended. Contact reach is not grip strength or measured human fit. Upper grips are released before the final east-side seating contact.',
  guides,bareGland:{clearRequirementMm:q.glandBareClearRequirementMm,cableDiameterMm:maximumCableDiameterMm,radialReserveMm:bareGlandRadialReserveMm,actualSuppliedClearMm:null,capPassageRequired:false,scope:'Geometric bare-cable fit requirement only. Actual matched gland clearance, alignment and controlled dry preload/protection remain unqualified.'},rawStock,coil:{capacityMm:coilCapacityMm,envelopeOK:coilEnvelopeOK,radiusMm:q.coilRadiusMm,pitchMm:q.coilPitchMm,turns:q.coilTurns},
  capAndGlandSequence:['Keep both cut ends temporarily moisture sealed while feeding only raw ends through the straight designed sleeves.','At the controlled dry sourcebox work position, remove the temporary cap and sacrificial end as required, preload the matched gland before the permanent seal per CDE0923, then protect the raw end again inside the accessible box. No capped-tip passage through the gland is claimed.','Dress lighting then socket, keep closures/terminals dead and unmade; seat before final cut, strip, permanent manufacturer sealing and termination.','Test sealed ends and repeat the insulation test after24hours per matched manufacturer instructions; do not infer a valid test from an open raw end.'],
  guideAuthority:'Dimensions are explicit project-designed sleeve, mouth and temporary-cap requirements, not catalogue qualification.20mm formed bore and20mm nominal gland thread are never used as clear IDs.',
  qualifications:{localLengthFamilyComputed:true,wholeRawCutStagingQualified:false,handFitAndForceQualified:false,accessPlatformQualified:false,suppliedSleeveAndCapQualified:false,suppliedGlandBareBoreQualified:false,newCoilFeedAndFormAccessQualified:false,materialAdmission:false,physicalAcceptance:false,ownerAcceptance:false},
  remaining:['Complete continuous supported transfer from the computed whole-cut receiving poses into the dressed family, including the first-lighting hand/crew operation, before promoting full installation access.','Match the actual supplied sleeve/bush and temporary cap to the explicit envelopes; qualify the dry gland-preload/protection operation and actual bare-cable gland clearance.','Rest/support construction, platform/guards, clip/anchor capacities and actual hand/force/loaded operation remain trial and selected-detail duties.'],evidence:q.evidence}
}
// Reference lighting arrangements repeatedly ask the identical installation
// question. Bounded content-keyed reuse avoids rerunning the same interval
// geometry; cloned results cannot make a caller's mutation authoritative.
const recent=new Map<string,ReturnType<typeof computeStudyCableInstallation>>()
export function deriveStudyCableInstallation(...args:Parameters<typeof computeStudyCableInstallation>){
 const key=sha256SemanticFingerprint(args)
 const [,h,f,,s,q]=args
 if(!q||q.schema!=='ias-study-cable-installation/1')throw TypeError('IAS_CABLE_INSTALLATION_INPUT_REQUIRED')
 const admission=[...h.issues.map(v=>'upstream/'+v),...f.filter(v=>v.wallCrossings.length!==3).map(v=>v.way+'/requires-exact-three-wall-crossings'),...f.flatMap(v=>v.verticesMm.at(-2)![0]!-v.entryMm[0]!<s.bendRadiusMm?[v.way+'/insufficient-entry-run']:[])]
 if(admission.length)return{schema:'ias-study-cable-installation-result/1',sourceSupported:false as const,status:'WITHHELD_UPSTREAM_GEOMETRY',designDigest:key,issues:admission,qualifications:{newCoilFeedAndFormAccessQualified:false,physicalAcceptance:false,ownerAcceptance:false},remaining:['Resolve the explicit upstream geometry before computing installation access.'],evidence:q.evidence}
 let result=recent.get(key)
 if(!result){result=computeStudyCableInstallation(...args);if(recent.size>=4)recent.clear();recent.set(key,result)}
 return structuredClone(result)
}
