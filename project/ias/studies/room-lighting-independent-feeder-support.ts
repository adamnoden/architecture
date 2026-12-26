import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'

export type FeederXY=readonly [number,number]
export type FeederXYZ=readonly [number,number,number]
export type FeederRect=readonly [number,number,number,number]
export type FeederInterval=readonly [number,number]
export type FeederBoundary={
 readonly id:string
 readonly aMm:FeederXY; readonly bMm:FeederXY
 readonly coreIntervalMm:FeederInterval
 readonly openingsMm:readonly FeederInterval[]
 /** Source role, not a fire- or acoustic-performance qualification. */
 readonly role:string
}
export type FeederSupportSourceData={
 /** Bind the upstream source identity as well as the specific structural projection. */
 readonly nativeSourceIdentity?:string
 readonly entranceVoidMm:FeederRect
 readonly firstFloorBridgeMm:FeederRect
 readonly firstFloorRcZMm:FeederInterval
 /** Ordinary local finished ceiling reference, never extrapolated into the entrance void. */
 readonly ordinaryCeilingZMm:number
 readonly bridgeSideSupportPatchesXMm:readonly [FeederInterval,FeederInterval]
 readonly bridgeSupportAxesYMm:FeederInterval
 readonly groundFloorRcZMm:FeederInterval
 readonly groundSupportZMm:FeederInterval
 readonly boundaries:readonly FeederBoundary[]
 readonly protectedRouteScope:string
 readonly protectedRoofZMm:FeederInterval
}
export type FeederSupportSource=FeederSupportSourceData&{readonly identity:string}
export type FeederBoundaryCrossing={readonly id:string;readonly role:string;readonly intersection:'crosses-core-plan'|'shares-core-plan';readonly coreOverlapMm:number;readonly atOpeningProjection:boolean;readonly openingHeightAndClosureQualified:false;readonly acousticAndFireRestorationQualified:false}
export type FeederSpan={
 readonly id:string
 readonly startMm:FeederXYZ; readonly endMm:FeederXYZ
 /** This is the support topology being tested, not an assertion of actual fixings. */
 readonly supportMode:'independent-end-support'|'bridge-soffit-support'
}

const interval=(i:readonly number[])=>i.length===2&&i.every(Number.isFinite)&&i[0]!<i[1]!
const rect=(a:readonly number[])=>a.length===4&&a.every(Number.isFinite)&&a[0]!<a[2]!&&a[1]!<a[3]!
const xyz=(a:readonly number[])=>a.length===3&&a.every(Number.isFinite)
const xy=(a:readonly number[])=>a.length===2&&a.every(Number.isFinite)
const lenOverlap=(a:number,b:number,c:number,d:number)=>Math.max(0,Math.min(b,d)-Math.max(a,c))
const isInside=(v:number,a:number,b:number)=>a<v&&v<b
const touches=(v:number,a:number,b:number)=>a<=v&&v<=b
const projection=(box:FeederRect,y:number,x0:number,x1:number)=>touches(y,box[1],box[3])?lenOverlap(x0,x1,box[0],box[2]):0

