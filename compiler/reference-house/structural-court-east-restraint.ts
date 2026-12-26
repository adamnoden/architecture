import { sha256SemanticFingerprint as digest } from '../core/identity.js'
export type XY = readonly [number, number]
export type Rect = readonly [number, number, number, number]
export type Box = readonly [number, number, number, number, number, number]
const method = 'str-court-east-restraint/1' as const
const jointId = 'portal-court/east' as const
const p1Id = 'east-gallery-north/P1' as const
const openingId = `${p1Id}/formed-through-opening` as const
const troughId = `${p1Id}/formed-top-recess` as const
interface Unit { readonly id:string; readonly rect:Rect; readonly type:string; readonly direction:string; readonly bearings:readonly {readonly supportId:string;readonly nominalMm:number;readonly afterPositionLossMm:number;readonly centreMm:number}[] }
interface Head {readonly id:string;readonly xy:XY;readonly capXY:XY;readonly capZ:XY;readonly shaftDiameter:number;readonly siteResistance:null}
interface CrossBeam {readonly a:XY;readonly b:XY;readonly width:number;readonly z:XY;readonly start:string;readonly end:string}
interface Girder {readonly datum:number;readonly extent:XY;readonly width:number;readonly z:XY;readonly heads:readonly {readonly id:string;readonly u:number;readonly offset:number}[];readonly endCantilevers:XY}
export interface CourtEastSource {
 readonly schema:'str-court-east-source/1'
 readonly basis:{readonly planDigest:string;readonly bindingDigest:string;readonly caseDigest:string;readonly occupiedBindingDigest:string;readonly files:Readonly<Record<string,string>>}
 readonly portal:{readonly id:typeof jointId;readonly end:{readonly reactionXYMm:XY;readonly steelContactXYXYMm:Rect;readonly padXYXYMm:Rect;readonly padTopZMm:number;readonly padBottomZMm:number;readonly wallCoreXMm:XY;readonly wallExtentYMm:XY};readonly steelTopZMm:number;readonly steelBottomZMm:number;readonly sectionId:string;readonly section:{readonly depthMm:number;readonly widthMm:number;readonly webThicknessMm:number;readonly flangeThicknessMm:number}}
 readonly floor:{readonly host:Unit;readonly neighbours:readonly Unit[];readonly plankZMm:XY;readonly camberAndSettingMm:number;readonly firstFflMm:number;readonly groundCeilingMm:number}
 readonly upperCoreRect:Rect
 readonly upperCoreId:string
 readonly upperWallStock:readonly {readonly id:string;readonly rect:Rect}[]
 readonly finishDepthMm:number
 readonly lower:{readonly heads:readonly Head[];readonly crossBeam:CrossBeam;readonly courtGirder:Girder;readonly loggiaGirder:Girder;readonly historicalComparatorOnly:true}
}
export interface CourtEastCandidate {
 readonly schema:'str-court-east-restraint-case/1';readonly units:'mm';readonly datum:'native /10 ground FFL';readonly id:typeof jointId;readonly sourceIdentity:string
 readonly ownerIntent:{readonly groundCeilingMm:3100;readonly upperCeilingMm:2750;readonly loft:false}
 readonly tie:{readonly axisXYMm:XY;readonly grossDiameterMm:number;readonly settingEachMm:number;readonly connectorWidthMm:number;readonly connectorDepthMm:number;readonly access:'below';readonly topZMm:number;readonly bottomZMm:number}
 readonly opening:{readonly id:typeof openingId;readonly rectXYXYMm:Rect}
 readonly trough:{readonly id:typeof troughId;readonly rectXYXYMm:Rect;readonly depthMm:number}
 readonly cleat:{readonly id:'portal-court/east/cleat';readonly boxXYZXYZMm:Box;readonly diaphragmBoxXYZXYZMm:Box}
 readonly gravityBridge:{readonly id:'portal-court/east/upper-gravity-bridge';readonly boxXYZXYZMm:Box;readonly westSeatBoxXYZXYZMm:Box;readonly eastSeatBoxXYZXYZMm:Box}
 readonly receiver:{readonly id:'P37';readonly headCentreXYMm:XY;readonly requiredReserveMm:number;readonly commonCapUnion:boolean}
}
const finite=(x:unknown,n:number):x is readonly number[]=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite)
const rect=(r:unknown):r is Rect=>finite(r,4)&&r[0]<r[2]&&r[1]<r[3]
const box=(r:unknown):r is Box=>finite(r,6)&&r[0]<r[3]&&r[1]<r[4]&&r[2]<r[5]
const pos=(a:number)=>Number.isFinite(a)&&a>0
const contains=(a:Rect,b:Rect)=>a[0]<=b[0]&&a[1]<=b[1]&&a[2]>=b[2]&&a[3]>=b[3]
const intersection=(a:Rect,b:Rect):Rect|null=>{const v:Rect=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return rect(v)?v:null}
const area=(r:Rect|null)=>r?(r[2]-r[0])*(r[3]-r[1]):0
const around=([x,y]:XY,w:number,h=w):Rect=>[x-w/2,y-h/2,x+w/2,y+h/2]
const reserve=(o:Rect,i:Rect)=>Math.min(i[0]-o[0],i[1]-o[1],o[2]-i[2],o[3]-i[3])
const plan=(b:Box):Rect=>[b[0],b[1],b[3],b[4]]
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7
function exact(o:unknown,k:readonly string[]) {return o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))}
export function admitCourtEastCandidate(input:unknown):CourtEastCandidate {
 if(!exact(input,['schema','units','datum','id','sourceIdentity','ownerIntent','tie','opening','trough','cleat','gravityBridge','receiver']))throw new TypeError('Expected exact court-east candidate schema')
 const c=input as CourtEastCandidate,{tie,opening,trough,cleat,gravityBridge:g,receiver}=c
 if(c.schema!=='str-court-east-restraint-case/1'||c.units!=='mm'||c.datum!=='native /10 ground FFL'||c.id!==jointId||!/^[a-f0-9]{64}$/.test(c.sourceIdentity)
  ||!exact(c.ownerIntent,['groundCeilingMm','upperCeilingMm','loft'])||c.ownerIntent.groundCeilingMm!==3100||c.ownerIntent.upperCeilingMm!==2750||c.ownerIntent.loft!==false
  ||!exact(tie,['axisXYMm','grossDiameterMm','settingEachMm','connectorWidthMm','connectorDepthMm','access','topZMm','bottomZMm'])||!finite(tie.axisXYMm,2)||![tie.grossDiameterMm,tie.connectorWidthMm,tie.connectorDepthMm].every(pos)||!Number.isFinite(tie.settingEachMm)||tie.settingEachMm<0||!Number.isFinite(tie.topZMm)||!Number.isFinite(tie.bottomZMm)||tie.topZMm<=tie.bottomZMm||tie.access!=='below'
  ||!exact(opening,['id','rectXYXYMm'])||opening.id!==openingId||!rect(opening.rectXYXYMm)||!exact(trough,['id','rectXYXYMm','depthMm'])||trough.id!==troughId||!rect(trough.rectXYXYMm)||!pos(trough.depthMm)
  ||!exact(cleat,['id','boxXYZXYZMm','diaphragmBoxXYZXYZMm'])||cleat.id!=='portal-court/east/cleat'||!box(cleat.boxXYZXYZMm)||!box(cleat.diaphragmBoxXYZXYZMm)
  ||!exact(g,['id','boxXYZXYZMm','westSeatBoxXYZXYZMm','eastSeatBoxXYZXYZMm'])||g.id!=='portal-court/east/upper-gravity-bridge'||![g.boxXYZXYZMm,g.westSeatBoxXYZXYZMm,g.eastSeatBoxXYZXYZMm].every(box)
  ||!exact(receiver,['id','headCentreXYMm','requiredReserveMm','commonCapUnion'])||receiver.id!=='P37'||!finite(receiver.headCentreXYMm,2)||!pos(receiver.requiredReserveMm)||typeof receiver.commonCapUnion!=='boolean')throw new TypeError('Invalid, missing or unsupported court-east object or edit')
 return structuredClone(c)
}
export const courtEastSourceIdentity=(source:CourtEastSource)=>digest(source)
export const courtEastCandidateIdentity=(candidate:CourtEastCandidate)=>digest(candidate)
/** Atomic stable-ID edit; infeasible geometry remains available for diagnostic replay. */
export function editCourtEastOpening(input:unknown,edit:unknown) {
 const c=admitCourtEastCandidate(input)
 if(!exact(edit,['schema','units','baseRevision','objectId','rectXYXYMm']))throw new TypeError('Invalid semantic edit')
 const e=edit as {schema:string;units:string;baseRevision:string;objectId:string;rectXYXYMm:Rect}
 if(e.schema!=='str-court-east-opening-edit/1'||e.units!=='mm'||e.baseRevision!==courtEastCandidateIdentity(c)||e.objectId!==openingId)throw new Error('Stale or unsupported court-east edit target')
 return admitCourtEastCandidate({...c,opening:{...c.opening,rectXYXYMm:e.rectXYXYMm}})
}
export interface CourtEastReceipt {readonly stage:string;readonly controls:readonly string[];readonly dependsOn:readonly string[];readonly method:string;readonly settingsDigest:string;readonly resultDigest:string;readonly evidence:'comparison-only'}
const receipt=(stage:string,controls:readonly string[],dependsOn:readonly string[],settings:unknown,result:unknown):CourtEastReceipt=>({stage,controls,dependsOn,method,settingsDigest:digest({method,settings}),resultDigest:digest(result),evidence:'comparison-only'})
export function reconcileCourtEastReceipts(previous:readonly CourtEastReceipt[],current:readonly CourtEastReceipt[]) {
 return previous.map(p=>{const c=current.find(q=>q.stage===p.stage);return {stage:p.stage,state:c&&digest(c)===digest(p)?'retained' as const:'withdrawn' as const,previousResultDigest:p.resultDigest,currentResultDigest:c?.resultDigest??null}})
}
export function compileCourtEastRestraint(source:CourtEastSource,input:unknown,previous:readonly CourtEastReceipt[]=[]) {
 const candidate=admitCourtEastCandidate(input)
 if(source.schema!=='str-court-east-source/1'||source.portal.id!==jointId||source.floor.host.id!==p1Id||source.floor.host.type!=='solid-precast'||source.floor.host.direction!=='EW'||candidate.sourceIdentity!==courtEastSourceIdentity(source))throw new Error('Stale or unsupported native source binding; re-read the exact current comparison')
 const {portal,floor,lower}=source,{tie,opening,trough,cleat,gravityBridge:g,receiver}=candidate
 const {host}=floor, aperture=opening.rectXYXYMm,recess=trough.rectXYXYMm,steel=portal.end.steelContactXYXYMm,t=tie.settingEachMm
 const bearing=host.bearings.find(b=>b.supportId==='loggia-east-weather')
 if(!bearing||!lower.heads.some(h=>h.id==='P30')||!lower.heads.some(h=>h.id==='P31')||!lower.heads.some(h=>h.id===receiver.id))throw new Error('Missing stable source support/receiver IDs')
 const bearingEndX=host.rect[0]+bearing.nominalMm
 const tieGross=around(tie.axisXYMm,tie.grossDiameterMm+2*t),connector=around(tie.axisXYMm,tie.connectorWidthMm+2*t)
 const nativeBearingRect:Rect=[host.rect[0],host.rect[1],bearingEndX,host.rect[3]]
 const nominalBearingLoss=area(intersection(aperture,nativeBearingRect))
 const openingNominalMarginMm=aperture[0]-bearingEndX,openingSettingMarginMm=openingNominalMarginMm-t
 const clearanceToFinishMm=aperture[0]-(portal.end.wallCoreXMm[1]+source.finishDepthMm)
 const upperCoreOverlap=intersection(aperture,source.upperCoreRect)
 const upperStockClashes=source.upperWallStock.flatMap(w=>{const overlap=intersection(aperture,w.rect);return overlap?[{id:w.id,rect:overlap}]:[]})
 const neighbourOpeningClashes=floor.neighbours.flatMap(n=>{const overlap=intersection(aperture,n.rect);return overlap?[{id:n.id,rect:overlap}]:[]})
 const hostOuterReserveMm=reserve(host.rect,aperture)
 const connectorVerticalFits=tie.topZMm<=floor.plankZMm[1]+1e-7&&tie.topZMm-tie.connectorDepthMm>=floor.plankZMm[0]
 const openingGeometry=hostOuterReserveMm>=t&&connectorVerticalFits&&contains(host.rect,aperture)&&contains(recess,aperture)&&contains(aperture,tieGross)&&contains(aperture,connector)&&openingSettingMarginMm>=0&&clearanceToFinishMm>=t&&nominalBearingLoss===0&&neighbourOpeningClashes.length===0
 const openingCheck={aperture,tieGrossRect:tieGross,connectorRect:connector,grossOpeningAreaMm2:area(aperture),nativeBearingRect,nominalBearingLossMm2:nominalBearingLoss,openingNominalMarginMm,openingSettingMarginMm,clearanceToFinishMm,clearanceToFinishAfterSettingMm:clearanceToFinishMm-t,hostOuterReserveMm,connectorVerticalFits,connectorPackingReserveMm:reserve(aperture,connector),upperCoreOverlap,upperCoreRemovedProjectionMm2:area(upperCoreOverlap),upperStockClashes,neighbourOpeningClashes,openingGeometry,upperWallTransferRequired:upperCoreOverlap!==null||upperStockClashes.length>0,upperWallTransferAccepted:false as const,productCapacityAccepted:false as const}
 const platePlan=plan(cleat.boxXYZXYZMm),cb=cleat.boxXYZXYZMm
 const residualDepth=floor.plankZMm[1]-floor.plankZMm[0]-trough.depthMm
 const plateInsideHost=intersection(platePlan,host.rect)
 const recessBottom=floor.plankZMm[1]-trough.depthMm,adverseRecessBottom=recessBottom+floor.camberAndSettingMm
 const plateReserves={verticalMm:cb[2]-adverseRecessBottom,transverseSouthMm:platePlan[1]-recess[1]-t,transverseNorthMm:recess[3]-platePlan[3]-t,eastMm:recess[2]-platePlan[2]-t}
 const plateTouchesPortalEnd=near(cb[0],steel[2])&&Math.min(cb[4],steel[3])>Math.max(cb[1],steel[1])&&cb[2]>=portal.steelBottomZMm&&cb[5]<=portal.steelTopZMm+1e-7
 const cleatEngagesTie=contains(platePlan,around(tie.axisXYMm,tie.grossDiameterMm))&&near(tie.topZMm,cb[2])
 const db=cleat.diaphragmBoxXYZXYZMm,beamEndX=steel[2],beamY=portal.end.reactionXYMm[1]
 const diaphragmFaceEngaged=near(db[0],beamEndX)&&db[1]>=steel[1]&&db[4]<=steel[3]&&db[1]<=beamY-portal.section.webThicknessMm/2&&db[4]>=beamY+portal.section.webThicknessMm/2&&db[2]<portal.steelTopZMm-portal.section.flangeThicknessMm&&db[5]<=portal.steelTopZMm+1e-7
 const diaphragmGapToP1Mm=host.rect[0]-db[3],diaphragmGapToPadMm=db[2]-portal.end.padTopZMm
 const diaphragmContactAreaMm2=area(intersection(plan(db),platePlan))
 const diaphragmSharesCleatFootprint=diaphragmContactAreaMm2>0&&near(db[5],cb[2])
 const diaphragmGeometry=diaphragmFaceEngaged&&diaphragmGapToP1Mm>=t&&diaphragmGapToPadMm>=t&&diaphragmSharesCleatFootprint
 const pocketGeometry=contains(host.rect,recess)&&near(recess[0],host.rect[0])&&residualDepth>0&&!!plateInsideHost&&contains(recess,plateInsideHost)&&Object.values(plateReserves).every(v=>v>=0)&&plateTouchesPortalEnd&&cleatEngagesTie&&diaphragmGeometry
 const removedPanelVolumeM3=(area(aperture)*(floor.plankZMm[1]-floor.plankZMm[0])+area(recess)*trough.depthMm-area(intersection(aperture,recess))*trough.depthMm)/1e9
 const recessCheck={removedPanelVolumeM3,recess,depthMm:trough.depthMm,residualDepthMm:residualDepth,recessBottomZMm:recessBottom,adverseRecessBottomZMm:adverseRecessBottom,plateInsideHost,plateReserves,bearingTopRecessAreaMm2:area(intersection(recess,nativeBearingRect)),plateTouchesPortalEnd,cleatEngagesTie,diaphragmFaceEngaged,diaphragmGapToP1Mm,diaphragmGapToPadMm,diaphragmContactAreaMm2,diaphragmSharesCleatFootprint,diaphragmGeometry,connectorVerticalExtent:[tie.topZMm-tie.connectorDepthMm,tie.topZMm],pocketGeometry,reducedDepthBearingQualified:false as const,completeAccessAndToolEnvelopeProved:false as const,connectionCapacityAccepted:false as const}
 const gb=g.boxXYZXYZMm,west=g.westSeatBoxXYZXYZMm,east=g.eastSeatBoxXYZXYZMm
 const bridgePlan=plan(gb),westPlan=plan(west),eastPlan=plan(east)
 const leftAxis=(west[0]+west[3])/2,rightAxis=(east[0]+east[3])/2,loadAxis=(aperture[0]+aperture[2])/2
 const rightUnit=(loadAxis-leftAxis)/(rightAxis-leftAxis),leftUnit=1-rightUnit
 const westSeatMarginMm=reserve(steel,westPlan),eastSeatMarginMm=reserve(host.rect,eastPlan)
 const westToCleatMm=cb[0]-west[3],eastToOpeningMm=east[0]-aperture[2],eastToRecessMm=east[0]-recess[2]
 const disturbed=intersection(recess,source.upperCoreRect)
 const bridgeCoversRecessCore=!!disturbed&&bridgePlan[0]<=disturbed[0]&&bridgePlan[2]>=disturbed[2]&&bridgePlan[1]<=disturbed[1]&&bridgePlan[3]>=disturbed[3]
 const adjacentStockProjectionOverlaps=source.upperWallStock.flatMap(w=>{const i=intersection(bridgePlan,w.rect);return i?[{id:w.id,rect:i,areaMm2:area(i)}]:[]})
 const adjacentDivider=source.upperWallStock.find(w=>w.id==='FIRST/rear-divider')
 const dividerGapMm=adjacentDivider?adjacentDivider.rect[1]-source.upperCoreRect[3]:null
 const dividerIndependentSettingDeficitMm=dividerGapMm===null?null:Math.max(0,2*t-dividerGapMm)
 const bridgeGeometry=contains(bridgePlan,westPlan)&&contains(bridgePlan,eastPlan)&&westSeatMarginMm>=t&&eastSeatMarginMm>=t&&westToCleatMm>=t&&eastToOpeningMm>=t&&eastToRecessMm>=t&&near(west[2],portal.steelTopZMm)&&near(east[2],floor.plankZMm[1])&&near(west[5],gb[2])&&near(east[5],gb[2])&&gb[5]<=floor.firstFflMm&&bridgePlan[1]<=source.upperCoreRect[1]&&bridgePlan[3]>=source.upperCoreRect[3]&&bridgePlan[0]<=aperture[0]&&bridgePlan[2]>=aperture[2]&&bridgeCoversRecessCore&&leftUnit>=0&&rightUnit>=0&&gb[2]-cb[5]>=floor.camberAndSettingMm&&gb[2]-floor.plankZMm[1]-floor.camberAndSettingMm-25>=0
 const gravityBridgeCheck={bridgePlan,westPlan,eastPlan,westSeatMarginMm,eastSeatMarginMm,westToCleatMm,eastToOpeningMm,eastToRecessMm,disturbedUpperCoreRect:disturbed,adjacentStockProjectionOverlaps,dividerGapMm,dividerIndependentSettingDeficitMm,adjacentWallTransferAccepted:false as const,bridgeCoversRecessCore,verticalClearanceAfterCamberSettingMm:gb[2]-cb[5]-floor.camberAndSettingMm,highestPlankToLowestBridgeMm:gb[2]-floor.plankZMm[1]-floor.camberAndSettingMm-25,unitLoadAxisMm:loadAxis,unitSeatAxesMm:[leftAxis,rightAxis],unitReactionsKn:[leftUnit,rightUnit],unitForceResidualKn:leftUnit+rightUnit-1,unitMomentResidualKnm:(leftUnit*leftAxis+rightUnit*rightAxis-loadAxis)/1000,bridgeGeometry,actualUpperWallTransferRecomputed:false as const,gravityBridgeCapacityAccepted:false as const}
 const oldHead=lower.heads.find(h=>h.id===receiver.id)!,existing=lower.heads.find(h=>h.id==='P30')!,northHead=lower.heads.find(h=>h.id==='P31')!
 const oldRect=around(oldHead.xy,...oldHead.capXY),headRect=around(receiver.headCentreXYMm,...oldHead.capXY),existingRect=around(existing.xy,...existing.capXY),anchorReserve=around(tie.axisXYMm,2*receiver.requiredReserveMm)
 const capOverlap=intersection(existingRect,headRect),oldOverlap=intersection(existingRect,oldRect)
 const headSeparation=lower.heads.filter(h=>h.id!==receiver.id).map(h=>{
   const dx=Math.abs(h.xy[0]-receiver.headCentreXYMm[0]),dy=Math.abs(h.xy[1]-receiver.headCentreXYMm[1]),r=(h.shaftDiameter+oldHead.shaftDiameter)/2
   return {id:h.id,shaftClearanceMm:Math.hypot(dx,dy)-r,adverseShaftClearanceMm:Math.hypot(Math.max(dx-2*t,0),Math.max(dy-2*t,0))-r,capOverlapRect:intersection(around(h.xy,...h.capXY),headRect)}
 })
 const otherCapClashes=headSeparation.filter(h=>h.id!=='P30'&&h.capOverlapRect!==null)
 const shiftedCrossBeam={...lower.crossBeam,b:[receiver.headCentreXYMm[0],lower.crossBeam.b[1]] as XY}
 const shiftedCourtGirder={...lower.courtGirder,heads:lower.courtGirder.heads.map(h=>h.id===receiver.id?{...h,u:receiver.headCentreXYMm[1],offset:receiver.headCentreXYMm[0]-lower.courtGirder.datum}:h),endCantilevers:[lower.courtGirder.endCantilevers[0],lower.courtGirder.extent[1]-receiver.headCentreXYMm[1]] as XY}
 const union=area(existingRect)+area(headRect)-area(capOverlap),oldUnion=area(existingRect)+area(oldRect)-area(oldOverlap),capDepth=oldHead.capZ[1]-oldHead.capZ[0]
 const shaftFinishMarginMm=tie.axisXYMm[0]-tie.grossDiameterMm/2-t-(portal.end.wallCoreXMm[1]+source.finishDepthMm)
 const tieEngagesCapDepth=tie.bottomZMm>oldHead.capZ[0]&&tie.bottomZMm<oldHead.capZ[1]
 const crossBeamPlan:Rect=[shiftedCrossBeam.a[0],shiftedCrossBeam.a[1]-shiftedCrossBeam.width/2,shiftedCrossBeam.b[0],shiftedCrossBeam.b[1]+shiftedCrossBeam.width/2]
 const crossBeamCapCoverageResidualMm2=area(crossBeamPlan)-area(intersection(crossBeamPlan,existingRect))-area(intersection(crossBeamPlan,headRect))+(capOverlap?area(intersection(crossBeamPlan,capOverlap)):0)
 const receiverGeometry=reserve(headRect,anchorReserve)>=t&&shaftFinishMarginMm>=0&&tieEngagesCapDepth&&near(crossBeamCapCoverageResidualMm2,0)&&headSeparation.every(h=>h.adverseShaftClearanceMm>=150)&&otherCapClashes.length===0&&(!capOverlap||receiver.commonCapUnion)&&shiftedCrossBeam.b[1]===receiver.headCentreXYMm[1]&&near(shiftedCourtGirder.endCantilevers[1],0)&&Math.abs(receiver.headCentreXYMm[0]-lower.courtGirder.datum)<lower.courtGirder.width/2
 const receiverCheck={oldHeadRect:oldRect,proposedHeadRect:headRect,existingP30Rect:existingRect,anchorReserveRect:anchorReserve,anchorReserveMarginMm:reserve(headRect,anchorReserve),shaftFinishMarginMm,tieEngagesCapDepth,crossBeamPlan,crossBeamCapCoverageResidualMm2,capOverlapRect:capOverlap,capOverlapAreaMm2:area(capOverlap),capUnionAreaMm2:union,oldCapOverlapAreaMm2:area(oldOverlap),oldCapUnionAreaMm2:oldUnion,capUnionVolumeM3:union*capDepth/1e9,minimumAdverseShaftClearanceMm:Math.min(...headSeparation.map(h=>h.adverseShaftClearanceMm)),oldCapUnionVolumeM3:oldUnion*capDepth/1e9,headSeparation,otherCapClashes,shiftedCrossBeam,shiftedCourtGirder,receiverGeometry,monolithicUnionRequired:capOverlap!==null,substructureContinuityQualified:false as const,siteResistanceAccepted:false as const}
 // Vertical unit wrench only; exact equilibrium for three declared axes, not stiffness or pile resistance.
 function weights(a:XY,b:XY,c:XY,p:XY) {
   const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
   if(Math.abs(det)<1e-7)return null
   const wb=((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))/det
   const wc=((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/det
   const w=[1-wb-wc,wb,wc],pts=[a,b,c]
   return {weights:w,forceResidualKn:w.reduce((s,v)=>s+v,0)-1,firstMomentResidualKnm:[0,1].map(i=>(w.reduce((s,v,j)=>s+v*pts[j][i],0)-p[i])/1000)}
 }
 const nominal=weights(existing.xy,receiver.headCentreXYMm,northHead.xy,tie.axisXYMm)
 const points=[existing.xy,receiver.headCentreXYMm,northHead.xy,tie.axisXYMm]
 const cornerRows=Array.from({length:256},(_,i)=>points.map(([x,y],j)=>[x+((i&(1<<(2*j)))?t:-t),y+((i&(1<<(2*j+1)))?t:-t)] as XY)).map(p=>weights(p[0],p[1],p[2],p[3]))
 const lowerUnit={headIds:['P30','P37','P31'],nominal,cornerCount:cornerRows.length,minReactionKn:cornerRows.some(r=>!r)?null:[0,1,2].map(i=>Math.min(...cornerRows.map(r=>r!.weights[i]))),signReversesForUplift:true,siteResistanceAccepted:false as const}
 const dx=tie.axisXYMm[0]-steel[2],dy=tie.axisXYMm[1]-portal.end.reactionXYMm[1]
 const unitProbe={scope:'synthetic vertical 1 kN; no roof or product action',forceResidualKn:0,beamEndToTieOffsetXYMm:[dx,dy],localMomentKnm:[dy===0?0:-dy/1000,dx/1000,0],balancingCoupleKnm:[dy/1000,dx===0?0:-dx/1000,0],momentResidualKnm:[0,0,0],reactionAxisToTieOffsetXYMm:[tie.axisXYMm[0]-portal.end.reactionXYMm[0],dy],anchorToP37AppliedUpliftMomentKnm:[(tie.axisXYMm[1]-receiver.headCentreXYMm[1])/1000,-(tie.axisXYMm[0]-receiver.headCentreXYMm[0])/1000,0],lowerUnit,actualForceMomentEnvelopeAccepted:false as const}
 const control={unitId:'east-gallery/P4',sourceUnit:floor.neighbours.find(n=>n.id==='east-gallery/P4')??null,scope:'unchanged source unit geometry only; no whole-floor acceptance'}
 const diagnostics:string[]=[]
 if(!openingGeometry)diagnostics.push('COURT_EAST_FORMED_OPENING_GEOMETRY_FAIL')
 if(openingCheck.upperWallTransferRequired)diagnostics.push('COURT_EAST_UPPER_WALL_TRANSFER_UNRESOLVED')
 if(!pocketGeometry)diagnostics.push('COURT_EAST_CLEAT_RECESS_GEOMETRY_FAIL')
 if(adjacentStockProjectionOverlaps.length)diagnostics.push('COURT_EAST_ADJACENT_WALL_TRANSFER_UNRESOLVED')
 if(!bridgeGeometry)diagnostics.push('COURT_EAST_UPPER_GRAVITY_BRIDGE_GEOMETRY_FAIL')
 if(!receiverGeometry||!lowerUnit.minReactionKn||lowerUnit.minReactionKn.some(v=>v<0))diagnostics.push('COURT_EAST_RECEIVER_GEOMETRY_FAIL')
 diagnostics.push('COURT_EAST_REDUCED_BEARING_PRODUCT_HELD','COURT_EAST_DRY_ACCESS_AND_CONNECTION_HELD','COURT_EAST_RECEIVER_AND_SIGNED_ACTIONS_HELD')
 const checks={opening:openingCheck,clearances:recessCheck,gravityBridge:gravityBridgeCheck,receiver:receiverCheck,unitProbe,control}
 const receipts=[
  receipt('opening',['candidate.opening','candidate.trough.rectXYXYMm','candidate.tie'],['source.floor','source.portal.end','source.upperCoreRect','source.upperWallStock','source.finishDepthMm'],{binding:source.basis,host,neighbours:floor.neighbours,portalEnd:portal.end,upperCore:source.upperCoreRect,upperWallStock:source.upperWallStock,finish:source.finishDepthMm,opening,recess,tie},openingCheck),
  receipt('cleat-recess',['candidate.opening','candidate.trough','candidate.cleat','candidate.tie'],['source.portal','source.floor'],{binding:source.basis,portal,host,plankZ:floor.plankZMm,camber:floor.camberAndSettingMm,opening,trough,cleat,tie},recessCheck),
  receipt('gravity-bridge',['candidate.gravityBridge','candidate.opening','candidate.trough','candidate.cleat','candidate.tie.settingEachMm'],['source.portal','source.floor','source.upperCoreRect','source.upperWallStock'],{binding:source.basis,portal,floor,upperCore:source.upperCoreRect,upperWallStock:source.upperWallStock,g,opening,trough,cleat,t},gravityBridgeCheck),
  receipt('receiver',['candidate.receiver','candidate.tie.axisXYMm','candidate.tie.settingEachMm'],['source.lower'],{binding:source.basis,lower,receiver,axis:tie.axisXYMm,t,bottomZMm:tie.bottomZMm,grossDiameterMm:tie.grossDiameterMm},receiverCheck),
  receipt('unit-probe',['candidate.tie.axisXYMm','candidate.tie.settingEachMm','candidate.receiver.headCentreXYMm'],['source.portal.end','source.lower'],{binding:source.basis,end:portal.end,lower,axis:tie.axisXYMm,head:receiver.headCentreXYMm,t},unitProbe),
  receipt('unrelated-source-unit',[],['source.floor.neighbours/east-gallery/P4'],{binding:source.basis,sourceUnit:control.sourceUnit},control),
 ]
 return {schema:'str-court-east-restraint-replay/1' as const,source,candidate,revision:courtEastCandidateIdentity(candidate),checks,receipts,previousEvidence:reconcileCourtEastReceipts(previous,receipts),diagnostics,evidence:{scope:'candidate comparison only',ownerUpperFlatCeilingZMm:floor.firstFflMm+candidate.ownerIntent.upperCeilingMm,ownerNoLoft:true,architecturalSelectionAdopted:false as const,structuralAdequacyAccepted:false as const,constructionReadiness:false as const}}
}
