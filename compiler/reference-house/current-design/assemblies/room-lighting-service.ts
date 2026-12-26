import { sha256SemanticFingerprint } from '../../../core/identity.js'

type Coordinates=readonly number[]
type Occupied={readonly id:string;readonly box:Coordinates}
export interface RoomLightingServiceInput {
 readonly sourceId:string
 readonly stationId:string
 readonly outlet:Coordinates // finished accessory face, XYZ mm
 readonly inward:Coordinates // roomward cardinal unit normal, XY
 readonly roomBands:readonly Coordinates[] // closed XYXY room territories, mm
 readonly occupied:readonly Occupied[] // XYXY conservative obstruction footprints
 readonly operatorCentre?:Coordinates // XY, independent kneeling access witness
 readonly ceilingZ:number
}
export interface RoomLightingServiceComponents {
 readonly plugEnvelopeMm:Coordinates // authored complete installed plug W,H,D
 readonly unpluggedPlugEnvelopeMm:Coordinates // authored removed plug W,H,D incl pins
 readonly plugDrawMm:number
 readonly socketGripNormalMm:number
 readonly operatorRadiusMm:number
 readonly reachLimitMm:number
 readonly clearanceMm:number
 readonly kneelingShoulderMm:number
}
const finite=(a:Coordinates,n:number)=>a.length===n&&a.every(Number.isFinite)
const boxValid=(a:Coordinates)=>finite(a,4)&&a[2]!>a[0]!&&a[3]!>a[1]!
const gap=(a:Coordinates,b:Coordinates)=>Math.hypot(Math.max(a[0]!-b[2]!,b[0]!-a[2]!,0),Math.max(a[1]!-b[3]!,b[1]!-a[3]!,0))
// Exact coverage by union (not summed overlap) of rectangular room bands.
function covered(target:Coordinates,bands:readonly Coordinates[]) {
 const xs=[target[0]!,target[2]!,...bands.flatMap(b=>[b[0]!,b[2]!]).filter(x=>x>target[0]!&&x<target[2]!)].sort((a,b)=>a-b)
 for(let i=1;i<xs.length;i++){
  if(xs[i]===xs[i-1])continue
  const x=(xs[i]!+xs[i-1]!)/2
  const spans=bands.filter(b=>b[0]!<=x&&x<=b[2]!).map(b=>[b[1]!,b[3]!]).sort((a,b)=>a[0]!-b[0]!)
  let y=target[1]!
  for(const span of spans){if(span[0]!>y)break;if(span[1]!>y)y=span[1]!}
  if(y<target[3]!-1e-7)return false
 }
 return true
}
function transformedRect(outlet:Coordinates,inward:Coordinates,halfWidth:number,from:number,to:number) {
 const tangent=[-inward[1]!,inward[0]!]
 const points=[-halfWidth,halfWidth].flatMap(w=>[from,to].map(n=>[outlet[0]!+tangent[0]!*w+inward[0]!*n,outlet[1]!+tangent[1]!*w+inward[1]!*n]))
 return [Math.min(...points.map(p=>p[0]!)),Math.min(...points.map(p=>p[1]!)),Math.max(...points.map(p=>p[0]!)),Math.max(...points.map(p=>p[1]!))]
}

