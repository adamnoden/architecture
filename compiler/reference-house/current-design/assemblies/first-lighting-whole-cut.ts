/** Bounded first-lighting receiving-to-seated comparison. No installed support,
 * handling, material or electrical acceptance follows from this geometry. */
import {finiteBends} from '../../../../project/had/studies/incoming-water-geometry.mjs'
import {sha256SemanticFingerprint} from '../../../core/identity.js'
import {cableBowLength,cableStudyPose,rawPrefix,parkedSocketTail,insertSlackLoop,betweenPaths,cablePathIndex,type StudyCableInstallationDesign} from './study-cable-installation.js'
import type {LightingBasis} from './study-lighting.js'
type P=readonly number[]
type F=Parameters<typeof cableStudyPose>[0]
type Settings={bendRadiusMm:number;settingMm:number;clearanceMm:number;tailOrderAllowanceMm:number}
const distance=(a:P,b:P)=>Math.hypot(...a.map((v,k)=>v-b[k]!))
const pathLength=(p:readonly P[])=>p.slice(1).reduce((n,v,k)=>n+distance(v,p[k]!),0)
const minimum=<T extends{reserveMm:number}>(a:T[])=>a.reduce((x,y)=>x.reserveMm<y.reserveMm?x:y)
/** Circular portions use actual radii/angles; the existing bow's Simpson method
 * is retained and independently challenged by its integration regression. */
function prefixLength(p:ReturnType<typeof finiteBends>){
 const poly=p.path // Arc endpoints identify the unmodified straight legs.
 const chord=pathLength(poly)
 return chord+p.bends.reduce((n,b)=>{
  const theta=b.angleDeg*Math.PI/180,count=Math.ceil(theta/(.5*Math.PI/180))
  return n+(b.tangent/Math.tan(theta/2))*(theta-2*count*Math.sin(theta/(2*count)))
 },0)
}
function localLength(f:F,D:number,R:number,pose:ReturnType<typeof cableStudyPose>,bowBottomZMm?:number){
 if(pose.bow.status!=='closed')throw Error('FIRST_LIGHTING_WHOLE_CUT_BOW_REQUIRED')
 const p=f.verticesMm,xin=p.at(-4)![0]!,x=p.at(-2)![0]!,y=f.entryMm[1]!,face=f.wallCrossings.find(w=>w.wallId==='study-L-north')!.coreNormalRangeMm[1]!,B=pose.bow.radiusMm!,H=pose.bow.heightMm!
 return face-(y-D+R)+Math.PI*R+(x-xin-2*R)+cableBowLength(H,D)+(bowBottomZMm===undefined?0:Math.max(0,bowBottomZMm-f.entryMm[2]!-B))+Math.PI*B/2+(x-f.entryMm[0]!-B)
}
/** Full wall, not only the structural core. Cable ends stay outside these
 * crossings, so the moving body uses actual bare cable radius, not a cap. */