function validateSource(s:FeederSupportSourceData){
 const v=s.entranceVoidMm,b=s.firstFloorBridgeMm,p=s.bridgeSideSupportPatchesXMm,axes=s.bridgeSupportAxesYMm
 if(!rect(v)||!rect(b)||!interval(s.firstFloorRcZMm)||!interval(s.protectedRoofZMm)||!interval(s.groundFloorRcZMm)||!interval(s.groundSupportZMm)||!Number.isFinite(s.ordinaryCeilingZMm)||!p||p.length!==2||!p.every(interval)||!interval(axes)||!s.protectedRouteScope||!Array.isArray(s.boundaries))throw Error('IAS_FEEDER_SUPPORT_INVALID_SOURCE')
 // A detached or overlapping floor patch is not the source entrance bridge.
 if(b[0]!==v[0]||b[2]!==v[2]||b[1]!==v[3]||p[0][1]!==b[0]||p[1][0]!==b[2]||axes[0]>b[1]||axes[1]<b[3]||s.ordinaryCeilingZMm>=s.firstFloorRcZMm[0]||s.firstFloorRcZMm[1]>=s.protectedRoofZMm[0]||s.groundFloorRcZMm[1]!==s.groundSupportZMm[1])throw Error('IAS_FEEDER_SUPPORT_SOURCE_JOIN_INVALID')
 const ids=new Set<string>()
 for(const w of s.boundaries as readonly FeederBoundary[]){
  if(!w.id||ids.has(w.id)||!w.role||!xy(w.aMm)||!xy(w.bMm)||!interval(w.coreIntervalMm)||!Array.isArray(w.openingsMm)||!w.openingsMm.every(interval))throw Error('IAS_FEEDER_BOUNDARY_INVALID_SOURCE')
  const vertical=w.aMm[0]===w.bMm[0]&&w.aMm[1]!==w.bMm[1], horizontal=w.aMm[1]===w.bMm[1]&&w.aMm[0]!==w.bMm[0]
  const d=vertical?1:0, axis=vertical?w.aMm[0]:w.aMm[1], lo=Math.min(w.aMm[d],w.bMm[d]),hi=Math.max(w.aMm[d],w.bMm[d])
  if((!vertical&&!horizontal)||!isInside(axis,w.coreIntervalMm[0],w.coreIntervalMm[1])||(w.openingsMm as readonly FeederInterval[]).some(h=>h[0]<lo||h[1]>hi))throw Error('IAS_FEEDER_BOUNDARY_INVALID_WALL_JOIN')
  ids.add(w.id)
 }
}

/** A fresh adapter projection receives a digest covering every field used here. */
export function bindFeederSupportSource(s:FeederSupportSourceData):FeederSupportSource{
 validateSource(s)
 return {...s,identity:digest(s)}
}

/** End-supported beam demand coefficients only: unknown actual dead load, pull
 * force, support weight, and section E/I prevent selecting a real beam, rail,
 * anchor, connection or floor loading. No candidate may reach physical acceptance. */
