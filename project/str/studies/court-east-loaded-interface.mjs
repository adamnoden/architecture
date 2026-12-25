import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readPositiveInterfaceSource,compilePositiveInterface} from './court-east-positive-interface.mjs'
import {collectorSourceIdentity,compareCollector} from './court-east-collector.mjs'
import {mastChoice} from './court-east-positive-mast-strengthening.mjs'

// G122 finite fabrication/installation geometry trial. Never qualifies form pressure,
// grout, product resistance, movement, air/fire/water or any construction release.
const here=new URL('.',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL(name,here),'utf8'))
const bytes=path=>readFileSync(new URL(path,here))
const blob=x=>createHash('sha1').update('blob '+x.length+'\0').update(x).digest('hex')
const normalized=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(normalized):Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalized(x[k])]))
const digest=x=>createHash('sha256').update(JSON.stringify(normalized(x))).digest('hex')
const receipt=(stage,input,result)=>({stage,inputDigest:digest(input),resultDigest:digest(result)})
const expand=(b,d)=>[b[0]-d,b[1]-d,b[2]+d,b[3]+d]
const positive=v=>v>1e-8
const bbox=b=>[b[0],b[2],b[3],b[5]]
const margin=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))]
const shapeArea=p=>Math.abs(p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0)/2)
const shapePerimeter=p=>p.reduce((s,a,i)=>s+Math.hypot(a[0]-p[(i+1)%p.length][0],a[1]-p[(i+1)%p.length][1]),0)
const defaultOptions=Object.freeze({formThicknessMm:1,formEndSeamMm:1,coformSignedErrorMm:5,formGaugeMm:4,settingMm:20,motionMm:3,throughPlaneMotionMm:3,insertionMm:1,flangeMm:10,localFabricationMm:1,transitionDepthMm:40})

export function readLoadedInterfaceSource(){
 const positiveSource=readPositiveInterfaceSource(),m=JSON.parse(positiveSource.matBytes),edgeBytes=bytes('../../mat/studies/loggia-roof-edge.json')
 const upstream={}
 for(const [name,ref] of Object.entries(m.inputs))if(typeof ref==='object'&&ref.path&&ref.blob){
  upstream[name]={path:ref.path,bytes:bytes('../../../'+ref.path)}
 }
 const haunchBytes=bytes('court-east-haunch-reentry-replay.json'),renewalBytes=bytes('court-east-rail-renewal-replay.json')
 return {positiveSource,edgeBytes,edgeBlob:blob(edgeBytes),upstream,haunchBytes,haunchBlob:blob(haunchBytes),renewalBytes,renewalBlob:blob(renewalBytes)}
}
function authenticate(src){
 const prior=compilePositiveInterface(src.positiveSource)
 const mat=JSON.parse(src.positiveSource.matBytes)
 for(const [name,ref] of Object.entries(mat.inputs))if(typeof ref==='object'&&ref.path&&ref.blob){
  assert.equal(src.upstream[name]?.path,ref.path,'Missing MAT upstream source: '+name)
  assert.equal(blob(src.upstream[name].bytes),ref.blob,'Stale historical MAT upstream source: '+name)
 }
 assert.equal(blob(src.edgeBytes),src.edgeBlob,'Tampered edge bytes')
 assert.equal(src.edgeBlob,mat.inputs.MATedge.blob,'Stale historical edge identity')
 assert.equal(blob(src.haunchBytes),src.haunchBlob,'Tampered haunch bytes')
 assert.equal(blob(src.renewalBytes),src.renewalBlob,'Tampered renewal bytes')
 return {prior,mat,edge:JSON.parse(src.edgeBytes)}
}

/** Near face is generated from UC flange datum and not a free-standing block.
 * Finite local trial shutter sits behind that face in the side void; continuous
 * full-length joint may use separate site form. Trial not evidence of retention. */