export function wholeCutWallSleeveChecks(path:readonly P[],f:F,walls:LightingBasis['electrical']['walls'],q:StudyCableInstallationDesign,error:number,cover:number){
 const rad=f.cable.diameterMm/2,spatial=q.spatialStepMm/2,dense:number[][]=[]
 for(let i=1;i<path.length;i++){const a=path[i-1]!,z=path[i]!,n=Math.max(1,Math.ceil(distance(a,z)/q.spatialStepMm));for(let k=0;k<=n;k++)dense.push(a.map((v,t)=>v+(z[t]!-v)*k/n))}
 return walls.map(w=>{
  const normal=w.a[0]===w.b[0]?0:1,along=1-normal,lo=Math.min(w.a[along]!,w.b[along]!),hi=Math.max(w.a[along]!,w.b[along]!),crossing=f.wallCrossings.find(c=>c.wallId===w.id),expansion=rad+error+cover+spatial
  const points=dense.filter(p=>p[normal]!>=w.a[normal]!-w.t/2-expansion&&p[normal]!<=w.a[normal]!+w.t/2+expansion&&p[along]!>=lo-expansion&&p[along]!<=hi+expansion)
  const axis=crossing&&points.length?Math.max(...points.map(p=>Math.hypot(p[along]!-crossing.centreMm[along]!,p[2]!-crossing.centreMm[2]!))):null
  return{wallId:w.id,observed:points.length>0,intended:Boolean(crossing),fullWallLengthMm:w.t,maximumAxisErrorMm:axis,reserveMm:axis===null?null:Math.min(q.sleeveOuterMm-2*q.sleeveWallMm,q.mouthClearMm)/2-rad-q.guideEccentricityMm-q.guideRadialClearanceMm-axis-error-cover-spatial}
 })
}
export function deriveFirstLightingWholeCut(b:LightingBasis,feeders:readonly F[],s:Settings,q:StudyCableInstallationDesign,obstacles:readonly{id:string;box:P}[],crew:readonly{id:string;boxMm:P}[],physicalCutLengthsMm:readonly number[]=feeders.map(f=>f.lengthMm+2*s.tailOrderAllowanceMm),options?:{bowBottomZMm:number;minimumOffsetMm:number;retainedSocket:'installed'}){
 const point=(p:P,n:number)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite),positive=(v:number)=>Number.isFinite(v)&&v>0
 if(!q||!s||!b||feeders.length!==2||!obstacles.length||!crew.length||q.schema!=='ias-study-cable-installation/2'||![q.roomwardMm,q.phaseStepMm,q.spatialStepMm,s.settingMm,s.clearanceMm].every(Number.isFinite)||q.roomwardMm<0||q.phaseStepMm<.25||q.phaseStepMm>10||q.spatialStepMm<.1||q.spatialStepMm>5||s.settingMm<5||s.clearanceMm<5||![s.bendRadiusMm,s.tailOrderAllowanceMm,q.sleeveOuterMm,q.sleeveWallMm,q.mouthClearMm,q.capOuterMm].every(positive)||![q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.guideEccentricityMm,q.guideRadialClearanceMm].every(v=>Number.isFinite(v)&&v>=0)||!q.rawPark||!Object.entries(q.rawPark).every(([k,v])=>Number.isFinite(v)&&(k==='laneScale'?v>=0:v>0))||!['prefixRadiusMm','afterWCWallMm','eastOfStudyReturnMm','pastStudyFaceMm','westShiftMm','upperRiseMm','bowEndYMm','turnRadiusMm','northTurnYMm','northTurnRadiusMm','returnFromPortXMm','returnYMm','slackLoopRadiusMm'].every(k=>positive(q.rawPark[k as keyof typeof q.rawPark]))||q.rawPark.returnYMm!==q.rawPark.northTurnYMm+q.rawPark.northTurnRadiusMm)throw TypeError('FIRST_LIGHTING_WHOLE_CUT_DOMAIN')
 if(feeders.some(f=>!Array.isArray(f.verticesMm)||f.verticesMm.length<6||!f.verticesMm.every(p=>point(p,3))||!point(f.entryMm,3)||!point(f.sourceInterfaceMm,3)||!positive(f.cable.diameterMm)||!Array.isArray(f.wallCrossings)||!f.wallCrossings.every(c=>point(c.centreMm,3)&&point(c.coreNormalRangeMm,2)&&c.coreNormalRangeMm[1]!>c.coreNormalRangeMm[0]!))||!b.electrical?.walls?.every(w=>point(w.a,2)&&point(w.b,2)&&positive(w.t)&&(w.a[0]===w.b[0]||w.a[1]===w.b[1]))||[...obstacles.map(v=>v.box),...crew.map(v=>v.boxMm)].some(v=>!point(v,6)||v.slice(3).some(v=>v<=0)))throw TypeError('FIRST_LIGHTING_WHOLE_CUT_CURRENT_SOURCE_REQUIRED')
 if(physicalCutLengthsMm.length!==2||!physicalCutLengthsMm.every(v=>Number.isFinite(v)&&v>0)||feeders.some(f=>f.wallCrossings.length!==3)||!b.electrical.walls.some(w=>w.id==='study-L-north'))throw TypeError('FIRST_LIGHTING_WHOLE_CUT_CURRENT_SOURCE_REQUIRED')
 const f=feeders[1]!,socket=feeders[0]!,cut=physicalCutLengthsMm[1]!,R=s.bendRadiusMm,settings=2*s.settingMm
 const prefix=rawPrefix(b,f,q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.rawPark,f.verticesMm[4]![1]!-socket.verticesMm[4]![1]!)
 const face=f.wallCrossings.find(w=>w.wallId==='study-L-north')!.coreNormalRangeMm[1]!,join=[f.verticesMm.at(-4)![0]!,face,f.verticesMm.at(-3)![2]!]
 const vertices=prefix.vertices.map(p=>Array.from(p));vertices[vertices.length-1]=join
 const fixed=finiteBends(vertices,q.rawPark.prefixRadiusMm,.5),prefixExact=prefixLength(fixed)
 // The join must stay on the final incoming straight, before every local turn.
 const lastTurn=fixed.bends.at(-1)!,lastVertex=vertices.at(-2)!
 if(distance(lastVertex,join)<=lastTurn.tangent||face<=f.entryMm[1]!+R)throw TypeError('FIRST_LIGHTING_WHOLE_CUT_JOIN_NOT_STRAIGHT')
 const raw=rawPrefix(b,socket,q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.rawPark,0),park=parkedSocketTail(socket,raw.path.at(-1)!,q.spatialStepMm,q.rawPark)
 const sibling=[...raw.path,...park.path];sibling.push([socket.entryMm[0]!-s.tailOrderAllowanceMm,socket.entryMm[1]!,socket.entryMm[2]!])
 const rawLoop=insertSlackLoop(sibling,physicalCutLengthsMm[0]!-pathLength(sibling),q.rawPark.slackLoopRadiusMm)
 if(rawLoop.status!=='stored')throw TypeError('FIRST_LIGHTING_WHOLE_CUT_RAW_SIBLING_REQUIRED')
 const rawStep=Math.max(...park.path.slice(1).map((p,i)=>distance(p,park.path[i]!))),siblingError=raw.hausdorffError+rawStep**2/(8*Math.min(q.rawPark.prefixRadiusMm,park.minimumCentrelineRadiusMm))+1/(8*q.rawPark.slackLoopRadiusMm)
 const minimumOffsetMm=options?.minimumOffsetMm??0
 if(minimumOffsetMm<0||minimumOffsetMm>q.roomwardMm)throw TypeError('FIRST_LIGHTING_WHOLE_CUT_OFFSET_DOMAIN')
 const count=Math.max(1,Math.ceil((q.roomwardMm-minimumOffsetMm)/q.phaseStepMm)),cover=q.phaseStepMm,minimumHeight=options?f.verticesMm.at(-3)![2]!-R-options.bowBottomZMm:f.verticesMm.at(-3)![2]!-R-f.entryMm[2]!-(f.verticesMm.at(-2)![0]!-f.entryMm[0]!)
 if(minimumHeight<=0||q.roomwardMm/minimumHeight>.2)throw TypeError('FIRST_LIGHTING_WHOLE_CUT_PHASE_BOUND_DOMAIN')
 const retainedSiblingPath=options?socket.pathMm:rawLoop.path,retainedSiblingError=options?socket.chordErrorMm:siblingError,retainedSiblingRadius=options?socket.cable.diameterMm/2:q.capOuterMm/2
 const phases=Array.from({length:count+1},(_,j)=>{
  const D=options?q.roomwardMm-(q.roomwardMm-minimumOffsetMm)*j/count:q.roomwardMm*(1-j/count),local=cableStudyPose(f,D,R,q.spatialStepMm,options?.bowBottomZMm),exactBefore=prefixExact+localLength(f,D,R,local,options?.bowBottomZMm)+s.tailOrderAllowanceMm
  const path=[...fixed.path,...local.pathMm.slice(1),[f.entryMm[0]!-s.tailOrderAllowanceMm,f.entryMm[1]!,f.entryMm[2]!]],slack=cut-exactBefore,loop=insertSlackLoop(path,slack,q.rawPark.slackLoopRadiusMm)
  const error=fixed.hausdorffError+local.errorMm+1/(8*q.rawPark.slackLoopRadiusMm),rad=f.cable.diameterMm/2,index=cablePathIndex(loop.path)
  const retained=minimum(obstacles.map(o=>({id:o.id,reserveMm:index.box(o.box)-rad-settings-error-cover})))
  const bodies=crew.map(c=>({id:c.id,reserveMm:index.box(c.boxMm)-rad-settings-error-cover}))
  const siblingReserve=betweenPaths(loop.path,retainedSiblingPath)-rad-retainedSiblingRadius-settings-error-retainedSiblingError-cover
  const wallChecks=wholeCutWallSleeveChecks(loop.path,f,b.electrical.walls,q,error,cover)
  const missing=f.wallCrossings.filter(c=>!wallChecks.some(w=>w.wallId===c.wallId&&w.observed)).map(c=>c.wallId)
  const failures=[...(loop.status!=='stored'?['slack-storage']:[]),...(retained.reserveMm<s.clearanceMm?['retained/'+retained.id]:[]),...bodies.filter(c=>c.reserveMm<s.clearanceMm).map(c=>'crew/'+c.id),...(siblingReserve<s.clearanceMm?['raw-socket']:[]),...wallChecks.filter(w=>w.observed&&(!w.intended||w.reserveMm===null||w.reserveMm<0)).map(w=>'wall/'+w.wallId),...missing.map(id=>'missing/'+id)]
  return{offsetMm:D,cutLengthMm:cut,entryRadiusMm:local.bow.radiusMm,bowHeightMm:local.bow.heightMm,analyticBeforeLoopMm:exactBefore,loopSlackMm:slack,loopDropMm:loop.status==='stored'?loop.loopDropMm:null,loopAnchorSegmentMm:loop.status==='stored'?loop.anchorSegmentMm:null,analyticCutResidualMm:exactBefore+slack-cut,polylineCutResidualMm:pathLength(loop.path)-cut,curveErrorMm:error,continuousPhaseCoverMm:cover,minimumRetained:retained,crew:bodies,rawSiblingReserveMm:siblingReserve,wallChecks,failures}
 })
 if(phases.some(p=>JSON.stringify(p.loopAnchorSegmentMm)!==JSON.stringify(phases[0]!.loopAnchorSegmentMm)))throw TypeError('FIRST_LIGHTING_WHOLE_CUT_LOOP_ANCHOR_CHANGED')
 const crossing=f.wallCrossings.find(w=>w.wallId==='study-L-north')!,wall=b.electrical.walls.find(w=>w.id===crossing.wallId)!,southFace=wall.a[1]!-wall.t/2,dy=f.entryMm[1]!-minimumOffsetMm+R-southFace,innerTubeRadius=R-f.cable.diameterMm/2
 const edge=dy>=0&&dy<innerTubeRadius?f.verticesMm.at(-4)![0]!+R-Math.sqrt(innerTubeRadius**2-dy**2):null,mouthRadius=Math.min(q.sleeveOuterMm-2*q.sleeveWallMm,q.mouthClearMm)/2,nominalReserve=edge===null?null:mouthRadius-(edge-crossing.centreMm[0]!)
 return{schema:'ias-first-lighting-whole-cut/1',designDigest:sha256SemanticFingerprint({b,feeders,s,q,obstacles,crew,physicalCutLengthsMm,...(options?{options}:{})}),status:phases.some(p=>p.failures.length)?'NECESSARY_WHOLE_CUT_GEOMETRY_REJECTED':'NECESSARY_WHOLE_CUT_GEOMETRY_COMPARISON',physicalCutLengthsMm,rawSiblingDigest:sha256SemanticFingerprint({path:retainedSiblingPath,error:retainedSiblingError}),...(options?{retainedSocketMode:'installed',installedMinimumOffsetMm:minimumOffsetMm,upperBowBottomZMm:options.bowBottomZMm}:{}),crewDigest:sha256SemanticFingerprint(crew),joinPlaneMm:join,prefixVerticesMm:vertices,phaseCount:phases.length,phases,
  finalSleeveFace:{wallId:wall.id,southFaceYMm:southFace,pointOnActualNominalTubeMm:edge===null?null:[edge,southFace,f.verticesMm.at(-3)![2]!],nominalTubeToMouthReserveMm:nominalReserve,withGuideEccentricityReserveMm:nominalReserve===null?null:nominalReserve-q.guideEccentricityMm,withBothGuideAllowancesReserveMm:nominalReserve===null?null:nominalReserve-q.guideEccentricityMm-q.guideRadialClearanceMm,scope:'Exact final circular-tube point at the full-wall face, independent of sampling/phase cover. A positive nominal reserve is not an actual intersection. Negative allowance reserves reject the authored alignment/clearance comparison, not establish installed penetration.'},
  continuousBound:'The same fixed prefix and diagonal loop anchor are retained. Exact local length changes1mm/mm D, so loop drop changes0.5mm/mm; the admitted local family moves below2mm/mm. Full phase-step cover bounds nearest phases. Spatial/curve errors are additionally charged. This is geometry, not continuous support/force proof.',
  qualifications:{ownCableSelfContactAccepted:false,continuousSupportAccepted:false,forceAndGripAccepted:false,installedAcceptance:false,materialAdmission:false,ownerAcceptance:false}}
}