export function evaluateFeederSupport(source:FeederSupportSource,span:FeederSpan,expectedSourceIdentity:string){
 const {identity,...s}=source
 if(!identity||identity!==expectedSourceIdentity||identity!==digest(s))throw Error('IAS_FEEDER_SUPPORT_STALE_SOURCE')
 validateSource(s)
 if(!span.id||!xyz(span.startMm)||!xyz(span.endMm)||!['independent-end-support','bridge-soffit-support'].includes(span.supportMode)||span.startMm[1]!==span.endMm[1]||span.startMm[2]!==span.endMm[2]||span.startMm[0]===span.endMm[0]||span.startMm[2]<=0)throw Error('IAS_FEEDER_SUPPORT_INVALID_SPAN')
 const x0=Math.min(span.startMm[0],span.endMm[0]),x1=Math.max(span.startMm[0],span.endMm[0]),y=span.startMm[1],z=span.startMm[2],L=(x1-x0)/1000
 const v=s.entranceVoidMm,b=s.firstFloorBridgeMm,voidOverlapMm=projection(v,y,x0,x1),bridgeOverlapMm=projection(b,y,x0,x1)
 const spanWithinBridge=x0>=b[0]&&x1<=b[2]&&isInside(y,b[1],b[3])
 const voidInteriorOverlapMm=isInside(y,v[1],v[3])?voidOverlapMm:0
 const bridgeEdgeContactMm=(y===b[1]||y===b[3])?bridgeOverlapMm:0
 const sideSupportEndpointReservations=( [x0,x1] as const).map(x=>({xMm:x,inEachPatch:s.bridgeSideSupportPatchesXMm.map(p=>touches(x,...p)),betweenSupportAxes:isInside(y,...s.bridgeSupportAxesYMm),actualBearingQualified:false}))
 const boundaryCrossings=s.boundaries.flatMap<FeederBoundaryCrossing>(w=>{
  const vertical=w.aMm[0]===w.bMm[0],i=vertical?1:0,lo=Math.min(w.aMm[i],w.bMm[i]),hi=Math.max(w.aMm[i],w.bMm[i])
  if(vertical){
   const crossedMm=lenOverlap(x0,x1,...w.coreIntervalMm)
   if(!touches(y,lo,hi)||crossedMm===0)return []
   return [{id:w.id,role:w.role,intersection:'crosses-core-plan' as const,coreOverlapMm:crossedMm,atOpeningProjection:w.openingsMm.some(h=>touches(y,...h)),openingHeightAndClosureQualified:false,acousticAndFireRestorationQualified:false}]
  }
  const crossedMm=lenOverlap(x0,x1,lo,hi)
  if(!touches(y,...w.coreIntervalMm)||crossedMm===0)return []
  return [{id:w.id,role:w.role,intersection:'shares-core-plan' as const,coreOverlapMm:crossedMm,atOpeningProjection:w.openingsMm.some(h=>lenOverlap(x0,x1,...h)>0),openingHeightAndClosureQualified:false,acousticAndFireRestorationQualified:false}]
 })
 const issues:string[]=[]
 if(span.supportMode==='bridge-soffit-support'&&!spanWithinBridge)issues.push('continuous-bridge-soffit-unavailable')
 if(span.supportMode==='bridge-soffit-support'&&z>=s.ordinaryCeilingZMm)issues.push('not-below-visible-ordinary-ceiling-reference')
 if(voidInteriorOverlapMm>0)issues.push('entrance-void-has-no-first-floor-ceiling-or-slab')
 if(bridgeEdgeContactMm>0)issues.push('bridge-edge-only-not-anchor-territory')
 if(boundaryCrossings.length)issues.push('actual-boundary-crossings-and-complete-restoration-unqualified')
 if(boundaryCrossings.some(w=>w.atOpeningProjection))issues.push('opening-plan-intersection-does-not-authorise-a-door-head-route')
 issues.push('actual-support-loads-fixings-restraints-and-physical-fit-unqualified')
 return {
  schema:'ias-feeder-support/1' as const,sourceIdentity:identity,applicabilityDigest:digest({identity,span}),span,
  geometry:{spanLengthMm:1000*L,voidOverlapMm,voidInteriorOverlapMm,bridgeOverlapMm,bridgeEdgeContactMm,spanWithinBridge,sideSupportEndpointReservations,
   firstFloorRcZMm:s.firstFloorRcZMm,ordinaryCeilingZMm:spanWithinBridge?s.ordinaryCeilingZMm:null,nominalFirstFloorRcToCeilingMm:spanWithinBridge?s.firstFloorRcZMm[0]-s.ordinaryCeilingZMm:null,
   centreToFirstFloorRcSoffitMm:spanWithinBridge?s.firstFloorRcZMm[0]-z:null,centreToProtectedRoofBottomMm:voidInteriorOverlapMm>0?s.protectedRoofZMm[0]-z:null,
   groundFloorRcZMm:s.groundFloorRcZMm,groundSupportZMm:s.groundSupportZMm,protectedRoofZMm:s.protectedRoofZMm},
  unitDemand:{basis:'Ideal simply supported whole span, constant G/UDL or a central point load only; axial pull/torsion, local support reactions, loaded fixing/grip and real section not evaluated.',spanMetres:L,
   uniformPerKnPerM:{reactionEachKn:L/2,maximumMomentKnM:L*L/8,deflectionMetresTimesEI:5*L**4/384},
   centralPointPerKn:{reactionEachKn:.5,maximumMomentKnM:L/4,deflectionMetresTimesEI:L**3/48}},
  boundaryCrossings,protectedRouteScope:s.protectedRouteScope,issues,
  status:(span.supportMode==='bridge-soffit-support'&&(!spanWithinBridge||z>=s.ordinaryCeilingZMm)?'SUPPORT_TOPOLOGY_REJECTED':'SUPPORT_RESERVATION_HELD') as 'SUPPORT_TOPOLOGY_REJECTED'|'SUPPORT_RESERVATION_HELD',
  hold:{conditionalGeometryOnly:true,qualifiedSupport:false,qualifiedPermanentLoad:false,qualifiedPullAndTemporaryRestraint:false,qualifiedBridgeAnchors:false,qualifiedGroundFixing:false,qualifiedFireAcousticClosure:false,concealedDoorHeadRouteAdmitted:false,physicalAcceptance:false,sourceAdopted:false},
 }
}
export type FeederSupportResult=ReturnType<typeof evaluateFeederSupport>
