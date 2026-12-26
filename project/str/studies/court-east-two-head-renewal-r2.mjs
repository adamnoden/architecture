/** G124 source-fed R2 trace. Spatial and signed local comparisons ONLY. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {railBudget} from './court-east-pin-loaded.mjs'
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const sha=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const paths={water:'../../had/studies/water-replan.json',grid:'current-house-grid.json',nodes:'current-house-nodes.json',haunch:'court-east-haunch-reentry-replay.json',bridge:'current-house-bridge.json',renewal:'court-east-rail-renewal-replay.json',pin:'court-east-pin-loaded-replay.json'}
export function readRenewalR2Source(){
 const records={},fileDigests={}
 for(const [k,p] of Object.entries(paths)){const b=readFileSync(new URL(p,import.meta.url));records[k]=JSON.parse(b);fileDigests[k]={sha256:createHash('sha256').update(b).digest('hex'),gitBlob:createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex'),parsed:sha(records[k])}}
 return {...records,fileDigests}
}
const near=(a,b)=>Math.abs(a-b)<1e-8
const gap=(a,b,c,d)=>Math.max(c-b,a-d)
const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const shifted=(a,x,y)=>[a[0]+x,a[1]+y,a[2]+x,a[3]+y]
const circleGap=(r,x,y,R)=>Math.hypot(Math.max(r[0]-x,0,x-r[2]),Math.max(r[1]-y,0,y-r[3]))-R
const moment=(p,o,F)=>[(p[1]-o[1])*F/1000,-(p[0]-o[0])*F/1000,0]
export const renewalR2Trial=Object.freeze({armDepthMm:50,sideKeeperWidthMm:10,sideKeeperHeightMm:50})
export function compileRenewalR2({source=readRenewalR2Source(),movementMm=null,choice=renewalR2Trial,previous=null}={}){
 const {water,grid,nodes,haunch,bridge,renewal,pin,fileDigests}=source,w=water.renewal,j=w.joint,r=j.railReference
 const movement=movementMm??[0,0,0]
 assert(Array.isArray(movement)&&movement.length===3&&movement.every(v=>Number.isFinite(v)&&v>=0),'Require nonnegative XYZ movement bound')
 assert([choice.armDepthMm,choice.sideKeeperWidthMm,choice.sideKeeperHeightMm].every(v=>Number.isFinite(v)&&v>0),'Invalid positive envelope')
 const [dx,dy,dz]=movement,setting=haunch.haunch.relativeSettingMm,routeSetting=setting+renewal.candidate.clearanceReserveMm
 const x=r.supportX[1],y=Math.max(...r.axesY),postY=Math.max(...r.sidePostY),[wx,wy]=r.postSection
 const [[b0,z0],[b1,z1]]=water.passage.bedEnds,grade=(z1-z0)/(b1-b0),bedAt=v=>z0+(v-b0)*grade
 const topAt=v=>bedAt(v)+r.topRelativeBed,bottomAt=v=>topAt(v)-r.sectionVertical
 const top=topAt(x),bottom=bottomAt(x),post=[x-wx/2,postY-wy/2,x+wx/2,postY+wy/2],rail=[post[0],y-r.sectionNS/2,post[2],y+r.sectionNS/2]
 const h=grid.heads.find(h=>h.id==='P44'),spine=grid.girders.spine,nodeFamily=nodes.nodes.find(n=>n.id==='spine')
 assert(h,'Missing P44');const n=nodeFamily.nodes.find(n=>n.axis.every((v,i)=>v===h.xy[i]));assert(n,'Missing P44 node')
 const [cx,cy]=h.xy,[cw,ch]=h.capXY,cap=[cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2],[cz0,cz1]=h.capZ
 const capNodeConsistent=sha([cap[0],cap[1],cw,ch])===sha(n.plan)&&sha(h.capZ)===sha(n.z)
 const shaft=[cx,cy,cz0],postAxis=[x,postY,cz0],railAxis=[x,y,bottom]
 const arm=[post[0],rail[1],post[2],post[3]],keeper=[post[0],rail[3],post[2],rail[3]+choice.sideKeeperWidthMm]
 const profile=j.completeCouplingY,aperture=w.withdrawalTrackClearY,mid=(profile[0]+profile[1])/2
 const carriageY=[mid-w.carriageWidthBudget/2,mid+w.carriageWidthBudget/2]
 const inner=w.pieces.find(v=>v.id==='inner'),outer=w.pieces.find(v=>v.id==='outer')
 const stockSweep=(id,bounds,translation,retreat=0)=>({id,installedXmm:bounds,forwardAndReverseXmm:[bounds[0]+Math.min(0,translation),bounds[1]+Math.max(0,translation)+retreat],translationMm:translation,retreatMm:retreat})
 const movingFullWidthStock=[
  stockSweep('inner U frame',j.reinforcingUFrame.innerFrameX,inner.translation),
  stockSweep('outer U frame',j.reinforcingUFrame.outerFrameX,outer.translation),
  stockSweep('captured inner nut',j.nutIntervalX,inner.translation),
  stockSweep('inner face and captured gasket',[j.reinforcingUFrame.innerFrameX[1],j.splitX+j.gasket.thickness],inner.translation),
  stockSweep('outer face',[j.splitX+j.gasket.thickness,j.reinforcingUFrame.outerFrameX[0]],outer.translation),
  stockSweep('captive bolt, initially engaged',[j.boltHeadX-j.boltLength,j.boltHeadX],outer.translation,j.captiveRetreatEast),
  stockSweep('outer captive guide',j.captiveGuideX,outer.translation)]
 const minCouplingX=Math.min(...movingFullWidthStock.map(v=>v.forwardAndReverseXmm[0]))
 const narrowBodySweeps=w.pieces.map(p=>({id:p.id,installedXmm:p.bodyX,forwardAndReverseXmm:[Math.min(p.bodyX[0],p.parkX[0]),Math.max(p.bodyX[1],p.parkX[1])],translationMm:p.translation,carriageY}))
 // Broad 920 profile fails at P44; exact authored EAST phase keeps its
 // flange/frame east of this station, with 763 carriage rather than 920.
 const eastOnly=w.selectedWithdrawal==='EAST'&&w.pieces.every(p=>p.translation>=0&&p.parkX[0]-p.bodyX[0]===p.translation&&p.parkX[1]-p.bodyX[1]===p.translation)
 const hb=haunch.haunch.boxXYZXYZMm,hx=gap(post[0],post[2],hb[0],hb[3]),hy=gap(arm[1],Math.max(arm[3],keeper[3]),hb[1],hb[4])
 const row=haunch.checks.find(v=>v.id==='E-track-post-'+x+'-'+postY)
 const priorHaunchMatches=!!row&&sha(row.axesXYZMm.slice(0,2))===sha([[post[0],post[2]],[post[1],post[3]]])&&near(row.reserveMm,Math.max(hx,hy)-setting)
 const gradeLoss=(dx+setting)*Math.abs(grade),routeGradeLoss=(dx+routeSetting)*Math.abs(grade)
 const clearances={
  postToFullMovingProfileNominalMm:post[1]-profile[1],postToFullMovingProfileAfterSettingMm:post[1]-profile[1]-setting-dy,
  postToFullMovingProfileAfterRouteReserveMm:post[1]-profile[1]-routeSetting-dy,
  postToStructuralApertureNominalMm:post[1]-aperture[1],postToStructuralApertureAfterSettingMm:post[1]-aperture[1]-setting-dy,
  armToMovingLowerFaceNominalMm:r.sectionVertical,armToMovingLowerFaceAfterSettingMm:r.sectionVertical-setting-dz-gradeLoss,
  sideKeeperToMovingLowerFaceNominalMm:r.sectionVertical-choice.sideKeeperHeightMm,sideKeeperToMovingLowerFaceAfterSettingMm:r.sectionVertical-choice.sideKeeperHeightMm-setting-dz-gradeLoss,
  armToMovingLowerFaceAfterRouteReserveMm:r.sectionVertical-routeSetting-dz-routeGradeLoss,
  sideKeeperToMovingLowerFaceAfterRouteReserveMm:r.sectionVertical-choice.sideKeeperHeightMm-routeSetting-dz-routeGradeLoss,
  capEdgeNominalMm:Math.min(post[0]-cap[0],post[1]-cap[1],cap[2]-post[2],cap[3]-post[3]),
  capEdgeAfterSettingMm:Math.min(post[0]-cap[0]-dx,post[1]-cap[1]-dy,cap[2]-post[2]-dx,cap[3]-post[3]-dy)-setting,
  postInsideCapAreaMm2:overlap(post,cap),shaftProjectionNominalGapMm:circleGap(post,cx,cy,h.shaftDiameter/2),
  minimumPostShaftGapUnderRelativeSettingMm:circleGap([post[0]-setting-dx,post[1]-setting-dy,post[2]+setting+dx,post[3]+setting+dy],cx,cy,h.shaftDiameter/2),
  armRailNominalContactMm2:overlap(arm,rail),armRailMinimumContactAreaAfterSettingMm2:Math.min(...[-1,1].flatMap(sx=>[-1,1].map(sy=>overlap(shifted(arm,sx*(setting+dx),sy*(setting+dy)),rail)))),
  haunchNominalXGapMm:hx,haunchNominalYGapMm:hy,haunchAfterSettingMm:Math.max(hx-setting-dx,hy-setting-dy),
  sideKeeperAtPostInnerGapNominalMm:post[1]-keeper[3],sideKeeperAtPostInnerGapAfterSettingMm:post[1]-keeper[3]-setting-dy,
  capToFullCouplingYNominalMm:cap[1]-profile[1],capToFullCouplingYAfterSettingMm:cap[1]-profile[1]-setting-dy,capToFullCouplingYAfterRouteReserveMm:cap[1]-profile[1]-routeSetting-dy,
  capToFullCouplingXAfterRouteReserveMm:minCouplingX-cap[2]-routeSetting-dx,capToCarriageYAfterRouteReserveMm:cap[1]-carriageY[1]-routeSetting-dy,
  capToFullCouplingNominalVerticalOverlapMm:Math.max(0,Math.min(cz1,bedAt(x)-j.frameBelowBed+j.reinforcingUFrame.sideHeight)-Math.max(cz0,bedAt(x)-j.frameBelowBed)),
  verticalDropAfterAdverseMovementMm:cz0-bottom-setting-dz-gradeLoss}
 const phaseClear=eastOnly&&clearances.capToFullCouplingXAfterRouteReserveMm>0&&clearances.capToCarriageYAfterRouteReserveMm>0
 const localEnvelopePositive=phaseClear&&['postToFullMovingProfileAfterRouteReserveMm','postToStructuralApertureAfterSettingMm','armToMovingLowerFaceAfterRouteReserveMm','sideKeeperToMovingLowerFaceAfterRouteReserveMm','capEdgeAfterSettingMm','armRailMinimumContactAreaAfterSettingMm2','haunchAfterSettingMm','sideKeeperAtPostInnerGapAfterSettingMm','verticalDropAfterAdverseMovementMm'].every(k=>clearances[k]>0)
 const t=renewal.candidate.tool,pinHandleX=t.handleXmm,oldHandleReach=t.horizontalSegments*t.horizontalCollapsedMm-(t.horizontalSegments-1)*t.horizontalOverlapMm
 const geometry={stationXmm:x,railAxisYmm:y,railSectionMm:[r.sectionNS,r.sectionVertical,r.wall],grade,bedAtCentreMm:bedAt(x),railTopAtCentreMm:top,railBottomAtCentreMm:bottom,
  postAxisYmm:postY,postSectionMm:r.postSection,postPlan:post,capPlan:cap,capZ:h.capZ,shaftCentreXYZMm:shaft,shaftDiameterMm:h.shaftDiameter,
  girderPlan:[spine.datum-spine.width/2,spine.extent[0],spine.datum+spine.width/2,spine.extent[1]],girderZ:spine.z,
  dropNominalMm:cz0-bottom,dropEndLengthsMm:[cz0-bottomAt(post[0]),cz0-bottomAt(post[2])],postTopZMm:cz0,postBottomZAtCentreMm:bottom,
  railPlanAtSupport:rail,armPlan:arm,armBottomZAtCentreMm:bottom-choice.armDepthMm,armTopZAtCentreMm:bottom,
  sideKeeperPlan:keeper,sideKeeperBottomZAtCentreMm:bottom,sideKeeperTopZAtCentreMm:bottom+choice.sideKeeperHeightMm,
  railTopZAtEndsMm:[topAt(post[0]),topAt(post[2])],railBottomZAtEndsMm:[bottomAt(post[0]),bottomAt(post[2])],
  leafAndPortalY:aperture,fullMovingProfileY:profile,carriageY,fullCouplingMinimumSourceXmm:minCouplingX,movingFullWidthStock,narrowBodySweeps,carriageBudgetIsNotActualFittedStock:true,eastOnly,phaseClear,
  movingProfileZAtCentreMm:[bedAt(x)-w.carriageBelowBedBudget,bedAt(x)+w.waterDepth],capNodeConsistent,priorHaunchMatches,clearances,
  sourceTool:{oldWestHandleXmm:pinHandleX,oldMaximumReachMm:oldHandleReach,requiredHorizontalReachMm:x-pinHandleX,oldReachDeficitMm:oldHandleReach-(x-pinHandleX),westOfOutdoorOpeningMm:water.passage.outdoor[0]-x,actualR2InstallationAccessAccepted:false},
  reinforcement:{nodeBottomBars:nodeFamily.bottomBars,nodeTopBars:nodeFamily.topBars,barAcrossWidthOffsets:nodeFamily.barAcrossWidthOffsets,
   clearCoverToOuterLinkMm:nodeFamily.clearCoverToOuterLink,minimumStraightDevelopmentIntoActualGridArmsMm:nodeFamily.minimumStraightDevelopmentIntoActualGridArms,
   nodeReinforcementReference:nodes.reference.reinforcement,lowerEWBarEnvelopeMinZ:nodeFamily.bottomBars.EW.z-nodeFamily.bottomBars.EW.diameter/2,
   centreNSBarAtXmm:cx,centreNSBarZmm:nodeFamily.bottomBars.NS.z,nominalCentreAnchorWouldIntersectNSReservationIfReachingZmm:nodeFamily.bottomBars.NS.z-nodeFamily.bottomBars.NS.diameter/2,
   actualReinforcementInventory:null,actualAnchorDrillingOrCastingEnvelopeAccepted:false},
  envelopeScope:'Gross arm below rail plus side web keeper SPACE, not a designed keeper. Positive attachment through the 5mm rail wall, local reinforcement, independent longitudinal capture and access are open.',
  localEnvelopePositive,actualSweptFittedCaptureAccepted:false,actualDirectShaftBearingAccepted:false,
  conservativeFullWidthAlternative:{requiredCapSouthFaceStrictlyAboveMm:profile[1]+routeSetting+dy,trialCapSouthFaceMm:profile[1]+routeSetting+dy+5,trialPostCentreYmm:profile[1]+routeSetting+dy+5+wy/2+setting+dy+5,adopted:false,meaning:'Only if full-width source phase changes; not a cap cut, support relocation or structural approval.'},
  strictMaximumKeeperHeightAtTrialMm:r.sectionVertical-routeSetting-dz-routeGradeLoss}
 const b=bridge.assumptions,m=b.railVariablePoint.match(/^(\d+(?:\.\d+)?)kN characteristic complete wet\/carriage designbudget \((\d+(?:\.\d+)?)ULS\)/)
 assert(m,'Missing source rail budget')
 const [Gfactor,Qfactor]=b.loadFactors,budget={Gfactor,Qfactor,characteristicPointKn:Number(m[1]),ultimatePointKn:Number(m[2])}
 assert(near(budget.characteristicPointKn*Qfactor,budget.ultimatePointKn),'Inconsistent point factors')
 const demands=railBudget({water,renewal,budget}),dead=demands.localDeadComparison
 const stages=[{id:'bare',down:dead.rightDownKn,R1:dead.leftDownKn},...demands.demandEnvelopes.flatMap(v=>{
  const atR2=v.pointCases.find(q=>q.leftXmm===r.supportX[0]&&q.rightXmm===x&&q.atXmm===x);assert(atR2,'Missing actual R2 point control')
  return [{id:v.stage+' / west-overhang',down:v.secondDownWithLocalBareRailKn,R1:v.firstDownWithLocalBareRailKn},{id:v.stage+' / point at R2',down:atR2.rightDownKn+v.permanentFactor*dead.rightDownKn,R1:atR2.leftDownKn+v.permanentFactor*dead.leftDownKn}]
 })]
 const actions=stages.map(s=>{
  const F=-s.down,postMoment=moment(railAxis,postAxis,F),shaftMoment=moment(railAxis,shaft,F),postToShaft=moment(postAxis,shaft,F)
  const residual=shaftMoment.map((n,i)=>n-postMoment[i]-postToShaft[i]);assert(residual.every(n=>near(n,0)),'R2 moment not conserved')
  return {id:s.id,railTransferKn:F,simultaneousR1DownKn:s.R1,atRailMm:railAxis,requiredForceOnRailKn:[0,0,-F],
   postWrench:{atMm:postAxis,forceKn:[0,0,F],momentKnm:postMoment},shaftWrench:{atMm:shaft,forceKn:[0,0,F],momentKnm:shaftMoment},residualMomentKnm:residual,
   actionRole:F>0?'upward on post: positive downward-on-rail capture, compression hanger and eccentric soffit couple':'downward on post: under-seat bearing, tension hanger and eccentric soffit anchor',actualPositiveLoadTransferAccepted:false}
 })
 const sourceIdentity=sha(Object.fromEntries(Object.keys(paths).map(k=>[k,source[k]])))
 const sourceCurrent=Object.keys(paths).every(k=>fileDigests?.[k]?.parsed===sha(source[k]))&&pin.sourceEvidence.water===fileDigests.water.gitBlob&&renewal.sources.grid===fileDigests.grid.gitBlob&&grid.sources['project/had/studies/water-replan.json']===fileDigests.water.sha256&&nodes.sources.find(v=>v.path==='project/had/studies/water-replan.json')?.sha256===fileDigests.water.sha256&&sha(demands)===sha(pin.demands)&&capNodeConsistent&&priorHaunchMatches
 const geometryIdentity=sha([sourceIdentity,choice,movementMm,geometry]),actionIdentity=sha([sourceIdentity,actions,demands])
 const receipts={source:sourceCurrent?sourceIdentity:null,localGeometryComparison:sourceCurrent?geometryIdentity:null,localSignedActions:sourceCurrent?actionIdentity:null,
  conditionalEnvelope:sourceCurrent&&localEnvelopePositive?sha([geometryIdentity,actionIdentity]):null,actualR2Capture:null,actualR2Resistance:null,actualIndependentRenewal:null,unrelatedPin:pin.receipts?.pinElastic??null}
 const withdrawn=previous?Object.keys(previous.receipts).filter(k=>previous.receipts[k]!==null&&previous.receipts[k]!==receipts[k]):[]
 return {schema:'str-court-east-two-head-renewal-r2/1',sourceIdentity,sourceCurrent,geometryIdentity,actionIdentity,choice,movementTrial:{additionalXYZMm:movement,opposingSettingMm:setting,routeAdditionalReserveMm:renewal.candidate.clearanceReserveMm,measured:false,rotationBound:null},
  geometry,actions,conditionalFactoredR2UpliftKn:Math.max(...actions.map(v=>v.railTransferKn)),conditionalFactoredR2DownKn:Math.max(...actions.map(v=>-v.railTransferKn)),receipts,withdrawn,
  holds:['Actual complete coupling phase/3D sweep, independently loaded positive rail side capture/longitudinal movement and local 5mm wall reinforcement; a bare under-seat cannot carry uplift.',
   'Finite arm, compression/tension post and real positive eccentric soffit head/anchor, reinforcement inventory/development, cap bending and shaft/grid path.',
   'No local above-R2 top access, fit or inspection proven; old west tool reach fails. Continuous adjacent-span, other rail/wall/roof actions and actual cap/foundation resistance unknown.'],actualR2PositiveCapture:null,actualCapAnchorageResistance:null,actualR2IndependentSupportVerified:false,actualLongitudinalAndRotationalMovement:null,actualFoundationResistance:null,actualReleaseAuthority:false,carrierLockEngaged:true,physicalAcceptance:false}
}