function closureForm(s,c,choice,o){
 const closure=s.native.stock.closures.find(m=>m.id==='closure-87'),seat=s.native.geometry.seats.find(m=>m.id==='portal-court/east'),step=s.joined.seats.find(m=>m.id==='west').box
 const flange=seat.steelContact,z=s.native.stock.zMm,[zBottom,zTop]=s.native.geometry.steelZ,p=s.portalSection
 const plank=s.native.stock.units.find(m=>m.id==='over-loggia/P1')
 assert(closure&&plank&&flange[3]===closure.rect[1]&&plank.rect[1]===closure.rect[3],'Native generated flange / closure / plank datum chain changed; explicit coform reentry')
 const nominal=closure.rect[1]-step[4],width=closure.rect[3]-closure.rect[1],depth=z[1]-z[0]
 const toe=choice.weldToeMm,afterToe=nominal-toe
 const near=closure.rect[1],innerBottom=zBottom+p.flangeThicknessMm,innerTop=zTop-p.flangeThicknessMm
 const X=[Math.max(flange[0],step[0]-20),Math.min(flange[2],step[3]+20)]
 const shutter=[X[0],near-o.formThicknessMm,innerBottom+o.formEndSeamMm,X[1],near,innerTop-o.formEndSeamMm]
 const sideVoidWidth=near-(seat.axis[1]+p.webThicknessMm/2+p.rootRadiusMm)
 const gaugeY=[step[4]+toe,step[4]+toe+o.formGaugeMm],gaugeZ=[zTop+15.4,zTop+25.4],gaugeX=[step[0],step[3]],approachX=[step[0]-120,step[3]]
 const gauge=[gaugeX[0],gaugeY[0],gaugeZ[0],gaugeX[1],gaugeY[1],gaugeZ[1]]
 const sweep=[approachX[0],gauge[1],gauge[2],approachX[1],gauge[4],gauge[5]]
 const verticalGaugeMargin=Math.min(gauge[2]-zTop,s.joined.main.box[2]-gauge[5],s.joined.stem.box[2]-gauge[5],gauge[2]-z[1])
 const pointErrors=[-o.coformSignedErrorMm,o.coformSignedErrorMm].map(relative=>({relativeErrorMm:relative,stepToFaceAfterToeMm:afterToe+relative,gaugeAfterErrorMm:near+relative-gauge[4]}))
 const coformMin=afterToe-o.coformSignedErrorMm,gaugeLimit=afterToe-o.formGaugeMm
 const stiffener=c.masts.find(m=>m.id==='portal-court/east').stiffener
 const northPanels=stiffener.panels.filter(p=>p.xMm[0]<X[1]&&p.xMm[1]>X[0]&&p.yzPolygon.some(v=>v[0]>seat.axis[1]))
 const northMaxY=Math.max(...northPanels.flatMap(p=>p.yzPolygon.map(v=>v[0])))
 const stiffenerAfterToeShop=northPanels.length?shutter[1]-northMaxY-choice.weldToeMm-choice.shopRelativeMm:null
 const fastenerAfterToeShop=shutter[1]-s.mechanical.boltEnvelopeY[1]-choice.shopRelativeMm-choice.weldToeMm
 // The flange face is directly exposed above native floor top only over 9.6mm.
 // A separate 3mm-high survey shoe at the actual steel face has finite access
 // before upper stock encloses the step. It does NOT contact the cured grout.
 const witnessShoe=[gauge[0],near,z[1]+4,gauge[3],near+4,z[1]+7]
 const witnessApproach=[witnessShoe[0],witnessShoe[1],witnessShoe[2],witnessShoe[3],witnessShoe[4]+20,witnessShoe[5]]
 const witnessVerticalRoom=Math.min(witnessShoe[2]-z[1],zTop-witnessShoe[5])
 const witnessAfterMeasuredRelativeZ=witnessVerticalRoom-2
 // Trial two-level, removable co-jig: fixed steel-face shoe and a sliding
 // step-face witness on a return arm. All pieces occupy measured space.
 // The jaw is retracted during approach. Geometry only: stiffness,
 // calibration and survey uncertainty are not an approved instrument.
 const trialSignedErrorMm=4,coJigStations=[step[0]+5,step[3]-15].map(x=>{
  const jawY=[step[4]-trialSignedErrorMm,step[4]+trialSignedErrorMm],receiverY=jawY[1]+1
  const shoe=[x,near,witnessShoe[2],x+10,near+4,witnessShoe[5]]
  const riser=[x,near+2,witnessShoe[5],x+10,near+4,gauge[5]+20]
  const arm=[x,receiverY,gauge[5]+18,x+10,near+4,gauge[5]+20]
  const jawEnvelope=[x,jawY[0],gauge[5]+10,x+10,receiverY,gauge[5]+20]
  const shoeSweep=[shoe[0],shoe[1],shoe[2],shoe[3],shoe[4]+20,shoe[5]]
  const plankPlanSeparationMm=margin([shoeSweep[0],shoeSweep[1],shoeSweep[3],shoeSweep[4]],plank.rect)
  // Plank can move independently by 20 in plan and 50 in combined Z.
  // Nominal gap is not a fitted post-plank approach.
  const plankPlanAfterIndependentMm=plankPlanSeparationMm-choice.settingMm
  const plankZAfterIndependentMm=shoeSweep[2]-z[1]-50
  return {shoeBox:shoe,shoeSweepBox:shoeSweep,plankPlanSeparationMm,plankPlanAfterIndependentMm,plankZAfterIndependentMm,postPlankFittedApproach:positive(Math.max(plankPlanAfterIndependentMm,plankZAfterIndependentMm)),datumRiserBox:riser,returnArmBox:arm,slidingJawEnvelope:jawEnvelope,jawContactSignedYRangeMm:jawY,retractedArmToMaxStepFaceMm:receiverY-jawY[1],retractedArmAfterCalibrationMm:receiverY-jawY[1]-.5,signedJawCorners:jawY.map(y=>({actualStepFaceY:y,advanceMm:receiverY-y,contactJawBox:[x,y,jawEnvelope[2],x+10,receiverY,jawEnvelope[5]],positiveBeforeContact:receiverY>y})),jawExtensionRangeMm:[receiverY-jawY[1],receiverY-jawY[0]],retractedApproachTranslationYMm:20,upperArmToJoinedMainMm:s.joined.main.box[2]-arm[5],minNominalRiserToFlangeYMm:riser[1]-near,riserAfterCalibrationYMm:riser[1]-near-.5,conditionalGeometry:positive(s.joined.main.box[2]-arm[5])&&positive(witnessAfterMeasuredRelativeZ)&&positive(receiverY-jawY[1]-.5)}
 })
 const toleranceAllocation=[{stage:'flange datum transfer calibration',maxAbsMm:.5},{stage:'step relative set',maxAbsMm:1},{stage:'shutter face to datum',maxAbsMm:.5},{stage:'pour/closure face movement',maxAbsMm:1},{stage:'combined witness measurement uncertainty',maxAbsMm:1}]
 const finiteShutterGeometry=sideVoidWidth>o.formThicknessMm&&shutter[5]>shutter[2]&&X[1]>X[0]&&o.formEndSeamMm>0&&(stiffenerAfterToeShop===null||positive(stiffenerAfterToeShop))&&positive(fastenerAfterToeShop)
 return {id:closure.id,nativeFlangeRectXY:flange,joinedStepBox:step,joinedMainBox:s.joined.main.box,joinedStemBox:s.joined.stem.box,nativeClosureRectXY:closure.rect,nativeClosureZMm:z,nearestPlankRectXY:plank.rect,fullClosureWidthMm:width,fullClosureDepthMm:depth,volumeMm3:width*depth*(closure.rect[2]-closure.rect[0]),
  nativeSharedDatumY:near,stepToFaceNominalMm:nominal,stepToFaceAfterToeMm:afterToe,independentSetting20AfterToeMm:afterToe-choice.settingMm,coformSignedBudgetMm:o.coformSignedErrorMm,coformToleranceCorners:pointErrors,coformMinAfterToeMm:coformMin,independentClosureWidthAfterSettingMm:width-choice.settingMm,
  shutterTrial:{box:shutter,localControlLengthMm:X[1]-X[0],fullClosureLengthMm:closure.rect[2]-closure.rect[0],portalFlangeInnerZMm:[innerBottom,innerTop],sideVoidToRootMm:sideVoidWidth,nearestNorthStiffenerAfterToeShopMm:stiffenerAfterToeShop,existingBoltEnvelopeAfterToeShopMm:fastenerAfterToeShop,topBottomSeamsMm:o.formEndSeamMm,thicknessMm:o.formThicknessMm,behindNativeGroutFace:true,localFit:finiteShutterGeometry,restOfRunFormAndEndSeamsUnproved:true,materialFixingAndFormPressureAccepted:false},
  gaugeTrial:{bladeBox:gauge,sweepBox:sweep,approachTranslationMm:120,minVerticalAvoidanceMm:verticalGaugeMargin,physicalFlangeDatumWitness:{shoeBox:witnessShoe,sweptApproachBox:witnessApproach,flangeExposedHeightNominalMm:zTop-z[1],verticalClearanceMm:witnessVerticalRoom,requiresMeasuredClosureTopRelativeZMm:2,verticalAfterMeasuredRelativeZMm:witnessAfterMeasuredRelativeZ,independent50mmCamberCanObscureWitness:true,nominalAccess:positive(witnessAfterMeasuredRelativeZ),asBuiltMeasured:false,scope:'Steel-edge shoe tests flange reference at Z+4..+7 above native closure; separate direct near-face survey before pour and cured top edge required. The projected toe blade alone cannot contact cured vertical face.'},nominalPassageReserveMm:near-gauge[4],minSignedPassageReserveMm:Math.min(...pointErrors.map(p=>p.gaugeAfterErrorMm)),relativeErrorUpperLimitForGaugeMm:gaugeLimit,requiresMeasuredAbsoluteErrorStrictlyBelowMm:gaugeLimit,gaugeAtBudgetPass:positive(gaugeLimit-o.coformSignedErrorMm),nominalGeometricTrial:positive(near-gauge[4])&&positive(verticalGaugeMargin)&&finiteShutterGeometry&&positive(witnessAfterMeasuredRelativeZ),asBuiltMeasured:false},
  tighterCoJigTarget:{trialSignedErrorMm,minimumAfterToeMm:afterToe-trialSignedErrorMm,minimumGaugeReserveMm:gaugeLimit-trialSignedErrorMm,positiveGaugeComparison:positive(gaugeLimit-trialSignedErrorMm),toleranceAllocation,absoluteSumMm:toleranceAllocation.reduce((n,r)=>n+r.maxAbsMm,0),stations:coJigStations,allNominalStationsFit:coJigStations.every(r=>r.conditionalGeometry),allPostPlankStationsFit:coJigStations.every(r=>r.postPlankFittedApproach),requiresBeforePlankOrAlternativeSurvey:true,scope:'Temporary two-level steel-edge / mid-height step-face gauge. Approach with upper sliding jaw retracted, contact exposed flange first then advance jaw to the actual mid-height step face; station west sweep can fail after independent plank setting/camber; only pre-plank nominal approach or separate as-built survey allowed. Requires no weld protrusion at witness station and calibrated rigid fixture before relying on datum transfer. Separate shutter setting and directly observed as-built cured grout face must meet whole signed budget. Proposed allocations only; no shop capability or form retention assumed.',instrumentCalibrationAndShopCapabilityAccepted:false,actualAchievementWitnessed:false},sequence:['survey common flange/step datum before final joined T and masonry enclosure','fit local side shutter in native flange void and retain the remote run and end seams; establish separate form-pressure method','inspect flush near-face line against actual flange, set plank on its own datum, and survey both closure faces','pour/cure qualified closure without admitting structural bearing transfer; directly survey cured top edge and use separate flange datum witness and projected 4mm toe gauge before mast and upper masonry enclose access; if independent camber obscures the witness, require pre-pour evidence and alternative measured survey, not a hidden pass','withdraw temporary gauge from above/from west; no underside worker assumed; stop rather than pack if gauge or form-retention witness fails'],
  conditionalClear:positive(coformMin)&&finiteShutterGeometry,strictGaugeAtSpecifiedWorstCase:positive(gaugeLimit-o.coformSignedErrorMm),allAsBuiltTolerancesAccepted:false,groutFillAndShearAccepted:false,scope:'The local shutter bounds an existing grout edge; this is not a new structural bearing or a continuous water/air seal. 5mm error is only a screening bound. The 4mm gauge fails its adverse corner: a tighter measured co-jig is necessary.'}
}

