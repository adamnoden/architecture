import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readReentrySources,compileHaunchReentry} from './court-east-haunch-reentry.mjs'

// Isolated finite comparison, not qualified product, strength or physical task.
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const rd=x=>+x.toFixed(6)
const positive=x=>Number.isFinite(x)&&x>0
const margin=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],b[2]-a[2],b[3]-a[3])
const box=(x,y,z)=>[x[0],y[0],z[0],x[1],y[1],z[1]]
const iv=(p,w)=>[p-w/2,p+w/2]
const rect=r=>[r[0],r[1],r[0]+r[2],r[1]+r[3]]
export const trial=Object.freeze(JSON.parse(readFileSync(new URL('court-east-rail-renewal-inputs.json',import.meta.url),'utf8')))
export const readRailRenewalSources=readReentrySources
function receipt(stage,input,result){return {stage,inputDigest:digest(input),resultDigest:digest(result)}}
export function compileRailRenewal(records,c=trial,previous){
 const reentry=compileHaunchReentry(records)
 const water=JSON.parse(records.water.bytes),mat=JSON.parse(records.joint.bytes),restraint=JSON.parse(records.restraint.bytes)
 const w=water.renewal,j=w.joint,r=j.railReference,p=water.passage,d=reentry.reentry.supportReentry.railDropTrial
 const h=c.head,k=c.pin,s=c.seat,t=c.tool,q=c.preconditions
 assert.equal(c.schema,trial.schema,'Wrong renewal schema')
 const validate=(m,v,path)=>{
  if(typeof m==='number'){assert(Number.isFinite(v),'Malformed '+path);if(m>0&&!/verticalOffsetMm|cheekSlotCentreAbovePinMm/.test(path))assert(v>0,'Nonpositive '+path);return}
  if(Array.isArray(m)){assert(Array.isArray(v)&&m.length===v.length,'Malformed '+path);m.forEach((z,i)=>validate(z,v[i],path+'.'+i));return}
  assert(typeof v===typeof m,'Malformed '+path)
  if(m&&typeof m==='object'){assert(v&&Object.keys(v).length===Object.keys(m).length,'Malformed '+path);Object.entries(m).forEach(([k,z])=>validate(z,v[k],path+'.'+k))}
 }
 for(const n of ['head','pin','seat','tool'])validate(trial[n],c[n],n)
 assert(t.toolShopRelativeMm>=trial.tool.toolShopRelativeMm,'Weakened tool setting')
 assert(c.settingEachMm>=10&&c.clearanceReserveMm>=25&&c.shopRelativeMm>=1,'Weakened settings')
 assert(Number.isInteger(t.horizontalSegments)&&Number.isInteger(t.verticalSegments)&&t.horizontalSegments>=2&&t.verticalSegments>=2&&t.horizontalCollapsedMm>t.horizontalOverlapMm&&t.verticalCollapsedMm>t.verticalOverlapMm,'Invalid telescopic tool')
 assert.deepEqual(j,mat.preferredJoint,'Unbound MAT joint')
 const S=2*c.settingEachMm,R=S+c.clearanceReserveMm
 const [x,y]=d.supportXYMm,axis=Math.max(...r.axesY),ry=iv(axis,r.sectionNS),[bx0,bz0]=p.bedEnds[0],[bx1,bz1]=p.bedEnds[1]
 assert(r.supportX.includes(x)&&r.sidePostY.includes(y),'Changed station')
 const bed=u=>bz0+(u-bx0)*(bz1-bz0)/(bx1-bx0),top=u=>bed(u)+r.topRelativeBed,bottom=u=>top(u)-r.sectionVertical
 const girder=restraint.checks.receiver.shiftedCourtGirder,gx=iv(girder.datum,girder.width),gp=[gx[0],girder.extent[0],gx[1],girder.extent[1]]
 const hx=iv(x,h.plateXYDepthMm[0]),hy=iv(y,h.plateXYDepthMm[1]),hz=[girder.z[0]-h.plateXYDepthMm[2],girder.z[0]]
 const rods=[-1,1].flatMap(i=>[-1,1].map(l=>{
  const X=x+i*h.anchorOffsetsMm[0],Y=y+l*h.anchorOffsetsMm[1],a=iv(X,h.anchorPositiveHeadXYDepthMm[0]),b=iv(Y,h.anchorPositiveHeadXYDepthMm[1]),z=[girder.z[0]+h.anchorLengthMm,girder.z[0]+h.anchorLengthMm+h.anchorPositiveHeadXYDepthMm[2]]
  return {axisXYMm:[X,Y],rodZMm:[hz[0],z[0]],diameterMm:h.anchorDiameterMm,positiveHeadBox:box(a,b,z),planMarginAfterSettingMm:margin([a[0],b[0],a[1],b[1]],gp)-S,topCoverBudgetMm:girder.z[1]-z[1]-S}
 }))
 const head={plateBox:box(hx,hy,hz),girderPlan:gp,girderZ:girder.z,plateEdgeAfterSettingMm:margin([hx[0],hy[0],hx[1],hy[1]],gp)-S,plateToMovingAfter45Mm:hy[0]-j.completeCouplingY[1]-R,rods,retainedDropPlan:d.proposedDropPlan,flushGrooveWeldMouthMm:h.flushWeldMouthMm,flushGrooveWeldDepthMm:h.flushWeldDepthMm,actualConcreteCapacityAccepted:false}
 const sx=iv(x,s.lengthXmm),sy=[ry[0]-s.tongueSouthMm,ry[1]],pickup=sy[0]+s.pickupFromSouthMm,st=sx.map(bottom),depth=s.minDepthMm+(sy[1]-sy[0])*s.slope
 const sz=[Math.min(...st)-depth,Math.max(...st)],slideZ=sz.map(v=>v-s.slideMm*s.slope),slideY=sy.map(v=>v-s.slideMm)
 const py=[ry[0]-k.sideSpacingMm-k.cheekThicknessMm,ry[1]+k.sideSpacingMm+k.cheekThicknessMm]
 const sleeveZ=top(x)-k.axisBelowRailTopMm,pinZ=sleeveZ+k.verticalOffsetMm,slotZ=pinZ+k.cheekSlotCentreAbovePinMm,bore=(k.sleeveInnerMm-k.diameterMm)/2
 const pinEnds=[py[0]-k.endExtensionMm,py[1]+k.endExtensionMm],retainers=[box(iv(x,k.retainerDiameterMm),[pinEnds[0],pinEnds[0]+k.retainerDepthMm],iv(pinZ,k.retainerDiameterMm)),box(iv(x,k.retainerDiameterMm),[pinEnds[1]-k.retainerDepthMm,pinEnds[1]],iv(pinZ,k.retainerDiameterMm))]
 const pin={pinAxialY:pinEnds,retainerBoxes:retainers,retainerShoulderReserveMm:(k.retainerDiameterMm-k.slotHeightMm)/2-c.shopRelativeMm,retainerCheekAxialGapMm:k.endExtensionMm-k.retainerDepthMm,retainerTopToMovingAfter45Mm:top(x)-(pinZ+k.retainerDiameterMm/2)-R,initialPinInsertionY:[pinEnds[0]-(pinEnds[1]-pinEnds[0]),pinEnds[1]],initialPinInsertionOnlyBeforeEBody:true,railY:ry,railTube:[r.sectionNS,r.sectionVertical,r.wall],sleeveZ,pinZ,slotZ,cheekDownGapMm:(pinZ-k.diameterMm/2)-(slotZ-k.slotHeightMm/2),cheekUpGapMm:(slotZ+k.slotHeightMm/2)-(pinZ+k.diameterMm/2),measuredPairSettingMm:k.commonMeasuredPinSlotJigMm,cheekY:[[py[0],ry[0]-k.sideSpacingMm],[ry[1]+k.sideSpacingMm,py[1]]],cheekZ:[top(x)-k.cheekBottomBelowRailMm,top(x)-k.cheekTopBelowRailMm],bottomLigamentMm:r.sectionVertical-k.axisBelowRailTopMm-k.sleeveOuterMm/2,topLigamentMm:k.axisBelowRailTopMm-k.sleeveOuterMm/2,downGapMm:bore-k.verticalOffsetMm,upGapMm:bore+k.verticalOffsetMm,
 longitudinalReserveMm:(k.slotLengthMm-k.diameterMm)/2-k.longitudinalSettingMm-k.movementMm,cheekLowerLigamentMm:k.cheekBottomBelowRailMm-k.axisBelowRailTopMm+k.verticalOffsetMm+k.cheekSlotCentreAbovePinMm-k.slotHeightMm/2,cheekUpperLigamentMm:k.axisBelowRailTopMm-k.verticalOffsetMm-k.cheekSlotCentreAbovePinMm-k.slotHeightMm/2-k.cheekTopBelowRailMm,sidePlayMm:k.sideSpacingMm-k.sideSpacerMm,cheekTopToMovingAfter45Mm:k.cheekTopBelowRailMm-R,sleeveTopToMovingAfter45Mm:k.axisBelowRailTopMm-k.sleeveOuterMm/2-R,closed:k.closed,
 loadPath:'Rail shop sleeve to permanently retained closed pin, double cheek to permanent low return/drop/plate and headed rods. No removable seat in this path. Actual down contact must be measured before release. Slot free travel is not longitudinal resistance.'}
 const [chamberUpperDepth,chamberLowerDepth]=s.collarChamberDepthRangeMm
 const localShoeDepth=s.minDepthMm+(sy[1]-pickup)*s.slope, collarTravel=chamberLowerDepth-chamberUpperDepth-s.collarDepthMm
 const lockGeometry={localShoeDepthMm:localShoeDepth,chamberDiameterMm:s.collarChamberDiameterMm,chamberZ:[bottom(x)-chamberLowerDepth,bottom(x)-chamberUpperDepth],collarEngagedZ:[bottom(x)-chamberLowerDepth,bottom(x)-chamberLowerDepth+s.collarDepthMm],collarRaisedZ:[bottom(x)-chamberLowerDepth+s.releaseStrokeMm,bottom(x)-chamberLowerDepth+s.collarDepthMm+s.releaseStrokeMm],
  collarTravelMm:collarTravel,upperShoulderContactResidualMm:collarTravel-s.releaseStrokeMm,chamberRadialFitAfterShopMm:(s.collarChamberDiameterMm-s.collarMm)/2-c.shopRelativeMm,bottomWebMm:localShoeDepth-chamberLowerDepth-c.shopRelativeMm,upperWebMm:chamberUpperDepth-c.shopRelativeMm,edgeWebMm:Math.min(s.lengthXmm/2,pickup-sy[0],sy[1]-pickup)-s.collarChamberDiameterMm/2-c.shopRelativeMm,
  neckAvailableBeforeReleaseMm:s.raisedEyeMm-s.releaseStrokeMm-s.lockHeadDepthMm,neckToJawReserveMm:s.raisedEyeMm-s.releaseStrokeMm-s.lockHeadDepthMm-t.jawDepthMm-2*c.shopRelativeMm}
 const guide=[sy[0]-s.slideMm-s.guideEndMarginMm,sy[1]+s.guideEndMarginMm]
 const seat={lockGeometry,bodyBox:box(sx,sy,sz),bearingPlan:[sx[0],ry[0],sx[1],ry[1]],bearingTopZByX:st,maxDepthMm:depth,guideY:guide,guideMinZ:slideZ[0]-8,guideWidthMm:s.guideWidthMm,guideSideAfterShopMm:(s.guideWidthMm-s.lengthXmm)/2-c.shopRelativeMm,guideSouthReserveMm:slideY[0]-guide[0],bearingOverlapAfterSettingMm2:Math.max(0,s.lengthXmm-S)*Math.max(0,r.sectionNS-S),pickupXY:[x,pickup],slideSouthMm:s.slideMm,slideDownMm:s.slideMm*s.slope,withdrawnBox:box(sx,slideY,slideZ),withdrawnRailClearAfter45Mm:ry[0]-slideY[1]-R,eyeToMovingAfter45Mm:r.sectionVertical-s.raisedEyeMm-R,
 lockClearMm:s.releaseStrokeMm-s.engagementMm,collarReserveMm:(s.collarMm-s.lockBoreMm)/2-c.shopRelativeMm,toolLatchReserveMm:(s.lockHeadMm-s.latchBoreMm)/2-c.shopRelativeMm,
 supportScope:'Permanent 1:10 descending ledge supports the wedge-bottom shoe through the south translation. Captive lock is lifted from fixed ledge, not separated from shoe; closed tool latch is retained before lock withdrawal. Primary seat is not relied on once its face moves away from the independently contacted pin.'}
 // Both cheeks genuinely connect around the continuous rail. No solid
 // bar crosses it; flanking uprights stand outside the central guide.
 const fx=[[x-75,x-45],[x+45,x+75]],rz=[seat.guideMinZ-20,seat.guideMinZ],fy=[guide[0],d.proposedDropPlan[3]]
 const ledgeTop=(X,Y)=>bottom(X)-s.minDepthMm-s.slope*(sy[1]-Y)
 const ledgeXY=iv(x,s.guideWidthMm),ledgeTopVertices=ledgeXY.flatMap(X=>guide.map(Y=>[X,Y,ledgeTop(X,Y)]))
 const guideSideX=[[ledgeXY[0]-s.guideSideThicknessMm,ledgeXY[0]],[ledgeXY[1],ledgeXY[1]+s.guideSideThicknessMm]]
 const guideSideBoxes=guideSideX.map(X=>box(X,guide,[rz[1],Math.max(...ledgeTopVertices.map(v=>v[2]))+s.guideLipHeightMm]))
 const fork={guideSideBoxes,lockLedgeThicknessMm:ledgeTop(x,pickup)-rz[1]-s.engagementMm,ledgeTopVertices,ledgeMinThicknessMm:Math.min(...ledgeTopVertices.map(v=>v[2]))-rz[1],matchedUndersideResidualMm:Math.max(...sx.flatMap(X=>sy.map(Y=>Math.abs(ledgeTop(X,Y)-s.slideMm*s.slope-ledgeTop(X,Y-s.slideMm))))),returnBox:box([fx[0][0],fx[1][1]],fy,rz),
  risers:fx.flatMap(xx=>pin.cheekY.map(yy=>box(xx,yy,[rz[1],pin.cheekZ[1]]))),
  cheeks:pin.cheekY.map(yy=>box([fx[0][0],fx[1][1]],yy,pin.cheekZ)),
  ledgeBox:box(ledgeXY,guide,[rz[1],Math.max(...ledgeTopVertices.map(v=>v[2]))]),
  retainedDropBox:box([d.proposedDropPlan[0],d.proposedDropPlan[2]],[d.proposedDropPlan[1],d.proposedDropPlan[3]],[rz[1],hz[0]]),
  shoePassingSideReserveMm:fx[1][0]-sx[1]-c.shopRelativeMm,
  ledgePassingSideReserveMm:fx[1][0]-(x+s.guideWidthMm/2+s.guideSideThicknessMm)-c.shopRelativeMm,
  cheekToShoeTopAfterShopMm:pin.cheekZ[0]-sz[1]-c.shopRelativeMm,
  shoeLiftClearOfAllRisersAfter45Mm:Math.min(py[0],pinEnds[0])-slideY[1]-R,
  localDRequiredMm:-rz[0]+water.groundEnvelope.heaveStress+water.groundEnvelope.constructionLoss+water.groundEnvelope.ventilationReserve+c.settingEachMm,
  localDTrial:water.groundEnvelope.routeLocalDTrial,actualLocalGradeAndStockAccepted:false,
  scope:'Factory-connected flanking risers, closed cheek plates, and low return beneath the bearing. Actual welds, steel strength, development and local ground held.'}
 const serviceChecks=reentry.checks.filter(v=>v.id.startsWith('RWT-buried')||v.id.startsWith('RWT-bypass-axis')||v.id.startsWith('MAT-trial-void')).map(v=>{
  const b=fork.returnBox,sep=v.axesXYZMm.map((a,i)=>a?Math.max(a[0]-b[i+3],b[i]-a[1]):null)
  return {id:v.id,reserveMm:Math.max(...sep.filter(x=>x!==null))-R,scope:v.scope}
 })
 const platform=rect(w.courtIntakeOperatorPlatform),well=rect(w.courtIntakeWell),floor=w.courtIntakeWellFloorZ,deck=w.courtIntakeOperatorPlatformZ
 const lower=floor+R,upper=girder.z[0]-R,bodyR=j.bodyRadius,shoulder=deck+j.handling.bearerInstallOperators.crouchedShoulder,reach=j.handReach,bodyX=platform[0]+bodyR
 const shaftTop=t.shaftZmm+t.headRadiusMm,eyeT=t.shaftZmm-t.verticalCollapsedMm,transportTop=eyeT-s.raisedEyeMm,transportBottom=transportTop-depth-(Math.max(...st)-Math.min(...st))
 const collapseEnd=t.handleXmm+t.horizontalCollapsedMm,toolLength=x-t.handleXmm,hmax=t.horizontalCollapsedMm+(t.horizontalSegments-1)*(t.horizontalCollapsedMm-t.horizontalOverlapMm),vmax=t.verticalCollapsedMm+(t.verticalSegments-1)*(t.verticalCollapsedMm-t.verticalOverlapMm)
 const eyeFirst=bottom(x)+s.raisedEyeMm,eyeLast=eyeFirst-s.slideMm*s.slope,verticalStroke=t.shaftZmm-eyeLast
 const ty=[pickup-s.slideMm,pickup]
 const workers=[{stage:'dock',centre:[bodyX,t.bodyStartYmm],handle:[t.handleXmm,pickup,t.handleZmm]},{stage:'slide-end',centre:[bodyX,t.bodyFinishYmm],handle:[t.handleXmm,pickup-s.slideMm,t.handleZmm]},{stage:'pivot',centre:[bodyX,t.bodyFinishYmm],handle:[t.handleXmm-t.pivotWestMm,pickup-s.slideMm,t.handleZmm+t.raiseMm]}].map(a=>{
  // The norm is convex along each affine worker/handle motion.
  const dx=a.handle[0]-a.centre[0],dy=a.handle[1]-a.centre[1],dz=a.handle[2]-shoulder
  const hand=Math.hypot(Math.abs(dx)+t.leverMm,Math.abs(dy)+t.leverMm*Math.sin(Math.PI/12),dz)
  return {...a,shoulderZ:shoulder,handUpperMm:rd(hand),reachReserveMm:rd(reach-hand),bodyInsidePlatform:margin([a.centre[0]-bodyR,a.centre[1]-bodyR,a.centre[0]+bodyR,a.centre[1]+bodyR],platform)>=0,shaftBodyReserveMm:rd(Math.hypot(dx,dy)-bodyR-S-t.shaftRadiusMm)}
 })
 const relY=sy.map(v=>v-pickup),pv=[t.handleXmm-t.pivotWestMm,pickup-s.slideMm],rp=Math.max(...relY.map(b=>Math.hypot(t.horizontalCollapsedMm+s.lengthXmm/2,b)))
 const park=[pv[0]-relY[1],pv[1]+t.horizontalCollapsedMm-s.lengthXmm/2,pv[0]-relY[0],pv[1]+t.horizontalCollapsedMm+s.lengthXmm/2]
 // Exact conservative quarter-turn bound. For each rotated point (a,b) with
 // a>=collapsed−halfX>0, the sum of rotated coordinates is >=a−max(abs(b)).
 // The worker lies SW, hence the separating half-plane cannot be traversed.
 const sweep=[pv[0]-Math.max(0,relY[1]),pv[1]+Math.min(0,relY[0]),pv[0]+rp,pv[1]+rp]
 const shoeBody=(t.horizontalCollapsedMm-s.lengthXmm/2-Math.max(...relY.map(Math.abs))+(pv[0]-bodyX)+(pv[1]-t.bodyFinishYmm))/Math.SQRT2-bodyR-S
 const toolBody=((pv[0]-bodyX)+(pv[1]-t.bodyFinishYmm)-Math.SQRT2*t.shaftRadiusMm)/Math.SQRT2-bodyR-S
 const cradle=[pv[0]+t.cradleOffsetMm[0],pv[1]+t.cradleOffsetMm[1],pv[0]+t.cradleOffsetMm[0]+t.cradleSizeMm[0],pv[1]+t.cradleOffsetMm[1]+t.cradleSizeMm[1]]
 const cradleBodyReserveMm=Math.hypot(Math.max(cradle[0]-bodyX,bodyX-cradle[2],0),Math.max(cradle[1]-t.bodyStartYmm,t.bodyStartYmm-cradle[3],0))-bodyR-S
 const raisedBottom=transportBottom+t.raiseMm,landingZ=deck+t.cradleContactAboveDeckMm
 const fittedLo=Math.min(transportBottom,t.shaftZmm-t.verticalCollapsedMm-t.headRadiusMm)
 const transport={rawThroatZ:[floor,girder.z[0]],adverseThroatZ:[lower,upper],rawThroatMm:girder.z[0]-floor,adverseThroatMm:upper-lower,originalWholeGaugeMm:Math.max(...d.dropLengthsMm)+d.proposedSeatGrossDepthMm,originalStraightSeatToWellFloorMm:sz[0]-floor,
 fittedTransportZ:[fittedLo,shaftTop],fittedGaugeMm:shaftTop-fittedLo,shoeTransportZ:[transportBottom,transportTop],shaftZ:t.shaftZmm,lowerReserveMm:fittedLo-lower,upperReserveMm:upper-shaftTop,shoeTransportY:slideY,
 YReserveMm:Math.min(slideY[0]-p.structuralClearY[0],p.structuralClearY[1]-slideY[1],ty[0]-t.headRadiusMm-p.structuralClearY[0],p.structuralClearY[1]-ty[0]-t.headRadiusMm)-R,
 dockingRailReserveMm:Math.min(ry[0],pinEnds[0])-(pickup+t.headRadiusMm)-S,dockingOpeningReserveMm:Math.min(pickup-t.headRadiusMm-p.structuralClearY[0],p.structuralClearY[1]-pickup-t.headRadiusMm)-R,shaftDeckReserveMm:t.shaftZmm-t.shaftRadiusMm-deck-S,
 horizontalRequiredMm:toolLength,horizontalMaxMm:hmax,horizontalReserveMm:hmax-toolLength,collapsedEndX:collapseEnd,collapsedGirderReserveMm:gx[0]-(collapseEnd+Math.max(s.lengthXmm/2,t.headRadiusMm))-R,verticalRequiredMm:verticalStroke,verticalMaxMm:vmax,verticalReserveMm:vmax-verticalStroke,raisedBottomZ:raisedBottom,raisedDeckReserveMm:raisedBottom-deck-R,
 quarterTurnPivot:pv,quarterTurnSweep:sweep,quarterTurnWellReserveMm:margin(sweep,well)-R,quarterTurnShoeBodyReserveMm:shoeBody,quarterTurnToolBodyReserveMm:toolBody,platform,parkPlan:park,cradlePlan:cradle,cradlePlatformReserveMm:margin(cradle,platform)-R,cradleContainsSeatMarginMm:margin(park,cradle),cradleBodyReserveMm,landingZ,landingExtensionMm:t.verticalCollapsedMm+raisedBottom-landingZ,landingReserveMm:vmax-(t.verticalCollapsedMm+raisedBottom-landingZ),workers,workerNoUnderbeam:Math.max(...workers.map(a=>a.centre[0]+bodyR))<gx[0],captureClosed:t.captureClosed,cradleClosed:t.cradleClosed,
 scope:'New removable nested rigid-tube tool with positive shoe grip, telescoping avoids pulling handle through worker. It carries only unloaded shoe, not rail. Wedge-matched case on actual platform is new tool accessory, not load support to rail. Actual tool, platform resistance and task unqualified.'}
 // Explicit nested stock, retained ends and split pickup (not just a
 // collapsed length plus boolean). The continuous braked captured lift
 // line supports the shoe during guide-tube motion; tubes guide its head.
 const tubeRows=(ds,L,O)=>{
  assert(ds.length>=2&&ds.every(v=>v>2*t.tubeWallMm),'Invalid nested tube stock')
  return ds.slice(1).map((inner,i)=>{
   const ID=ds[i]-2*t.tubeWallMm,flange=inner+t.retainingFlangeIncrementMm,stop=inner+t.stopBoreIncrementMm
   return {parentOD:ds[i],parentID:ID,childOD:inner,flangeOD:flange,stopBore:stop,minOverlapMm:O,tubeLengthMm:L,nestReserveMm:(ID-flange)/2-t.toolShopRelativeMm,stopPassMm:(stop-inner)/2-t.toolShopRelativeMm,positivePulloutShoulderMm:(flange-stop)/2-t.toolShopRelativeMm}
  })
 }
 const hr=tubeRows(t.horizontalOuterDiametersMm,t.horizontalCollapsedMm,t.horizontalOverlapMm),vr=tubeRows(t.verticalOuterDiametersMm,t.verticalCollapsedMm,t.verticalOverlapMm)
 const jaw={openBoreMm:s.latchBoreMm+2*t.jawStrokeEachMm,openHeadReserveMm:(s.latchBoreMm+2*t.jawStrokeEachMm-s.lockHeadMm)/2-c.shopRelativeMm,grossOpenWidthMm:t.jawClosedWidthMm+2*t.jawStrokeEachMm,openToHeadGaugeReserveMm:2*t.headRadiusMm-(t.jawClosedWidthMm+2*t.jawStrokeEachMm),closedHeadShoulderMm:(s.lockHeadMm-s.latchBoreMm)/2-c.shopRelativeMm,keeperPinBoreReserveMm:(t.jawRetainingHoleMm-t.jawRetainingPinMm)/2-t.toolShopRelativeMm}
 const toolStock={horizontalTubes:hr,verticalGuideTubes:vr,jaw,shaftRadiusMm:t.shaftRadiusMm,lineDiameterMm:t.liftLineDiameterMm,pulleyGaugeMm:t.pulleyOuterDiameterMm+2*t.pulleyEnclosureEachMm,
 lineBoreReserveMm:Math.min(t.horizontalOuterDiametersMm.at(-1),t.verticalOuterDiametersMm.at(-1))/2-t.tubeWallMm-t.liftLineDiameterMm/2-t.toolShopRelativeMm,
 support:'Closed split jaws are retained in their sliding head and mechanically pinned across the captive pickup neck before release. Continuous lift line through hollow guides bends around enclosed pulley and returns to hand brake/positive drum lock. Telescope end collars give positive pullout restraint; telescopic drive, exact manufacture, brake/lock and line resistance remain unqualified.'}
 const tubeMass=(ds,L)=>ds.reduce((m,D)=>m+Math.PI*(D**2-(D-2*t.tubeWallMm)**2)/4*L,0)*t.assumedSteelDensityKgM3/1e9
 const stockUpperMass=tubeMass(t.horizontalOuterDiametersMm,t.horizontalCollapsedMm)+tubeMass(t.verticalOuterDiametersMm,t.verticalCollapsedMm)+((2*t.headRadiusMm)**3+s.lengthXmm*(sy[1]-sy[0])*depth)*t.assumedSteelDensityKgM3/1e9
 toolStock.representedStockMassKg=stockUpperMass
 toolStock.representedStockWeightN=stockUpperMass*9.81
 toolStock.farEndWeightMomentComparatorNm=stockUpperMass*9.81*(x-t.handleXmm+t.headRadiusMm)/1000
 toolStock.fullActualToolMassAndHandEffortBound=false
 const toolStockFit=hr.length+1===t.horizontalSegments&&vr.length+1===t.verticalSegments&&t.horizontalOuterDiametersMm[0]===2*t.shaftRadiusMm&&t.verticalOuterDiametersMm[0]<=2*t.headRadiusMm&&[...hr,...vr].every(v=>[v.nestReserveMm,v.stopPassMm,v.positivePulloutShoulderMm].every(positive))&&[jaw.openHeadReserveMm,jaw.openToHeadGaugeReserveMm,jaw.closedHeadShoulderMm,jaw.keeperPinBoreReserveMm,toolStock.lineBoreReserveMm,2*t.headRadiusMm-toolStock.pulleyGaugeMm].every(positive)
 const ops={preconditions:q,sequence:[
 {phase:'normal',rail:'bearing + permanently retained closed pin',shoe:'locked on ledge'},
 {phase:'verify independent N full duty; isolate E, then withdraw E bodies and hood/well covers by source sequence',rail:'unchanged',shoe:'locked'},
 {phase:'verify independent downward pin bearing contact and closed retained pin end; prove supports before any shoe release',rail:'independent contact required',shoe:'locked'},
 {phase:'insert collapsed tool, extend and lower closed tool head onto captive lock pin, draw lock out of fixed ledge but not shoe',rail:'independent pin',shoe:'ledge + closed tool'},
 {phase:'draw south on continuous 1:10 descending ledge',rail:'independent pin',shoe:'ledge + closed tool'},
 {phase:'raise clear, retract fitted assembly through throat',rail:'independent pin',shoe:'closed tool'},
 {phase:'clear girder, raise, turn, land in wedge-matched closed cradle on platform',rail:'independent pin',shoe:'tool retained until seated'},
 {phase:'reverse capture, turn, extend, lower, slide, restore bearing and lock before E reassembly',rail:'pin retained throughout',shoe:'tool + ledge then positive lock'}
 ],measuredPinContact:false,actualRenewalAccepted:false}
 const pass={
  head:[head.plateEdgeAfterSettingMm,head.plateToMovingAfter45Mm,...rods.map(v=>v.planMarginAfterSettingMm),...rods.map(v=>v.topCoverBudgetMm)].every(positive),
  fork:[fork.shoePassingSideReserveMm,fork.ledgePassingSideReserveMm,fork.cheekToShoeTopAfterShopMm,fork.shoeLiftClearOfAllRisersAfter45Mm,fork.localDTrial-fork.localDRequiredMm,fork.ledgeMinThicknessMm,fork.lockLedgeThicknessMm,...serviceChecks.map(v=>v.reserveMm)].every(positive)&&fork.matchedUndersideResidualMm<1e-7,
  independentPin:k.closed&&Math.abs(pin.downGapMm)<1e-7&&Math.abs(pin.cheekDownGapMm)<1e-7&&pin.upGapMm>=0&&pin.cheekUpGapMm>=0&&k.commonMeasuredPinSlotJigMm>=0.25&&[pin.bottomLigamentMm,pin.topLigamentMm,pin.longitudinalReserveMm,pin.cheekLowerLigamentMm,pin.cheekUpperLigamentMm,pin.cheekTopToMovingAfter45Mm,pin.sleeveTopToMovingAfter45Mm,pin.sidePlayMm,pin.retainerShoulderReserveMm,pin.retainerCheekAxialGapMm,pin.retainerTopToMovingAfter45Mm,k.slotHeightMm-k.diameterMm,k.sleeveOuterMm-k.sleeveInnerMm,k.sleeveInnerMm-k.diameterMm].every(positive),
  seat:[seat.guideSideAfterShopMm,seat.guideSouthReserveMm,seat.bearingOverlapAfterSettingMm2,seat.slideDownMm,seat.withdrawnRailClearAfter45Mm,seat.eyeToMovingAfter45Mm,seat.lockClearMm,seat.collarReserveMm,seat.toolLatchReserveMm,lockGeometry.chamberRadialFitAfterShopMm,lockGeometry.bottomWebMm,lockGeometry.upperWebMm,lockGeometry.edgeWebMm,lockGeometry.neckToJawReserveMm,(s.lockBoreMm-s.lockPinMm)/2-c.shopRelativeMm,(s.latchBoreMm-s.lockPinMm)/2-c.shopRelativeMm].every(positive)&&Math.abs(lockGeometry.upperShoulderContactResidualMm)<1e-7,
  toolStock:toolStockFit,
  access:[transport.lowerReserveMm,transport.upperReserveMm,transport.YReserveMm,transport.dockingRailReserveMm,transport.dockingOpeningReserveMm,transport.shaftDeckReserveMm,transport.horizontalReserveMm,transport.collapsedGirderReserveMm,transport.verticalReserveMm,transport.raisedDeckReserveMm,transport.quarterTurnWellReserveMm,transport.quarterTurnShoeBodyReserveMm,transport.quarterTurnToolBodyReserveMm,transport.cradlePlatformReserveMm,transport.cradleContainsSeatMarginMm,transport.cradleBodyReserveMm,transport.landingReserveMm].every(positive)&&workers.every(v=>v.bodyInsidePlatform&&v.reachReserveMm>0&&v.shaftBodyReserveMm>0)&&transport.workerNoUnderbeam&&t.captureClosed&&t.cradleClosed,
  preconditions:Object.keys(trial.preconditions).length===Object.keys(q).length&&Object.keys(trial.preconditions).every(key=>q[key]===true)}
 const sources={water:records.water.blob,mat:records.joint.blob,grid:records.grid.blob,restraint:records.restraint.blob,transition:records.transition.blob,receiving:records.receiving.blob,upstreamReentry:digest(reentry)}
 const receipts=[receipt('retained-head',[sources.grid,sources.restraint,h,S,R],head),receipt('retained-pin',[sources.water,sources.mat,k,S,R],pin),receipt('withdrawable-seat',[sources.water,s,S,R],{seat,fork,serviceChecks}),receipt('fitted-renewal',[sources.water,sources.mat,seat,pin,fork,t,S,R],{transport,toolStock}),receipt('release-sequence',[pass,q,sources.receiving],ops),receipt('unrelated-haunch-source',reentry.haunch,reentry.haunch)]
 const previousEvidence=(previous?.receipts??[]).map(r=>({stage:r.stage,disposition:receipts.some(v=>v.stage===r.stage&&v.inputDigest===r.inputDigest&&v.resultDigest===r.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-rail-renewal-replay/1',sources,candidate:c,head,pin,seat,fork,serviceChecks,toolStock,transport,ops,geometryChecks:pass,comparisonGeometryPass:Object.values(pass).every(Boolean),receipts,previousEvidence,
 holds:['Actual pin contact, rail steel and independent retained hanger capacity require actual force and fabrication evidence; no previous reactions credited. Free longitudinal travel is no longitudinal resistance.',
 'Unqualified telescopic tool drive/strength, latch, guide, receiving cradle, actual operator task, platform support and well route/material. No invented rail shore or underbeam worker.',
 'Actual wet-body removal and independent N full duty are preconditions, not attained facts. Actual HAD/MAT/RWT reentry including moisture, corrosion, solum, heave and receiving unresolved.'],
 structuralAdequacyAccepted:false,physicalRenewalAccepted:false,HADadmitted:false,MATadmitted:false,RWTadmitted:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=compileRailRenewal(readRailRenewalSources()),bytes=JSON.stringify(r,null,2)+'\n',out=new URL('court-east-rail-renewal-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),bytes,'Stale rail renewal replay')
 else process.stdout.write(bytes)
}