/** The appliance-side alternative never upgrades the fixed supply or fitted handling verdict. */
export function compareRoomLightingService(input:RoomLightingServiceInput, c:RoomLightingServiceComponents) {
 const {outlet,inward,roomBands,occupied}=input
 if(!input.sourceId||!input.stationId||!finite(outlet,3)||!finite(inward,2)||Math.abs(inward[0]!)+Math.abs(inward[1]!)!==1||!inward.every(Number.isInteger)||!roomBands.length||!roomBands.every(boxValid)||!occupied.every(v=>v.id&&boxValid(v.box))||!Number.isFinite(input.ceilingZ)||input.ceilingZ<=0||
    !finite(c.plugEnvelopeMm,3)||!finite(c.unpluggedPlugEnvelopeMm,3)||![...c.plugEnvelopeMm,...c.unpluggedPlugEnvelopeMm,c.plugDrawMm,c.socketGripNormalMm,c.operatorRadiusMm,c.reachLimitMm,c.clearanceMm,c.kneelingShoulderMm].every(x=>Number.isFinite(x)&&x>0)||
    (input.operatorCentre!==undefined&&!finite(input.operatorCentre,2)))throw TypeError('IAS_ROOM_SERVICE_INPUT_INVALID')
 const halfWidth=Math.max(c.plugEnvelopeMm[0]!,c.unpluggedPlugEnvelopeMm[0]!)/2
 const halfHeight=Math.max(c.plugEnvelopeMm[1]!,c.unpluggedPlugEnvelopeMm[1]!)/2
 const normalDepthMm=Math.max(c.plugEnvelopeMm[2]!,c.unpluggedPlugEnvelopeMm[2]!+c.plugDrawMm)
 const useDepthMm=Math.max(normalDepthMm,c.plugEnvelopeMm[2]!+c.socketGripNormalMm)
 const normalDrawPlanMm=transformedRect(outlet,inward,halfWidth,0,normalDepthMm)
 const usePlanMm=transformedRect(outlet,inward,halfWidth,0,useDepthMm)
 const installedPlanMm=transformedRect(outlet,inward,c.plugEnvelopeMm[0]!/2,0,c.plugEnvelopeMm[2]!)
 const withdrawnPlanMm=transformedRect(outlet,inward,c.unpluggedPlugEnvelopeMm[0]!/2,c.plugDrawMm,c.plugDrawMm+c.unpluggedPlugEnvelopeMm[2]!)
 const operatorCentre=input.operatorCentre??[outlet[0]!+430*inward[0]!-200*inward[1]!,outlet[1]!+430*inward[1]!+200*inward[0]!]
 const R=c.operatorRadiusMm
 const operatorPlanMm=[operatorCentre[0]!-R,operatorCentre[1]!-R,operatorCentre[0]!+R,operatorCentre[1]!+R]
 const reaches=[0,c.plugDrawMm].map(s=>Math.hypot(outlet[0]!+s*inward[0]!-operatorCentre[0]!,outlet[1]!+s*inward[1]!-operatorCentre[1]!,outlet[2]!-c.kneelingShoulderMm))
 const reachReserveMm=c.reachLimitMm-Math.max(...reaches)
 const useContained=covered(usePlanMm,roomBands)
 const operatorContained=covered(operatorPlanMm,roomBands)
 const verticalReserveMm=Math.min(outlet[2]!-halfHeight,input.ceilingZ-outlet[2]!-halfHeight)
 const obstructions=occupied.map(o=>({id:o.id,plugDrawGapMm:gap(normalDrawPlanMm,o.box),useGapMm:gap(usePlanMm,o.box),operatorGapMm:gap(operatorPlanMm,o.box)}))
 const issues:string[]=[]
 if(!useContained||verticalReserveMm<c.clearanceMm)issues.push('IAS_ROOM_SERVICE_DRAW_OUTSIDE_ROOM')
 if(!operatorContained)issues.push('IAS_ROOM_SERVICE_OPERATOR_OUTSIDE_ROOM')
 if(reachReserveMm<0)issues.push('IAS_ROOM_SERVICE_OPERATOR_REACH_REJECTED')
 if(obstructions.some(o=>o.plugDrawGapMm<c.clearanceMm||o.useGapMm<c.clearanceMm||o.operatorGapMm<c.clearanceMm))issues.push('IAS_ROOM_SERVICE_OCCUPIED_ACCESS_REJECTED')
 const result={
  method:'ias-room-appliance-service/1', sourceId:input.sourceId,stationId:input.stationId,
  outlet,inward,installedPlanMm,withdrawnPlanMm,normalDrawPlanMm,usePlanMm,normalDepthMm,useDepthMm,plugZRangeMm:[outlet[2]!-halfHeight,outlet[2]!+halfHeight],
  operatorCentreMm:operatorCentre,operatorPlanMm,kneelingShoulderMm:c.kneelingShoulderMm,useContained,operatorContained,reachReserveMm,verticalReserveMm,
  obstructions,issues,status:issues.length?'GEOMETRY_REJECTED' as const:'CONDITIONAL_APPLIANCE_ACCESS' as const,
  supportedSequence:[
   {phase:'identify and disconnect',support:'Lamp remains on its own floor or tabletop bearing; hold plug at exposed outlet, not cable.',boundary:'Isolate fixed circuit if enclosure work is required. Ordinary unplugging touches only the plug.'},
   {phase:'normal plug draw',support:'Same lamp bearing; grip plug and withdraw through the explicit roomward access strip.',boundary:'No high sleeve, lining release, gland or hidden connector is involved.'},
   {phase:'receive at first safe rest',support:'Keep isolated lamp upright at its existing bearing; gather and support the released cord and plug separately without dangling.',boundary:'Actual factory flex, plug position, hand/temporary rest and body envelope must be confirmed.'},
   {phase:'renew and replace',support:'Replace an actual user-replaceable source on its stable base, or carry the isolated complete appliance using its tested grip and packed cord to a separate stable rest.',boundary:'No assumed complete fitted moving envelope, mass or carrying capacity.'},
   {phase:'reinstate',support:'Replacement bears on the same verified position before reconnecting; lead returns to the declared protected route.',boundary:'Ordinary manual function check; fixed-circuit tests remain separate.'}
  ],
  minimumWholeClearanceMm:null,unsupportedStateCount:null,
  completeFittedMovingEnvelopeQualified:false,fixedSupplyRenewalQualified:false,physicalAcceptance:false,
  fixedSupplyBoundary:'This comparison begins at the exposed ordinary station. A geometrically available plug does not establish independently supplied upstream cable, containment, terminations or safe protective boundary.'
 }
 return {...result,applicabilityDigest:sha256SemanticFingerprint({input,components:c,result})}
}

