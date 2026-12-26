/** Finite comparative flush cap plate and signed anchorage / opposed-face
 * keys for the G124 frame. NO material, reinforcement, cap/shaft or
 * resistance admission; all contact centroids and rigid plate are trials. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readSplitInputs,compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,f)=>a.map(v=>v*f)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const sum=x=>x.reduce((a,b)=>add(a,b),[0,0,0]),near=(a,b,t=1e-6)=>Math.abs(a-b)<t,zero=v=>v.every(x=>near(x,0))
const positive=n=>Number.isFinite(n)&&n>0
const rbox=([x,y],hw,hd)=>[x-hw,y-hd,x+hw,y+hd]
const gap=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],b[2]-a[2],b[3]-a[3])
const expand=(a,v)=>[a[0]-v,a[1]-v,a[2]+v,a[3]+v]
const distanceAfterSetting=(a,b,v)=>Math.hypot(...sub(a,b).map(x=>Math.max(0,Math.abs(x)-v)))
const wrench=(points,o)=>({forceKn:sum(points.map(p=>p.forceKn)),momentKnm:sum(points.map(p=>scale(cross(sub(p.atMm,o),p.forceKn),.001)))})
export const renewalAnchorageChoice={plateX:[4250,4565],plateHalfYMm:175,plateThicknessMm:25,portX:[4395,4495],portOffsetYMm:105,
 stripOffsetYMm:50,stripXY:[60,10],keyXY:[40,40],keyDepthMm:80,settingEachMm:20,
 rodDiameterMm:20,holeDiameterMm:22,ductDiameterMm:40,toolDiameterMm:57.4}
const pairMin=(a,fn)=>Math.min(...a.flatMap((x,i)=>a.slice(i+1).map(y=>fn(x,y))))

function headGeometry(h,q,split,source){
 const g=source.grid.heads.find(v=>v.id===h.id),[X,Y]=g.xy,z=g.capZ[1],zB=z-q.plateThicknessMm
 assert(g.siteResistance===null&&g.capXY[0]===600&&g.capXY[1]===600&&g.shaftDiameter===400&&z===-180,'Changed cap datum or resistance')
 const cap=rbox(g.xy,...g.capXY.map(v=>v/2)),plate=[q.plateX[0],Y-q.plateHalfYMm,q.plateX[1],Y+q.plateHalfYMm],B=2*q.settingEachMm
 const expected=split.nodes.filter(n=>n.fixed&&n.point[1]===Y).map(n=>n.point)
 assert.deepEqual(h.feet.map(f=>f.at),expected,'Changed exact split feet')
 const r=split.candidate.memberSide/Math.SQRT2,hd=q.ductDiameterMm/2,rt=q.toolDiameterMm/2
 const shaftR=g.shaftDiameter/2,shaftCircleMargin=(p,rad,s=0)=>shaftR-Math.hypot(Math.abs(p[0]-X)+s,Math.abs(p[1]-Y)+s)-rad
 const shaftRectMargin=(rect,s=0)=>shaftR-Math.max(...[rect[0]-s,rect[2]+s].flatMap(x=>[rect[1]-s,rect[3]+s].map(y=>Math.hypot(x-X,y-Y))))
 const feet=h.feet.map(f=>({axis:f.at.slice(0,2),circumscribedRadiusMm:r,plan:rbox(f.at.slice(0,2),r,r),
  plateAdverseReserveMm:inside(rbox(f.at.slice(0,2),r,r),plate)-B,
  shaftNominalCircularProjectionMm:shaftCircleMargin(f.at.slice(0,2),r),shaftAdverseCircularProjectionMm:shaftCircleMargin(f.at.slice(0,2),r,B)}))
 const ports=q.portX.flatMap(x=>[-1,1].map(sign=>{
  const at=[x,Y+sign*q.portOffsetYMm],duct=rbox(at,hd,hd),tool=rbox(at,rt,rt),hole=rbox(at,q.holeDiameterMm/2,q.holeDiameterMm/2)
  const strips=[-1,1].map(a=>{const cy=at[1]+a*q.stripOffsetYMm,rect=rbox([x,cy],q.stripXY[0]/2,q.stripXY[1]/2)
   return {atMm:[x,cy,zB],rect,areaMm2:q.stripXY[0]*q.stripXY[1],plateEdgeReserveMm:inside(rect,plate),
    ductSeparationAfterOneCoformSettingMm:gap(rect,expand(duct,q.settingEachMm)),
    ductSeparationAfterTwoIndependentSettingsMm:gap(rect,expand(duct,B)),
    shaftNominalProjectionMm:shaftRectMargin(rect),shaftAdverseProjectionMm:shaftRectMargin(rect,B)}})
  return {id:'port-'+x+'-'+sign,axisMm:at,hole,duct,ductSweptPlan:expand(duct,q.settingEachMm),tool,strips,
   ductPlateReserveAfterTwoSettingsMm:inside(duct,plate)-B,toolPlateReserveAfterTwoSettingsMm:inside(tool,plate)-B,
   minimumFootToToolAfterTwoSettingsMm:Math.min(...feet.map(f=>distanceAfterSetting(f.axis,at,B)-f.circumscribedRadiusMm-rt)),
   minimumFootToDuctAfterTwoSettingsMm:Math.min(...feet.map(f=>distanceAfterSetting(f.axis,at,B)-f.circumscribedRadiusMm-hd)),
   nominalShaftDuctProjectionMm:shaftCircleMargin(at,hd),ductShaftAdverseProjectionMm:shaftCircleMargin(at,hd,B),
   rodShaftAdverseProjectionMm:shaftCircleMargin(at,q.rodDiameterMm/2,B),
   toolShaftAdverseProjectionMm:shaftCircleMargin(at,rt,B)}
 }))
 const keys=q.portX.map(x=>{
  const xy=[x,Y],plan=rbox(xy,q.keyXY[0]/2,q.keyXY[1]/2)
  return {id:'key-'+x,axisMm:xy,plan,topZMm:zB,bottomZMm:zB-q.keyDepthMm,concreteDepthBelowKeyMm:zB-q.keyDepthMm-g.capZ[0],
   plateNominalPlanReserveMm:inside(plan,plate),ductPlanAfterTwoSettingsMm:Math.min(...ports.map(p=>gap(plan,p.duct)-B)),
   toolPlanAfterTwoSettingsMm:Math.min(...ports.map(p=>gap(plan,p.tool)-B)),
   nominalShaftProjectionMm:shaftRectMargin(plan),adverseShaftProjectionMm:shaftRectMargin(plan,B),
   actualPocketReinforcementAndPositiveDepthAccepted:false}
 })
 const allStrips=ports.flatMap(p=>p.strips)
 const allStripVsDuct=allStrips.map(s=>Math.min(...ports.map(p=>gap(s.rect,expand(p.duct,q.settingEachMm)))))
 const allStripVsKeys=allStrips.map(s=>Math.min(...keys.map(k=>gap(s.rect,k.plan))))
 const assumedWeldToeMm=split.candidate.weldToeMm
 const rodHoleRadial=(q.holeDiameterMm-q.rodDiameterMm)/2
 const girder=source.grid.girders['loggia-W'],girderPlan=[girder.datum-girder.width/2,girder.extent[0],girder.datum+girder.width/2,girder.extent[1]]
 const reserves={plateInCapAfterTwoSettingsMm:inside(plate,cap)-B,plateInGirderNominalMm:inside(plate,girderPlan),minimumFootInPlateAfterTwoSettingsMm:Math.min(...feet.map(f=>f.plateAdverseReserveMm)),
  minimumToolInPlateAfterTwoSettingsMm:Math.min(...ports.map(p=>p.toolPlateReserveAfterTwoSettingsMm)),
  minimumDuctInPlateAfterTwoSettingsMm:Math.min(...ports.map(p=>p.ductPlateReserveAfterTwoSettingsMm)),
  minimumFootToToolAfterTwoSettingsMm:Math.min(...ports.map(p=>p.minimumFootToToolAfterTwoSettingsMm)),
  minimumFootToDuctAfterTwoSettingsMm:Math.min(...ports.map(p=>p.minimumFootToDuctAfterTwoSettingsMm)),
  minimumDuctPairAfterTwoSettingsMm:pairMin(ports,(a,b)=>distanceAfterSetting(a.axisMm,b.axisMm,B)-2*hd),
  minimumToolPairAfterTwoSettingsMm:pairMin(ports,(a,b)=>distanceAfterSetting(a.axisMm,b.axisMm,B)-2*rt),
  minStripCoformDuctReserveMm:Math.min(...ports.flatMap(p=>p.strips.map(v=>v.ductSeparationAfterOneCoformSettingMm))),
  minStripIndependentDuctReserveMm:Math.min(...ports.flatMap(p=>p.strips.map(v=>v.ductSeparationAfterTwoIndependentSettingsMm))),
  minStripPlateNominalMm:Math.min(...ports.flatMap(p=>p.strips.map(v=>v.plateEdgeReserveMm))),
  minAllStripCoformDuctReserveMm:Math.min(...allStripVsDuct),
  minimumStripPairNominalMm:pairMin(allStrips,(a,b)=>gap(a.rect,b.rect)),
  minimumStripKeyCoformWithToeMm:Math.min(...allStripVsKeys)-q.settingEachMm-assumedWeldToeMm,
  minimumStripKeyIndependentWithToeMm:Math.min(...allStripVsKeys)-B-assumedWeldToeMm,
  minimumFootToeInPlateAfterTwoSettingsMm:Math.min(...feet.map(f=>f.plateAdverseReserveMm))-assumedWeldToeMm,
  axisAlignedSquareFootToeTrialMm:Math.min(...feet.map(f=>inside(rbox(f.axis,split.candidate.memberSide/2+assumedWeldToeMm,split.candidate.memberSide/2+assumedWeldToeMm),plate)-B)),
  minimumPostFrameToolToFootToeMm:Math.min(...ports.map(p=>p.minimumFootToToolAfterTwoSettingsMm))-assumedWeldToeMm,
  minimumKeyToDuctAfterTwoSettingsMm:Math.min(...keys.map(k=>k.ductPlanAfterTwoSettingsMm)),
  minimumKeyConcreteDepthBelowMm:Math.min(...keys.map(k=>k.concreteDepthBelowKeyMm)),
  minimumDuctShaftAdverseMm:Math.min(...ports.map(p=>p.ductShaftAdverseProjectionMm)),
  minimumFootShaftAdverseMm:Math.min(...feet.map(f=>f.shaftAdverseCircularProjectionMm)),
  minimumStripShaftAdverseMm:Math.min(...ports.flatMap(p=>p.strips.map(v=>v.shaftAdverseProjectionMm)))}
 return {id:h.id,capPlan:cap,capZ:g.capZ,shaftCentreMm:g.xy,shaftDiameterMm:g.shaftDiameter,platePlan:plate,plateZ:[zB,z],plateCentreDatumMm:[X,Y,z],
  girderPlan,feet,ports,keys,reserves,rodHole:{maximumRelativeRadialMm:rodHoleRadial,
   radialIndependentSettingReserveMm:rodHoleRadial-B,axisIndependentCornerReserveMm:rodHoleRadial-Math.SQRT2*B,
   strictMeasuredCoJigOffsetBelowMm:rodHoleRadial,independentFitAccepted:rodHoleRadial>B,actualCoJigMeasured:false},
  barePortGaugePlanComparison:reserves.minimumToolInPlateAfterTwoSettingsMm>0&&reserves.minimumDuctInPlateAfterTwoSettingsMm>0&&reserves.minimumDuctPairAfterTwoSettingsMm>0,
  postFrameToolComparison:reserves.minimumPostFrameToolToFootToeMm>0,axisAlignedFootShoeOrientationProved:false,
  circumFootToeWestFaceStrictMaximumMm:Math.min(...feet.map(f=>f.axis[0]-f.circumscribedRadiusMm-B-assumedWeldToeMm)),
  nominalFinitePlateAndLocalCoformComparison:Object.entries(reserves).filter(([k])=>!k.includes('Shaft')&&!k.includes('Independent')&&!k.includes('Girder')&&!k.includes('PostFrame')).every(([,v])=>v>0),
  actualShaftDirectProjectionAccepted:false,actualCompressionStripIsolationAndFit:null,actualKeySeatingUnderUpliftAndPocketRotation:null,actualThirdPartyReinforcementInventory:null,actualDuctDepthAndRodDevelopment:null,actualPlateStrengthAccepted:false,
  assembly:'Co-form fixture, verify all bare plate ports and full socket sweep BEFORE casting/closing frame and dry envelope; fit and inspect headed rods, key welds and development independently. No in-service access or demountable structural frame claimed.'}
}

// Finite rigid plate wrench comparison with unilateral rod tension and
// compression strips. Enumerate the three active coordinates of each basic
// feasible solution; choose minimum total rod tension, never a preload.
function solve3(cols,b){
 const a=Array.from({length:3},(_,i)=>[...cols.map(c=>c[i]),b[i]])
 for(let k=0;k<3;k++){
  let p=k;for(let i=k+1;i<3;i++)if(Math.abs(a[i][k])>Math.abs(a[p][k]))p=i
  if(Math.abs(a[p][k])<1e-12)return null
  ;[a[k],a[p]]=[a[p],a[k]]
  for(let i=k+1;i<3;i++){const f=a[i][k]/a[k][k];for(let j=k;j<4;j++)a[i][j]-=f*a[k][j]}
 }
 const x=Array(3).fill(0);for(let i=2;i>=0;i--){let v=a[i][3];for(let j=i+1;j<3;j++)v-=a[i][j]*x[j];x[i]=v/a[i][i]}
 return x
}
function unilateral(points,target,origin){
 const cols=points.map(p=>{const [x,y]=sub(p.atMm,origin);return [p.sign,p.sign*y/1000,-p.sign*x/1000]})
 let best=null
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)for(let k=j+1;k<points.length;k++){
  const ii=[i,j,k],u=solve3(ii.map(l=>cols[l]),target)
  if(u===null||u.some(v=>v< -1e-8))continue
  const active=ii.map((l,t)=>({...points[l],magnitudeKn:Math.max(0,u[t]),forceKn:[0,0,points[l].sign*Math.max(0,u[t])]}))
  const tension=active.filter(p=>p.sign<0).reduce((v,p)=>v+p.magnitudeKn,0),compression=active.filter(p=>p.sign>0).reduce((v,p)=>v+p.magnitudeKn,0),w=wrench(active,origin)
  if(!zero([w.forceKn[2]-target[0],w.momentKnm[0]-target[1],w.momentKnm[1]-target[2]]))continue
  const peak=Math.max(...active.map(p=>p.magnitudeKn))
  if(best===null||tension<best.totalRodTensionKn-1e-8||near(tension,best.totalRodTensionKn,1e-8)&&peak<best.maximumSingleVerticalActionKn)
   best={active,totalRodTensionKn:tension,totalStripCompressionKn:compression,maximumSingleVerticalActionKn:peak}
 }
 return best
}

function plateActions(h,geom,q,depthFraction){
 assert(depthFraction>=0&&depthFraction<=1,'Invalid key contact-depth trial')
 const o=geom.plateCentreDatumMm,applied=h.feet.map(f=>({atMm:f.at,forceKn:scale(f.reactionKn,-1)})),a=wrench(applied,o)
 assert(zero(add(a.forceKn,h.reactionOnFrameKn))&&zero(add(a.momentKnm,h.momentAtCapTopKnm)),'Cap feet top wrench mismatch')
 const shaft=[...geom.shaftCentreMm,geom.capZ[0]],shaftW=wrench(applied,shaft)
 assert(zero(add(shaftW.momentKnm,h.momentAtShaftKnm)),'Cap feet shaft wrench mismatch')
 const [sx,sy]=scale(a.forceKn,-1),mz=-a.momentKnm[2],x=geom.keys.map(k=>(k.axisMm[0]-o[0])/1000)
 // Finite key compression acts on opposed faces. Allocate x force equally,
 // and use separation of the Y-face resultants to close yaw. Not friction.
 const f2=(mz-x[0]*sy)/(x[1]-x[0]),fy=[sy-f2,f2],fx=[sx/2,sx/2]
 const keys=geom.keys.flatMap((k,i)=>[0,1].map(axis=>{
  const P=axis?fy[i]:fx[i],at=[...k.axisMm,k.topZMm-depthFraction*q.keyDepthMm]
  at[axis]-=Math.sign(P)*q.keyXY[axis]/2
  const f=[0,0,0];f[axis]=P
  return {id:k.id+'-'+(axis?'Y':'X'),atMm:at,forceKn:f,activeOpposedFace:axis?'Y'+(P>0?'-':'+'):'X'+(P>0?'-':'+'),
   compressionMagnitudeKn:Math.abs(P),fullFaceAreaComparisonMm2:q.keyXY[1-axis]*q.keyDepthMm,
   uniformFacePressureComparisonMpa:1000*Math.abs(P)/(q.keyXY[1-axis]*q.keyDepthMm),actualPocketClearanceAndContactLawAccepted:false}
 }))
 const kw=wrench(keys,o)
 assert(zero([a.forceKn[0]+kw.forceKn[0],a.forceKn[1]+kw.forceKn[1],a.momentKnm[2]+kw.momentKnm[2]]),'Shear key yaw equilibrium')
 const target=[-a.forceKn[2],-a.momentKnm[0]-kw.momentKnm[0],-a.momentKnm[1]-kw.momentKnm[1]]
 const points=geom.ports.flatMap(p=>[{id:p.id+'-rod',atMm:[...p.axisMm,geom.plateZ[0]],sign:-1,areaMm2:Math.PI*q.rodDiameterMm**2/4},
  ...p.strips.map((s,i)=>({id:p.id+'-strip-'+i,atMm:s.atMm,sign:1,areaMm2:s.areaMm2}))])
 const v=unilateral(points,target,o),noRod=unilateral(points.filter(p=>p.sign===1),target,o)
 assert(v,'No admissible finite contact centroid arrangement')
 const active=v.active.map(p=>({...p,illustrativeGrossAverageStressMpa:1000*p.magnitudeKn/p.areaMm2,actualTensionOrPressureResistanceAccepted:false}))
 const reactions=[...keys,...active],w=wrench([...applied,...reactions],o),ws=wrench([...applied,...reactions],shaft)
 assert(zero(w.forceKn)&&zero(w.momentKnm)&&zero(ws.momentKnm),'Full plate/shaft force moment residual')
 return {keyDepthFraction:depthFraction,appliedFromFrame:a,appliedAtShaft:shaftW,keyReactions:keys,
  keyDepthMomentKnm:kw.momentKnm,requiredVerticalResultantAndMoments:target,verticalContact:{...v,active,compressionOnlyFeasible:noRod!==null,
   objective:'Minimum sum of nonnegative rod tension over discrete finite patch centre comparisons; rigid plate, no preload or actual contact law.'},
  residualAtCapTop:w,residualAtShaft:ws,actualPlateLocalBendingPunchingWeldAndRotationAccepted:false,actualAnchorAndShearResistance:null}
}
export function compileRenewalAnchorage(frame,choice=renewalAnchorageChoice,source=readSplitInputs(),split=compileSplit(source,splitBoxChoice)){
 const q=choice,c=source.loaded.choice
 assert(split.nativeCurrent&&split.receipts.structural&&frame?.heads?.length===2,'Missing current finite transformed cap response')
 assert.deepEqual(frame.heads.map(h=>h.id),split.headIds)
 assert(q.plateX?.length===2&&q.plateX.every(Number.isFinite)&&q.plateX[1]>q.plateX[0]&&q.portX?.length===2&&q.portX.every(Number.isFinite)&&q.portX[1]>q.portX[0],'Invalid ordered plate and port coordinates')
 assert([q.plateHalfYMm,q.plateThicknessMm,q.portOffsetYMm,q.stripOffsetYMm,...q.stripXY,...q.keyXY,q.keyDepthMm,q.settingEachMm].every(positive)&&q.stripXY.length===2&&q.keyXY.length===2,'Invalid finite plate geometry')
 assert(q.settingEachMm>=c.anchorDuctSettingMm&&q.rodDiameterMm===c.anchorRodDiameterMm&&q.holeDiameterMm===c.anchorHoleDiameterMm&&q.ductDiameterMm===c.anchorDuctDiameterMm&&q.toolDiameterMm===2*c.anchorToolRadiusMm,'Changed or weakened retained rod/duct/tool comparison')
 assert(zero(frame.forceResidualKn)&&frame.momentResidualKnm.every(x=>near(x,0,1e-5)),'Unbalanced transformed frame supplied')
 const heads=frame.heads.map(h=>{
  const geometry=headGeometry(h,q,split,source)
  const actions=[0,.5,1].map(depthFraction=>plateActions(h,geometry,q,depthFraction))
  return {id:h.id,geometry,centralContactTrial:actions[1],keyDepthEndSensitivity:[actions[0],actions[2]],
   actualFormedDeckPositionAndDevelopmentAccepted:false,physicalAcceptance:false}
 })
 return {schema:'str-court-east-two-head-renewal-anchorage/1',sourceNativeIdentity:source.native.identity,choice:q,headSourceFrameReceipt:split.receipts.structural,
  heads,receipts:{geometry:hash([source.native.identity,q,heads.map(h=>h.geometry)]),conditionalWrench:hash([split.receipts.structural,q,heads.map(h=>[h.centralContactTrial,h.keyDepthEndSensitivity])]),
   unrelated:split.receipts.unrelated,physicalAnchorage:null},actualCapReinforcementInventory:null,actualMaterialAndAnchorResistance:null,actualPhysicalFit:false,structuralAcceptance:false}
}