/** Offset of actual connected, concentric upper/lower/web section; uses its
 * union contour (not a rectangular opening). Offset tolerance is L-infinity.
 */
export function profileContour(stock,d){
 const by=z=>stock.find(v=>v.id.endsWith('/'+z)).rectXZ
 const lower=expand(by('lower'),d),web=expand(by('web'),d),upper=expand(by('raised'),d)
 assert(lower[0]<web[0]&&upper[0]<web[0]&&lower[2]>web[2]&&upper[2]>web[2],'Not a flanged stock section')
 assert(lower[3]<upper[1]&&web[1]<=lower[3]&&web[3]>=upper[1],'Offset fills web channel or loses intersection')
 return [[lower[0],lower[1]],[lower[2],lower[1]],[lower[2],lower[3]],[web[2],lower[3]],[web[2],upper[1]],[upper[2],upper[1]],[upper[2],upper[3]],[upper[0],upper[3]],[upper[0],upper[1]],[web[0],upper[1]],[web[0],lower[3]],[lower[0],lower[3]]]
}
function splitRing(stock,inner,outer){
 const cx=(outer[0][0]+outer[1][0])/2
 const arc=(p,start,end)=>{const a=[];for(let i=start;i<=end;i++)a.push(p[i]);return a}
 const right=[ [cx,outer[0][1]],...arc(outer,1,6),[cx,outer[6][1]],[cx,inner[6][1]],...arc(inner,1,6).reverse(),[cx,inner[0][1]] ]
 const left=[ [cx,outer[0][1]],outer[0],...arc(outer,7,11).reverse(),[cx,outer[6][1]],[cx,inner[6][1]],...arc(inner,7,11),inner[0],[cx,inner[0][1]] ]
 const ringArea=shapeArea(outer)-shapeArea(inner)
 assert(Math.abs(shapeArea(left)+shapeArea(right)-ringArea)<1e-5,'Split finite ring halves do not partition land')
 const halfTravelMm=Math.max(cx-outer[0][0],outer[1][0]-cx)+10
 return {halfTravelMm,halves:[{id:'west',polygonXZ:left,areaMm2:shapeArea(left),sweepXZ:[bounds(left)[0]-halfTravelMm,bounds(left)[1],cx,bounds(left)[3]],translationX:halfTravelMm},{id:'east',polygonXZ:right,areaMm2:shapeArea(right),sweepXZ:[cx,bounds(right)[1],bounds(right)[2]+halfTravelMm,bounds(right)[3]],translationX:-halfTravelMm}],
  scope:'Translate the half-ring monotonically toward the profile from the outside along X; aperture skips the entire set/motion stock envelope at all its z intervals. Sequential installation necessary; simultaneous half sweeps can overlap.'}
}
function materialFitting(s,c,prior,mat,edge,o,had){
 const [[q],[,oldReturnZ],,,[wallQ,legacyFinishZ],wallTail]=mat.sections.clearBay.warmAirPolylineQZ,oldRoofDatum=edge.geometry.wallLineWeather
 assert(q===550&&wallTail[0]===wallQ,'Legacy MAT downstand / wall tie changed: explicit connection reentry')
 const theta=s.roof.pitchDeg*Math.PI/180,cos=Math.cos(theta),tan=Math.tan(theta),layers=s.native.geometry.roof.normalLayers
 const avIndex=layers.findIndex(x=>x[0]==='metalAVCL'),roofNormal=layers.reduce((a,b)=>a+b[1],0),normalAbove=layers.slice(avIndex).reduce((a,b)=>a+b[1],0),metalThickness=layers[avIndex][1]
 assert(avIndex>0&&Math.abs(roofNormal/cos-s.roof.buildDepth)<1e-6&&roofNormal===edge.geometry.normalStack,'Current roof recipe no longer same as historical layer control')
 const weatherZ=a=>s.roof.eaves+a*tan,underZ=a=>weatherZ(a)-s.roof.buildDepth,avclZ=a=>weatherZ(a)-normalAbove/cos
 assert(Math.abs((oldRoofDatum+q*tan-normalAbove/cos)-mat.sections.clearBay.warmAirPolylineQZ[0][1])<1e-6,'Historical upper warm tie datum no longer matches historical roof recipe')
 const y=s.roof.shell-q,Y2=y-o.transitionDepthMm,D=o.settingMm+o.motionMm+o.insertionMm,oD=D+o.flangeMm
 const profiles=prior.profiles.map(p=>{
  const actual=c.roof.members.filter(m=>m.id.startsWith(p.id+'/')&&m.box[1]<y&&m.box[4]>y).map(m=>({id:m.id,rectXZ:bbox(m.box),yMm:[m.box[1],m.box[4]]}))
  assert.equal(actual.length,3,'Unexpected actual crossed members at updated interface')
  const stock=profileContour(actual,0),opening=profileContour(actual,D),outer=profileContour(actual,oD),box=bounds(outer),openingBox=bounds(opening)
  const zLowerMargin=box[1]-o.localFabricationMm-s.ceiling.topZ,zUpperMargin=underZ(q)-box[3]-o.localFabricationMm
  const transitionInsideStock=actual.every(m=>m.yMm[0]<Y2&&m.yMm[1]>y+metalThickness)
  const nearestThroughPlaneMemberEndMm=Math.min(...actual.flatMap(m=>[Y2-m.yMm[0],m.yMm[1]-(y+metalThickness)]))
  const throughPlaneMemberEndReserveMm=nearestThroughPlaneMemberEndMm-o.settingMm-o.throughPlaneMotionMm-o.localFabricationMm
  const transitionDepthAfterSettingMotionMm=o.transitionDepthMm-o.settingMm-o.throughPlaneMotionMm-o.localFabricationMm
  const centre=(box[0]+box[2])/2,split=centre,halves=splitRing(stock,opening,outer)
  return {id:p.id,centreX:centre,actualStock:actual,stockContourXZ:stock,openingContourXZ:opening,outerFlangeContourXZ:outer,openingBoxXZ:openingBox,outerFlangeBoundsXZ:box,openingAreaMm2:shapeArea(opening),rectangularBoundingAreaMm2:(openingBox[2]-openingBox[0])*(openingBox[3]-openingBox[1]),openingPerimeterMm:shapePerimeter(opening),outerPerimeterMm:shapePerimeter(outer),outerMinusOpeningAreaMm2:shapeArea(outer)-shapeArea(opening),
   apertureSettingMm:o.settingMm,apertureMotionMm:o.motionMm,positiveInsertionMm:o.insertionMm,flangeLandMm:o.flangeMm,localFabricationMm:o.localFabricationMm,flangeLandAfterTwoIndependentLocalSettingsMm:o.flangeMm-2*o.localFabricationMm,concaveCorners:4,splitSeamLengthsMm:[o.flangeMm,o.flangeMm],splitSheetX:split,splitRing:halves,plateThicknessMm:metalThickness,plateY:[y,y+metalThickness],transitionY:[Y2,y],transitionInsideStock,nearestThroughPlaneMemberEndMm,throughPlaneMemberEndReserveMm,throughPlaneMotionMm:o.throughPlaneMotionMm,transitionDepthAfterSettingMotionMm,
   minimumFlangeToCeilingMm:zLowerMargin,minimumFlangeToRoofUndersideMm:zUpperMargin,fit:positive(zLowerMargin)&&positive(zUpperMargin)&&positive(o.insertionMm)&&transitionInsideStock&&positive(throughPlaneMemberEndReserveMm)&&positive(transitionDepthAfterSettingMotionMm),trialTwoSplitPlateHalves:true,continuousFoldedOrFlexibleSealSpecified:false,actualFireAirVapourWaterSealAccepted:false}
 })
 for(const p of profiles){
  for(const h of p.splitRing.halves){
   h.minReserveToOtherFittedOuterLandAfterLocalMm=Math.min(...profiles.filter(v=>v.id!==p.id).map(v=>margin(h.sweepXZ,v.outerFlangeBoundsXZ)-2*o.localFabricationMm))
   h.minReserveToOtherMovedSteelAfterLocalMm=Math.min(...profiles.filter(v=>v.id!==p.id).map(v=>margin(h.sweepXZ,expand(bounds(v.stockContourXZ),o.settingMm+o.motionMm))-o.localFabricationMm))
   h.sequentialNeighborGeometry=positive(h.minReserveToOtherFittedOuterLandAfterLocalMm)&&positive(h.minReserveToOtherMovedSteelAfterLocalMm)
  }
  p.splitRing.sequentialNeighborGeometry=p.splitRing.halves.every(h=>h.sequentialNeighborGeometry)
  p.fit=p.fit&&p.splitRing.sequentialNeighborGeometry&&positive(p.flangeLandAfterTwoIndependentLocalSettingsMm)
 }
 const wallPlanSweeps=profiles.flatMap(p=>p.splitRing.halves.flatMap(h=>had.upperWalls.filter(w=>w.a[0]===w.b[0]).map(w=>{
  const core=[w.structuralCore[0],Math.min(w.a[1],w.b[1]),w.structuralCore[1],Math.max(w.a[1],w.b[1])]
  const finished=[w.finishedFaces[0],core[1],w.finishedFaces[1],core[3]]
  const sweep=[h.sweepXZ[0],y,h.sweepXZ[2],y+metalThickness]
  return {profile:p.id,half:h.id,wall:w.id,sweepPlan:sweep,corePlan:core,finishedPlan:finished,coreMarginMm:margin(sweep,core),finishedMarginMm:margin(sweep,finished),wallTopAndStagingAccepted:false}
 }).filter(v=>v.coreMarginMm<0||v.finishedMarginMm<0)))
 const gaps=profiles.slice(1).map((p,i)=>({left:profiles[i].id,right:p.id,adjacentOuterFlangesAfterSettingMm:p.outerFlangeBoundsXZ[0]-profiles[i].outerFlangeBoundsXZ[2]-2*o.localFabricationMm}))
 // Derive legacy projection from authored warm-air line and source joined occurrence.
 const historical=mat.sections.clearBay.warmAirPolylineQZ
 const oldReturnQ=historical[2][0]
 // 260 legacy head in the actual ordinary-eave source occurrence.
 const candidatePolyline=[[q,avclZ(q)],[q,s.ceiling.topZ],[wallQ,s.ceiling.topZ],[wallQ,wallTail[1]]]
 const legacyHead=deriveLegacyHead(mat)
 const horizontalReturn=[wallQ,s.ceiling.topZ-1,q,s.ceiling.topZ]
 const legacyOverlap=[Math.min(horizontalReturn[2],legacyHead[2])-Math.max(horizontalReturn[0],legacyHead[0]),Math.min(horizontalReturn[3],legacyHead[3])-Math.max(horizontalReturn[1],legacyHead[1])]
 const transformedHeadStock=c.roof.members.filter(m=>m.kind==='header').map(m=>({id:m.id,qRangeMm:[s.roof.shell-m.box[4],s.roof.shell-m.box[1]],zRangeMm:[m.box[2],m.box[5]],marginToBottomReturnMm:margin(horizontalReturn,[s.roof.shell-m.box[4],m.box[2],s.roof.shell-m.box[1],m.box[5]])-o.settingMm-o.motionMm}))
 const transformedMastStock=c.masts.map(m=>({id:m.id,qRangeMm:[s.roof.shell-m.mast[4],s.roof.shell-m.mast[1]],zRangeMm:[m.mast[2],m.mast[5]],marginToBottomReturnMm:margin(horizontalReturn,[s.roof.shell-m.mast[4],m.mast[2],s.roof.shell-m.mast[1],m.mast[5]])-o.settingMm-o.motionMm}))
 // Do not shift the whole existing route. Only update roof endpoint using its source
 // layer depth. End purlin comparison is translated as a geometric recipe sensitivity.
 const purlinQBounds=bounds(edge.geometry.purlinCorners),edgeMountGap=q-purlinQBounds[2]-metalThickness-10
 const transitionQ=[q,q+o.transitionDepthMm]
 const allFabricationClear=profiles.every(p=>p.fit)&&gaps.every(g=>positive(g.adjacentOuterFlangesAfterSettingMm))&&positive(edgeMountGap)
 const flatReturnClearOfNewSteel=[...transformedHeadStock,...transformedMastStock].every(v=>positive(v.marginToBottomReturnMm))
 return {planeY:y,planeQ:q,oldRoofDatumMm:oldRoofDatum,currentRoofDatumMm:s.roof.eaves,datumChangeMm:s.roof.eaves-oldRoofDatum,
  route:{oldPolylineQZ:historical,trialFlatPolylineQZ:candidatePolyline,actualRoofEndpointZMm:avclZ(q),roofUndersideAtPlaneZMm:underZ(q),roofMetalThicknessNormalMm:metalThickness,normalAboveAVCLMm:normalAbove,traverseSteelInterfaceBandZMm:[s.ceiling.topZ,avclZ(q)],flatCeilingFinishMm:s.ceiling.finishZ,flatCeilingTopMm:s.ceiling.topZ,
   ownerClearHeightMm:s.ceiling.finishZ-s.ownerFirstFfl,legacyCollectorBoxQZ:legacyHead,legacyRouteReceiverDropMm:s.ceiling.finishZ-legacyFinishZ,legacyCollectorBelowFlatFinishMm:s.ceiling.finishZ-legacyHead[1],flatReturnIntersectionLegacyMm:legacyOverlap,flatReturnWithLegacyStockPass:legacyOverlap.some(v=>v<=0),historicalLowerReturnZMm:oldReturnZ,historicalCollectorFinishQ:oldReturnQ,transformedHeadStock,transformedMastStock,flatReturnClearOfTransformedSteel:flatReturnClearOfNewSteel,legacyCollectorDispositionRequired:true,mechanicallySupportedFlatReceiverAccepted:false},
  fittedCollars:{profiles,gaps,wallPlanSweeps,requiresPreWallOrMeasuredHeadClearance:wallPlanSweeps.length>0,apertureOffsetMm:D,flangeOffsetMm:oD,transitionQ,plateThicknessMm:metalThickness,historicalPurlinCornersQZ:edge.geometry.purlinCorners,currentRecipePurlinCornersQZ:edge.geometry.purlinCorners.map(([a,z])=>[a,z+s.roof.eaves-oldRoofDatum]),purlinToPlateAfter10AndThicknessMm:edgeMountGap,finiteComparisonGeometry:allFabricationClear,
   sequence:['fit supported one-millimetre split plane frame to each surveyed steel profile with positive insertion before the adjacent head/wall receivers close','retain 10mm flange land at stepped contour and all reentrant corners; fit halves from either side before rigid adjacent sheet closure','reserve inward 40mm transition depth with no claimed boot material or connection; differential movement 3mm requires flexible/folded slip-compatible full-perimeter seal, not a rigid welded bridge fixed at both ends','connect supported roof tie at calculated AVCL level and mechanically supported flat ceiling receiver only after actual legacy collector disposition and qualified connection','test all four seams, corner continuity, water/drainage, fire and movement together; no access or seal acceptance from these trial dimensions'],
   thermalFireAirWaterMovementAccepted:false,fixingMaterialAndMethodAccepted:false,assemblyAccessAccepted:false},
  flatProfiledReturnCandidate:allFabricationClear&&flatReturnClearOfNewSteel,actualHADMATReentryAccepted:false,actualLegacyStockRemovalAuthorized:false,
  scope:'No new material qualification. A 1mm finite split plate and 10mm land are geometrical trial dimensions, not a connection or seal; the inward transition corridor itself has no specified flexible assembly. Old 37mm receiver drop is incompatible with owner flat ceiling.'}
}
function deriveLegacyHead(m){
 const r=m.occurrence?.collectorQZ
 assert(Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]<r[1]&&r[2]<r[3],'Missing exact source collectorQZ record')
 return [r[0],r[2],r[1],r[3]]
}
function coldTrial(s,mat,edge){
 const d=s.roof.eaves-edge.geometry.wallLineWeather,g=mat.cold,old=[g.zincEdgeZ,g.breatherDripZ],now=old.map(z=>z+d)
 const gutter={qMm:g.gutterQ,worldYMm:g.gutterWorldY,bottomZMm:g.gutterBottom,backCrestZMm:g.gutterBackCrest,frontSpillZMm:g.gutterFrontSpill}
 const lifted={...gutter,bottomZMm:gutter.bottomZMm+d,backCrestZMm:gutter.backCrestZMm+d,frontSpillZMm:gutter.frontSpillZMm+d}
 return {retainedDistinctExitQ:[g.zincEdgeQWorldY[0],g.breatherDripQWorldY[0]],historicalExitZMm:old,currentRecipeExitZMm:now,historicalGutter:gutter,candidateGutter:lifted,oldTipToBackMm:old.map(z=>z-gutter.backCrestZMm),unchangedGutterTipToBackMm:now.map(z=>z-gutter.backCrestZMm),candidateTipToBackMm:now.map(z=>z-lifted.backCrestZMm),candidateMaintenanceSweepQ:[g.gutterQ[0]-400,g.gutterQ[1]],candidateMaintenanceSweepZ:[lifted.bottomZMm-150,lifted.backCrestZMm],
  sameReceiverForBothExits:true,independentReceiverRedundancy:false,candidateSynchronousLevelChangeOnly:true,gutterSupportGeometryAndAccessAccepted:false,windCaptureAndCapacityAccepted:false,actualRWTReentryAccepted:false,scope:'Lift comparison reproduces only historical relative outlet geometry; cold support, access, drainage/cavity continuity, edge movement, wind capture and outlet geography are unqualified.'}
}
export function compileLoadedInterface(source=readLoadedInterfaceSource(),options={},previous,choiceInput){
 const {prior,mat,edge}=authenticate(source),s=source.positiveSource.collectorSource,choice=choiceInput??mastChoice(source.positiveSource.baselineChoice)
 const o={...defaultOptions,...options}
 assert(Object.values(o).every(x=>Number.isFinite(x)&&x>0),'Nonpositive interface geometry input')
 assert(o.settingMm>=choice.settingMm&&o.motionMm>=choice.movementScreenMm&&o.throughPlaneMotionMm>=choice.movementScreenMm,'Weakened independent setting/movement budget')
 const c=compareCollector(s,choice,source.positiveSource.collectorReplay.receipts)
 const closure=closureForm(s,c,choice,o),material=materialFitting(s,c,prior,mat,edge,o,JSON.parse(source.upstream.HADselected.bytes)),cold=coldTrial(s,mat,edge)
 const held={actualHADReentryAccepted:false,actualMATReentryAccepted:false,actualRWTReentryAccepted:false,physicalAcceptance:false,constructionReadiness:false,haunchBlob:source.haunchBlob,railRenewalBlob:source.renewalBlob,scope:'Held exact blob identities only; no live native reentry or transport recomputation in this interface lane.'}
 const receipts=[
  receipt('coformed-closure',[s.native.stock.closures,s.native.stock.units,s.native.geometry.steelZ,s.native.geometry.seats,s.portalSection,s.joined,s.mechanical,c.masts.find(m=>m.id==='portal-court/east').stiffener,choice.weldToeMm,choice.settingMm,o.formThicknessMm,o.formEndSeamMm,o.coformSignedErrorMm,o.formGaugeMm],closure),
  receipt('profiled-material-return',[source.positiveSource.matBlob,source.edgeBlob,mat.inputs.HADselected.blob,s.roof,s.ceiling,c.roof.members,c.masts,o.settingMm,o.motionMm,o.throughPlaneMotionMm,o.insertionMm,o.flangeMm,o.localFabricationMm,o.transitionDepthMm],material),
  receipt('cold-side-level-trial',[source.edgeBlob,s.roof,mat.cold],cold),
  receipt('unchanged-haunch-and-renewal-holds',[source.haunchBlob,source.renewalBlob],held),
  receipt('inherited-independent-evidence',s.inheritedUnrelated,s.inheritedUnrelated)]
 const previousEvidence=(previous?.receipts??[]).map(v=>({stage:v.stage,disposition:receipts.some(z=>z.stage===v.stage&&z.inputDigest===v.inputDigest&&z.resultDigest===v.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-loaded-interface/1',sources:{collectorIdentity:collectorSourceIdentity(s),nativeIdentity:s.native.identity,matBlob:source.positiveSource.matBlob,edgeBlob:source.edgeBlob,haunchBlob:source.haunchBlob,renewalBlob:source.renewalBlob,matUpstream:mat.inputs},options:o,choice,closure,material,cold,held,receipts,previousEvidence,actualPhysicalApproval:false,actualStructuralAdequacy:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=compileLoadedInterface(),b=JSON.stringify(r,null,2)+'\n',p=new URL('court-east-loaded-interface-replay.json',here)
 if(process.argv.includes('--write'))writeFileSync(p,b)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(p,'utf8'),b,'Stale loaded interface replay')
 else process.stdout.write(b)
}