export interface LowBoundaryInput {
 readonly sourceId:string
 readonly existingAxis:Coordinates // X,Z
 readonly adjacentAxis:Coordinates // X,Z
 readonly coreFacesYMm:Coordinates // south,north
 readonly finishFacesYMm:Coordinates // south,north
 readonly wallXRangeMm:Coordinates
 readonly doorRoughXMm:Coordinates
 readonly crossingXZMm:Coordinates // proposed lower cut
 readonly mouthMm:number
 readonly stockDiameterMm:number
 readonly capEnvelopeMm:Coordinates // outer diameter,length
 readonly guideRadialAllowanceMm:number
 readonly boreMm:number
 readonly roomHeightMm:number
 readonly settingMm:number
}
/** Different new comparison: use the existing raw-stock/cap screen at a low straight
 * access. No retrospective bore, housing or seal choice. Bends relocate outside
 * lining to openable surface routes; they may not occupy the straight mouth. */
export function compareLowStraightBoundary(s:LowBoundaryInput){
 const pair=[s.existingAxis,s.adjacentAxis,s.coreFacesYMm,s.finishFacesYMm,s.wallXRangeMm,s.doorRoughXMm,s.crossingXZMm,s.capEnvelopeMm]
 if(!s.sourceId||!pair.every(v=>finite(v,2))||![s.mouthMm,s.stockDiameterMm,s.guideRadialAllowanceMm,s.boreMm,s.roomHeightMm,s.settingMm,...s.capEnvelopeMm].every(x=>Number.isFinite(x)&&x>0)||
    s.finishFacesYMm[0]!>=s.coreFacesYMm[0]!||s.coreFacesYMm[0]!>=s.coreFacesYMm[1]!||s.coreFacesYMm[1]!>=s.finishFacesYMm[1]!||
    s.wallXRangeMm[0]!>=s.wallXRangeMm[1]!||s.doorRoughXMm[0]!>=s.doorRoughXMm[1]!)throw TypeError('IAS_ROOM_LOW_BOUNDARY_INPUT_INVALID')
 const [x,z]=s.crossingXZMm, [studyY,hallY]=s.finishFacesYMm
 const fullCrossingMm=hallY!-studyY!,capLengthMm=s.capEnvelopeMm[1]!,axialRequirementMm=fullCrossingMm+capLengthMm
 const boreRadius=s.boreMm/2+s.settingMm
 const openingReserveMm=Math.min(x!-s.wallXRangeMm[0]!,s.wallXRangeMm[1]!-x!,z!,s.roomHeightMm-z!,Math.max(s.doorRoughXMm[0]!-x!,x!-s.doorRoughXMm[1]!,0))-boreRadius
 const adjacentCentresMm=[s.existingAxis,s.adjacentAxis].map(p=>Math.hypot(x!-p[0]!,z!-p[1]!))
 const rawRadialReserveMm=s.mouthMm/2-s.stockDiameterMm/2-s.guideRadialAllowanceMm
 const capRadialReserveMm=s.mouthMm/2-s.capEnvelopeMm[0]!/2-s.guideRadialAllowanceMm
 const issues:string[]=[]
 if(openingReserveMm<=0)issues.push('IAS_ROOM_LOW_BOUNDARY_APERTURE_GEOMETRY_REJECTED')
 if(Math.min(rawRadialReserveMm,capRadialReserveMm)<=0)issues.push('IAS_ROOM_LOW_BOUNDARY_RAW_STOCK_REJECTED')
 const result={method:'ias-room-low-boundary/1',sourceId:s.sourceId,previousAxisXZMm:s.existingAxis,retainedAdjacentAxisXZMm:s.adjacentAxis,crossingXZMm:s.crossingXZMm,
  coreFacesYMm:s.coreFacesYMm,finishFacesYMm:s.finishFacesYMm,fullCrossingMm,boreRequirementMm:s.boreMm,mouthMm:s.mouthMm,rawRadialReserveMm,capRadialReserveMm,openingReserveMm,adjacentCentresMm,
  axialRequirementMm,studyStraightReceiverYMm:[studyY!-axialRequirementMm,studyY],hallStraightPresenterYMm:[hallY,hallY!+axialRequirementMm],
  issues,status:issues.length?'GEOMETRY_REJECTED' as const:'LOW_STRAIGHT_COMPARISON_ONLY' as const,
  strategy:'Separate new low straight access through an approved boundary (not adopted); each side receives an independently fixed, externally openable service box/trough and enough tangent for the new continuous raw cable before any forming. Isolate and support; consume old cable into supported scrap; open containment; support presentation and capture at both straight mouths; lay new raw cable in open runs; form outside finished lining; make terminations only after placing stock; reinstate supports, covers and boundary seals and test.',
  conventional:'Ordinary sheathed fixed wiring in independently supported surface metal trunking with removable lid and accessible standard boxes would eliminate the MI sealpot at this local crossing; cable and route dimensions, protection, material exception and sealing must be evidenced before replacing the existing MI direction. No cable substituted or product selected.',
  holds:['New boundary aperture and structural/fire/air/acoustic seal approval; no retrospective cutting.','Complete two-side enclosure/ports, tangent/support/cradle/hand/tool envelopes, each under current furniture and circulation.','Continuous protected upstream supply/fault/thermal/segregation route and independently supported local bends.','Fitted moving and reverse-state clearances, actual safe access, material admission and electrical testing.'],
  newBoundaryQualified:false,continuousSupplyQualified:false,minimumWholeClearanceMm:null,unsupportedStateCount:null,physicalAcceptance:false
 }
 return {...result,applicabilityDigest:sha256SemanticFingerprint({input:s,result})}
}

