import {deriveFirstLightingRenewalOperation} from './first-lighting-renewal-operation.js'
import {deriveLiningProfile} from './first-lighting-lining.js'
import {compileStudyRoomAssembly} from './study-room-assembly.js'
import type {compileStudyRoomKitProjection} from './study-room-kit-projection.js'
/** Same current-model context for the public saved stage and study producer. */
import {sha256SemanticFingerprint} from '../../../core/identity.js'
import type {LightingBasis,compileStudyLighting,readLightingComponents} from './study-lighting.js'
import {staticBodies,rawPrefix,parkedSocketTail,insertSlackLoop} from './study-cable-installation.js'
import {deriveFirstLightingWholeCut} from './first-lighting-whole-cut.js'
import {compareFirstLightingLining,type FirstLightingLiningChoice} from './first-lighting-lining.js'
export function prepareFirstLightingLiningContext(b:LightingBasis,lighting:ReturnType<typeof compileStudyLighting>,components:ReturnType<typeof readLightingComponents>,projection?:ReturnType<typeof compileStudyRoomKitProjection>){
 const ins=lighting.circuit.installation,h=lighting.construction.localHomeRunComparison,q=components.circuitDesign.installation,s=components.circuitDesign
 if(!ins.sourceSupported)throw Error('IAS_LINING_REQUIRES_CURRENT_LOCAL_FAMILY')
 const obstacles=[...staticBodies(h,h.bayPlanMm[3]!+b.room.generalDepthMm,q.releasedFrontIndices,q.carrierReleased),...b.electrical.furnitureSolids.map(v=>({id:v.id,box:v.box})),...(h.saddle?[{id:h.saddle.id,box:h.saddle.bodyBox},{id:h.saddle.id+'/receiver',box:h.saddle.receiverBox}]:[]),...ins.rests.map(r=>({id:'rest/'+r.id,box:[r.box[0]!,r.box[1]!,0,r.box[2]!-r.box[0]!,r.box[3]!-r.box[1]!,b.room.ceilingZMm]})),...lighting.construction.fixedRails.map(r=>({id:r.id,box:[r.xMm[0]!,lighting.construction.coreFaceYMm-r.depthMm[1]!,r.zMm[0]!,r.xMm[1]!-r.xMm[0]!,r.depthMm[1]!-r.depthMm[0]!,r.zMm[1]!-r.zMm[0]!]}))]
 const f=lighting.circuit.feeders[1]!,socket=lighting.circuit.feeders[0]!,cuts=lighting.circuit.feeders.map(f=>f.lengthMm+2*s.tailOrderAllowanceMm),baseline=deriveFirstLightingWholeCut(b,lighting.circuit.feeders,s,q,obstacles,ins.firstLightingOperation.crew,cuts)
 const distance=(a:readonly number[],z:readonly number[])=>Math.hypot(...a.map((v,k)=>v-z[k]!)),length=(p:readonly (readonly number[])[])=>p.slice(1).reduce((n,v,k)=>n+distance(v,p[k]!),0)
 const prefix=rawPrefix(b,socket,q.rawCuEndLiftMm,q.rawCuWorkOffsetXMm,q.rawPark,0),park=parkedSocketTail(socket,prefix.path.at(-1)!,q.spatialStepMm,q.rawPark),raw=[...prefix.path,...park.path,[socket.entryMm[0]!-s.tailOrderAllowanceMm,socket.entryMm[1]!,socket.entryMm[2]!]],loop=insertSlackLoop(raw,cuts[0]!-length(raw),q.rawPark.slackLoopRadiusMm)
 if(loop.status!=='stored')throw Error('IAS_LINING_RAW_SIBLING_NOT_CONSTRUCTED')
 const maxStep=Math.max(...park.path.slice(1).map((p,i)=>distance(p,park.path[i]!))),error=prefix.hausdorffError+maxStep**2/(8*Math.min(q.rawPark.prefixRadiusMm,park.minimumCentrelineRadiusMm))+1/(8*q.rawPark.slackLoopRadiusMm)
 if(sha256SemanticFingerprint({path:loop.path,error})!==baseline.rawSiblingDigest)throw Error('IAS_LINING_RAW_SIBLING_IDENTITY_MISMATCH')
 const compare=(choice:FirstLightingLiningChoice,settings=q)=>{
  const neighbour=socket.wallCrossings.find(w=>w.wallId===choice.wallId),wall=b.electrical.walls.find(w=>w.id===choice.wallId)
  if(!neighbour||!wall)throw Error('IAS_LINING_NEIGHBOUR_GUIDE_SOURCE_REQUIRED')
  const nr=q.sleeveOuterMm/2,guide={id:'other-guide/'+socket.way,box:[neighbour.centreMm[0]!-nr,wall.a[1]!-wall.t/2,neighbour.centreMm[2]!-nr,2*nr,wall.t,2*nr]}
  const comparison=compareFirstLightingLining(b,f,s,settings,choice,[...obstacles,guide],{pathMm:loop.path,curveErrorMm:error},ins.firstLightingOperation)
  if(choice.schema!=='ias-study-lining-bellmouth/5')return comparison as typeof comparison & {renewalOperation?:undefined;necessaryRenewalGeometry?:undefined;necessaryLocalInterfaceGeometry?:undefined}
  if(!projection)throw Error('IAS_RENEWAL_ROOM_ASSEMBLY_REQUIRED')
  const normalOnlyRoom=compileStudyRoomAssembly({...projection.kit,request:{...projection.kit.request,wallReleaseMm:0}},projection.wallTransition)
  const renewalOperation=deriveFirstLightingRenewalOperation(deriveLiningProfile(f,wall,settings,choice),choice,settings,s,f,{pathMm:loop.path,curveErrorMm:error},[...obstacles,guide],ins.firstLightingOperation.crew,projection.roomAssembly,normalOnlyRoom,{centreMm:neighbour.centreMm,outerDiameterMm:settings.sleeveOuterMm,installedPathMm:socket.pathMm,installedChordErrorMm:socket.chordErrorMm,cableDiameterMm:socket.cable.diameterMm})
  return{...comparison,designDigest:sha256SemanticFingerprint({lining:comparison.designDigest,renewalOperation}),renewalOperation,necessaryLocalInterfaceGeometry:comparison.necessaryGeometry&&renewalOperation.necessaryGeometry,necessaryRenewalGeometry:false}
 }
 return{baseline,f,q,s,cuts,compare,crewDigest:baseline.crewDigest,rawSiblingDigest:baseline.rawSiblingDigest}
}
