// Independent source-fed north tail-retention screen. Unit actions are not
// rated support capacities and a plan reservation is not an actual footing.
import assert from 'node:assert/strict'
import {pointRectDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const fmt=v=>Math.round(v*1e6)/1e6
const x1=b=>b[0]+b[2],y1=b=>b[1]+b[3]
const pointGap=(p,b)=>pointRectDistance(p,b)
const expand=(b,d)=>[b[0]-d,b[1]-d,b[2]+2*d,b[3]+2*d]
const overlapArea=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const rectGap=(a,b)=>{
 const x=Math.max(a[0]-x1(b),b[0]-x1(a)),y=Math.max(a[1]-y1(b),b[1]-y1(a))
 return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)
}
const intervalsUnion=rows=>rows.sort((a,b)=>a[0]-b[0]).reduce((out,r)=>{
 if(out.length&&out.at(-1)[1]>=r[0])out.at(-1)[1]=Math.max(out.at(-1)[1],r[1])
 else out.push([...r]);return out
},[])
function freeStrips(lo,hi,blocked){
 const union=intervalsUnion(blocked.map(([a,b])=>[Math.max(lo,a),Math.min(hi,b)]).filter(([a,b])=>a<b))
 let start=lo;const strips=[]
 for(const [a,b] of union){if(a>start)strips.push([start,a]);start=Math.max(start,b)}
 if(start<hi)strips.push([start,hi])
 return strips
}
export const wetReceiverRetentionSettings={
 mastPlan:[12125,5982,200,650],opposedFootprint:[200,650],settingEach:10,narrowGalleryClearWidth:280,
 actual:{tailMassAndInventory:null,pipeLoadAndPressure:null,structuralHostAndFounding:null,anchorLeverAndRating:null,
  independentStationaryCapture:null,movingCaptureAndDrive:null,thermalSupportAndFitting:null,toolAndAxialRelease:null,
  gradeAndClosedChamber:null,actualDryRetreat:null}
}
// Actual published product dimensions, not purchased or adopted products.
// Reference values are not ratings of the proposed complete load path.
const unionCatalogue={
 reference:'Conex Bänninger >B< Press UK Technical Brochure, P4330 p27, §§2.4.1–2.4.2',
 url:'https://conexbanninger.com/wp-content/uploads/2024/09/BPress-Tech-Brochure-UK-06-06-25-New-Branding-WEB.pdf#page=27',
 parts:{'dhw-hot':{code:'P4330 02200000',tubeOD:22,length:89,acrossFlats:[31,41],pressXy:[26,54],pressCorner:[31,45,76],insertionDepth:23},
  'dhw-return':{code:'P4330 01500000',tubeOD:15,length:78.5,acrossFlats:[25,30.5],pressXy:[26,53],pressCorner:[31,45,73],insertionDepth:22}},
 heat32MatchingPart:null,
 scope:'Published installation minima are not full wrench, counterhold, press jaw, release pilot or moving tail sweeps. No 28/35 substitution for retained 32 mm duties.'
}
const supportReferences=[
 {reference:'Walraven Cu-FiX E0565',url:'https://www.walraven.com/en/products/walraven-cu-fix-fixing-point-for-copper-pipe/',
  code:'3368015',tubeOD:15,height:34,width:55,depth:85,publishedFazN:1110,matching22or32Listed:false,adopted:false,
  limitation:'Zinc-plated three-clamp EPDM set; no qualified exterior insulated closure, direction-specific release rating or mast/footing. Fa,z is stock datum only.'},
 {reference:'Hilti MFP 1a-F HDG',url:'https://www.hilti.co.uk/c/CLS_MODULAR_SUPPORT_SYSTEM/CLS_FIXED_POINT_SLIDERS/r1736314',
  code:'304252',publishedUpperHeadlineKN:3,adopted:false,
  limitation:'Product family headline is height/configuration dependent; exact matched clamps/base/bracing, thermal closure, complete independent host and rating absent.'},
 {reference:'fischer FFPC 18-22',url:'https://www.fischer-international.com/en/products/installation-systems/fixed-points/fixed-point-solid-clamp-ffpc/581138-ffpc-18-22',
  code:'581138',tubeODRange:[18,22],width:98,height:48,band:[40,4],adopted:false,
  limitation:'Galvanised building-installation clamp; no outer thermal/retention assembly, outdoor host or complete release load rating supplied.'}
]
export function compareWetReceiverRetention(receipt,s=wetReceiverRetentionSettings,interfaces){
 assert.equal(receipt.schema,'had-wet-terminal-result/1')
 assert.equal(receipt.units,'mm');assert.equal(receipt.physicalAcceptance,false)
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetReceiverRetentionSettings.actual).sort(),'Complete actual evidence fields required')
 assert(Object.values(s.actual).every(v=>v===null),'Actual retention evidence cannot be invented')
 const b=s.mastPlan,w=s.opposedFootprint[0],l=s.opposedFootprint[1],set=s.settingEach
 assert(b.length===4&&b.every(Number.isFinite)&&b.slice(2).every(x=>x>0)&&w>0&&l>0&&set>0)
 const q=receipt.source,p=q.protectedPlan,weather=q.geometry.trialWeatherFaceX,foul=q.foulStack
 const terminal=receipt.renewal.terminal,stems=receipt.fan.lower.routes
 const gallery=receipt.renewal.crossing.galleryPlan,roof=receipt.renewal.crossing.roofPenetrations
 const bodies=receipt.fan.routeJoins.map(j=>{
  const existing=terminal.bodies.find(t=>t.centre.every((v,i)=>v===j.riserXYMm[i]))
  assert(existing,'Unbound terminal body');return {id:j.id,centre:j.riserXYMm,radius:existing.radius}
 })
 assert(bodies.length===4&&stems.length===4&&roof.riserPlans.length===4)
 const cartridge=interfaces?.cartridgePlan,beam=interfaces?.wallSupportBeamPlan,nodes=interfaces?.wallSupportNodePlans
 const isRect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r.slice(2).every(x=>x>0)
 assert(isRect(cartridge)&&isRect(beam)&&Array.isArray(nodes)&&nodes.length>0&&nodes.every(isRect),'Bound receiver cartridge and conditional STR source plans required')
 const structural={conditionalSTRBeam:beam,...Object.fromEntries(nodes.map((r,i)=>['conditionalSTRNode/'+i,r]))}
 const obligations={foul,heatPump:p.heatPump,receiver:p.eastReceiver,cartridge,spill:p.eastSpill,dock:p.dock,stage:p.utilityStage,gallery,...structural}
 const routePlans=[...receipt.fan.lower.routes,...receipt.fan.exterior.routes].map((r,i)=>({id:r.id+(i<4?'/lower':'/exterior'),points:r.pointsMm.map(([x,y])=>[x,y,0]),radius:r.radiusMm+r.sagittaMm}))
 const mastComparison=plan=>{
 const mastRaw={weather:fmt(plan[0]-weather),...Object.fromEntries(Object.entries(obligations).map(([id,r])=>[id,fmt(rectGap(plan,r))]))}
 const mastAfterSetting={weather:fmt(plan[0]-weather-2*set),...Object.fromEntries(Object.entries(obligations).map(([id,r])=>[id,fmt(rectGap(expand(plan,set),id==='gallery'?r:expand(r,set)))]))}
 const mastRiserMargins=bodies.map(a=>({id:a.id,rawReserveMm:fmt(pointGap(a.centre,plan)-a.radius),afterMastSettingMm:fmt(pointGap(a.centre,expand(plan,set))-a.radius)}))
 const expanded=expand(plan,set),routeMargins=routePlans.map(r=>({id:r.id,reserveMm:fmt(tubeBoxGap(r.points,[expanded[0],expanded[1],-1,expanded[2],expanded[3],2],r.radius))}))
 const mastPlanOnlyClear=Object.values(mastAfterSetting).every(v=>v>0)&&mastRiserMargins.every(v=>v.afterMastSettingMm>0)&&routeMargins.every(v=>v.reserveMm>0)
 return {plan,rawObstacleMarginsMm:mastRaw,afterIndependentSettingsMm:mastAfterSetting,riserMargins:mastRiserMargins,routeMargins,
  minimumFanPlanReserveMm:Math.min(...routeMargins.map(r=>r.reserveMm)),cartridgeOverlapMm2:overlapArea(plan,cartridge),mastPlanOnlyClear,independentActualFooting:null}
 }
 const firstMast=mastComparison(b)
 const eastOfStructure=Math.max(...Object.values(structural).map(x1))
 const shortenedPlans=[0,15].map(extra=>{
  const x=Math.max(b[0],Math.floor(eastOfStructure+2*set+extra)+1)
  const length=Math.min(b[3],Math.ceil(cartridge[1]-b[1]-2*set-extra)-1)
  assert(length>0,'No positive mast length before retained cartridge')
  return {faceReserveTargetMm:extra,...mastComparison([x,b[1],b[2],length]),comparativeOnly:true}
 })
 // Every candidate second footprint north of dock and south of receiving
 // spans the foul and ALL stem centres; no sampling of favourable y pose.
 const yStart=[y1(p.dock),p.eastReceiver[1]-l],allSpan=[yStart[1],yStart[0]+l]
 const samePocketPossible=yStart[0]<=yStart[1]
 const containsAllCentres=samePocketPossible&&bodies.every(a=>a.centre[1]>=allSpan[0]&&a.centre[1]<=allSpan[1])
 const intersectsEvery=r=>r[1]<allSpan[1]&&y1(r)>allSpan[0]
 assert(containsAllCentres&&intersectsEvery(foul)&&intersectsEvery(gallery),'No exact all-pose pocket certificate for substituted geometry')
 const lo=Math.max(weather,eastOfStructure),hi=p.heatPump[0]
 assert(p.heatPump[1]<=yStart[0]&&y1(p.heatPump)>=yStart[1]+l)
 const blocked=[[foul[0],x1(foul)],...bodies.map(a=>[a.centre[0]-a.radius,a.centre[0]+a.radius])]
 const toSummary=(rs)=>rs.map(([a,z])=>({range:[a,z],rawWidthMm:z-a,afterIndependentSettingsMm:Math.max(0,z-a-2*set),
  necessaryExtraWidthMm:Math.max(0,w-(z-a-2*set))}))
 const bare=toSummary(freeStrips(lo,hi,blocked)),withGallery=toSummary(freeStrips(lo,hi,[...blocked,[gallery[0],x1(gallery)]]))
 const width=gallery[2]-(receipt.renewal.crossing.section.clearWidth-s.narrowGalleryClearWidth)
 assert(width>0&&width<=gallery[2])
 const narrow=[gallery[0]+(gallery[2]-width)/2,gallery[1],width,gallery[3]]
 const withNarrowGallery=toSummary(freeStrips(lo,hi,[...blocked,[narrow[0],x1(narrow)]]))
 // The quoted two opposed settings already reject fitting; the stricter
 // check additionally expands raw retained weather/foul/HP. Source gallery
 // and source stem circles already include their own setting.
 const strictBlocked=[[foul[0]-set,x1(foul)+set],...bodies.map(a=>[a.centre[0]-a.radius,a.centre[0]+a.radius])]
 const strictBare=toSummary(freeStrips(lo+set,hi-set,strictBlocked))
 const strictWithGallery=toSummary(freeStrips(lo+set,hi-set,[...strictBlocked,[gallery[0],x1(gallery)]]))
 const strictWithNarrowGallery=toSummary(freeStrips(lo+set,hi-set,[...strictBlocked,[narrow[0],x1(narrow)]]))
 const opposing={samePocketYStartLimitsMm:yStart,commonYAcrossEveryFootprintMm:allSpan,allRiserCentresAndFoulIntersectEveryFootprint:containsAllCentres,
  nominalFootprintMm:[w,l],bare,withGallery,narrowGalleryPlan:narrow,withNarrowGallery,
  bareMinimumWidthDeficitMm:Math.min(...bare.map(x=>x.necessaryExtraWidthMm)),
  withGalleryMinimumWidthDeficitMm:Math.min(...withGallery.map(x=>x.necessaryExtraWidthMm)),
  narrowGalleryMinimumWidthDeficitMm:Math.min(...withNarrowGallery.map(x=>x.necessaryExtraWidthMm)),
  fullAxisIndependentSetting:{bare:strictBare,withGallery:strictWithGallery,withNarrowGallery:strictWithNarrowGallery,
    minimumDeficitsMm:[strictBare,strictWithGallery,strictWithNarrowGallery].map(rs=>Math.min(...rs.map(r=>r.necessaryExtraWidthMm)))},
  widthSettingScope:'Quoted raw-strip deficits subtract two opposed settings; full-axis comparison also expands raw retained edges. Neither admits a footing.',
  secondSamePocketBaseFits:withGallery.some(a=>a.afterIndependentSettingsMm>w),
  scope:'No independent footing is credited on the gallery, beneath a service or through receiving. Above-grade plan only; any vertical bypass requires fresh evidence.'}
 // Exterior comparative insulation is derived from source heat32 body +
 // actual jacket setting, rather than inventing a reduced fitted collar.
 const mat=q.material.pipeInsulation,jacket=mat.jacketThicknessEachSide
 const heatTubeOD=mat.pipeBodiesAndInsulatedOD.heat32-2*(mat.selectedInternalRadialThickness+jacket)
 const exteriorRadial=(receipt.fan.settings.exteriorOD-heatTubeOD)/2-jacket
 assert.equal(heatTubeOD,32);assert.equal(exteriorRadial,50)
 const topology=receipt.constraints.sourceTopology,referenceBar=topology.sourcePressure.historicalComparisonOnly.maxTotalGaugeBar
 assert(Number.isFinite(referenceBar)&&referenceBar>0);assert.equal(topology.sourcePressure.actualMax,null)
 const retentionFor=plan=>bodies.map(a=>{
  const [x,y]=a.centre,dx=Math.max(plan[0]-x,x-x1(plan),0),dy=Math.max(plan[1]-y,y-y1(plan),0)
  const uplift=Math.max(dx/plan[2],dy/plan[3])
  const reaction={loadPointMm:a.centre,insideMastBearingPolygon:dx===0&&dy===0,outsideNearestEdgeMm:[dx,dy],
   nearestUnsupportedLeverMm:fmt(Math.hypot(dx,dy)),minimumMomentKNmPerKN:fmt(Math.hypot(dx,dy)/1000),
   momentAboutMastCentreKNmPerKN:[fmt(-(y-(plan[1]+plan[3]/2))/1000),fmt((x-(plan[0]+plan[2]/2))/1000)],
   necessaryUpliftPerUnitDownwardLoad:fmt(uplift),necessaryCompressionPerUnitDownwardLoad:fmt(1+uplift),
   actualForceAndRating:null}
  const stem=stems.find(r=>r.id===a.id),from=stem.tangents.at(-1).out,to=stem.verticesMm.at(-1)
  assert.deepEqual(from.slice(0,2),a.centre);assert.deepEqual(to.slice(0,2),a.centre);assert(to[2]>from[2])
  const roofRow=roof.riserPlans.find(r=>r.id===a.id)
  assert.deepEqual(roofRow.centre,a.centre);assert.equal(to[2],roof.lowerStemLocalTop)
  const exposedStart=roofRow.piercesOrOverlapsRoof?Math.max(from[2],roof.galleryEffectiveRoofLocalTop):from[2]
  const aboveRoofOrOutsideLength=Math.max(0,to[2]-exposedStart)
  const caps=[
   ...Object.entries({...obligations,mast:plan}).filter(([id])=>id!=='gallery').map(([id,rect])=>({id,effectiveRadiusLimitMm:fmt(pointGap(a.centre,expand(rect,set)))})),
   {id:'weather',effectiveRadiusLimitMm:fmt(x-weather-set)},
   ...bodies.filter(c=>c.id!==a.id).map(c=>({id:c.id,effectiveRadiusLimitMm:fmt(Math.hypot(x-c.centre[0],y-c.centre[1])-c.radius)}))]
  const limiting=caps.reduce((v,r)=>r.effectiveRadiusLimitMm<v.effectiveRadiusLimitMm?r:v)
  const part=unionCatalogue.parts[a.id]??null
  let union=null
  if(part){
   const r=Math.max(...part.acrossFlats)/Math.sqrt(3)+exteriorRadial+jacket+set
   const pressMax=Math.max(...part.pressCorner)
   union={...part,effectiveCircumscribedJacketRadiusMm:fmt(r),
    radialBodyOnlyReserveMm:fmt(limiting.effectiveRadiusLimitMm-r),
    axialBodyOnlyReserveMm:fmt(aboveRoofOrOutsideLength-part.length),
    minimumExtraExposureForUnionBodyAloneMm:Math.max(0,part.length-aboveRoofOrOutsideLength),
    indicativePressDimensionReserveMm:fmt(limiting.effectiveRadiusLimitMm-set-pressMax),
    actualWrenchAndCounterholdSweep:null,actualInsertionAndReleaseTravel:null,actualFittedThermalClosure:null,adopted:false}
   if(a.id==='dhw-return'){
    const depth=supportReferences[0].depth
    union.rejectedOneStockSupportDepthComparison={catalogueDepthMm:depth,
     requiredUnionPlusOneSupportMm:part.length+depth,exposureDeficitMm:Math.max(0,part.length+depth-aboveRoofOrOutsideLength),
     scope:'If catalogue depth were axial, even union and one support fail here; no matching exterior support installation or rating.'}
   }
  }
  const tubeOD=part?.tubeOD??heatTubeOD
  return {id:a.id,reaction,stationaryTail:{relativeVerticalStraightMm:[from[2],to[2]],relativeStraightLengthMm:to[2]-from[2],
   roofEdgeOverlap:roofRow.piercesOrOverlapsRoof,relativeExposedOrOutsideStemMm:[exposedStart,to[2]],
   availableRelativeAxialLengthMm:aboveRoofOrOutsideLength,actualDatumAndAccessibleLengthMm:null,
   clearanceToIndividualCollar:caps,limitingEffectiveCollarRadius:limiting,additionalRadiusOverExistingBodyMm:fmt(limiting.effectiveRadiusLimitMm-a.radius),
   actualStationarySupportAndMovingCapture:false,requiredExposureFormula:'joint + independent retained-tail support + independent moving-capture support + end separations, settings and complete axial tool travel',
   union,matching32JointAbsent:part===null},
   referencePressureForce:{conditionalMaxGaugeBar:referenceBar,tubeODMm:tubeOD,upperForceN:fmt(Math.PI*tubeOD*tubeOD/4*referenceBar*.1),
    interpretation:'Conditional pressure thrust bound using tube OD area and historical envelope only; actual bore, provider/cap load, pressure, mass, thermal and handling forces unknown. Prove zero pressure before uncoupling.'}}
 })
 const tailRetention=retentionFor(b)
 const shortenedMastComparisons=shortenedPlans.map(p=>({...p,tailRetention:retentionFor(p.plan),actualQualified:false}))
 const simultaneousSupport=bodies.flatMap((a,i)=>bodies.slice(i+1).map(c=>{
  const distance=Math.hypot(a.centre[0]-c.centre[0],a.centre[1]-c.centre[1])
  return {a:a.id,b:c.id,maximumSumEffectiveRadiiMm:fmt(distance),equalRadiusStrictUpperMm:fmt(distance/2),
   existingTwoBodyReserveMm:fmt(distance-a.radius-c.radius),actualCollarPair:null}
 }))
 return {schema:'had-wet-receiver-retention/1',units:'mm',scope:'Bounded source-fed dry-pocket, unit-load and stock-envelope comparisons. No actual footing, support, fitting, tool, thermal or access qualification.',
  settings:s,sourceInterfaces:{cartridgePlan:cartridge,conditionalStrBeamPlan:beam,conditionalStrNodePlans:nodes,scope:'Retained RWT cartridge; STR support is a conditional reentry source, not adopted bearing.'},firstMast:{...firstMast,allLoadsOutsideBearingPolygon:tailRetention.every(r=>!r.reaction.insideMastBearingPolygon),
   singleMastWouldNeedCantileverAndUplift:tailRetention.some(r=>!r.reaction.insideMastBearingPolygon),loadCase:'One unit vertical load per stationary tail, no unproved ballast; optimistic full base-width/length anchor lever. Actual horizontal, thermal, release and fatigue loads not credited.'},
  opposing,tailRetention,shortenedMastComparisons,simultaneousSupport,catalogues:{union:unionCatalogue,supports:supportReferences},
  actual:s.actual,independentStationaryAndMovingCaptureProved:false,completeRetentionProved:false,physicalAcceptance:false}
}