/** Finite chosen working-strip plan, not actual support or hand fit. Hall
 * boundary may be explicitly unknown when source lacks a contained dry area. */
export function screenStraightReceiverPlan(centreX:number, y:Coordinates, widthMm:number, requiredGapMm:number, occupied:readonly Occupied[], bands:readonly Coordinates[]|null) {
 if(!Number.isFinite(centreX)||!finite(y,2)||y[1]!<=y[0]!||![widthMm,requiredGapMm].every(v=>Number.isFinite(v)&&v>0)||!occupied.every(o=>o.id&&boxValid(o.box))||(bands!==null&&(!bands.length||!bands.every(boxValid))))throw TypeError('IAS_ROOM_RECEIVER_INPUT_INVALID')
 const planMm=[centreX-widthMm/2,y[0]!,centreX+widthMm/2,y[1]!]
 const objectChecks=occupied.map(o=>({id:o.id,gapMm:gap(planMm,o.box),requiredGapMm}))
 const conflicts=objectChecks.filter(o=>o.gapMm<requiredGapMm).map(o=>o.id)
 const roomContained=bands===null?null:covered(planMm,bands)
 return {planMm,objectChecks,conflicts,roomContained,scope:'Declared geometry only. Unknown hall floor/circulation containment is withheld.',status:conflicts.length||roomContained===false?'REJECTED' as const:roomContained===null?'BOUNDED_OBSTACLE_SCREEN_ONLY' as const:'CONDITIONAL_STRIP_GEOMETRY' as const}
}
