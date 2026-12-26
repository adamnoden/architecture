import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {deriveBoundOccupiedServiceHouse,readNativeOccupiedServiceBinding} from '../../had/studies/current-house-service-outputs.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const positive=n=>Number.isFinite(n)&&n>0
const near=(a,b,t=1e-7)=>Math.abs(a-b)<=t
const around=([x,y],d)=>[x-d/2,y-d/2,x+d/2,y+d/2]
const reserve=(a,b)=>Math.min(b[0]-a[0],b[1]-a[1],a[2]-b[2],a[3]-b[3])
const rect=b=>[b[0],b[1],b[3],b[4]]
const dsum=(a,b)=>a.map((v,i)=>v+b[i])
const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const xywh=([x,y,w,h])=>[x,y,x+w,y+h]
function finiteObject(o){if(typeof o==='number'&&!Number.isFinite(o))throw Error('nonfinite authored coordinate');if(o&&typeof o==='object')Object.values(o).forEach(finiteObject)}
/** Bind immutable prior proof to tracked native files and current grid. Joined-base
 * native run independently recompiles the occupied /10 case. */
export function readMechanicalSource(){
 const prior=read('court-east-restraint-replay.json'),input=read('court-east-restraint-inputs.json'),grid=read('current-house-grid.json'),ground=read('current-house-occupied-interfaces.json')
 const joinedInput=read('court-east-joined-base-inputs.json'),joinedProof=read('court-east-joined-base-replay.json')
 if(digest(prior.candidate)!==prior.revision||digest(prior.source)!==prior.candidate.sourceIdentity||digest(joinedInput)!==joinedProof.revision||digest(joinedProof.candidate)!==joinedProof.revision||digest(joinedProof.source)!==joinedInput.sourceIdentity||digest(prior)!==joinedInput.previousComparisonIdentity||joinedProof.source.basis.caseDigest!==prior.source.basis.caseDigest)throw Error('Stale/mismatched native and joined comparison receipts')
 if(digest(prior.candidate)!==digest(input)||digest(prior.source.lower.heads)!==digest(grid.heads)||digest(prior.source.lower.crossBeam)!==digest(grid.crossBeams['court-NE'])||digest(prior.source.lower.loggiaGirder)!==digest(grid.girders['loggia-E'])||digest(prior.source.lower.courtGirder)!==digest(grid.girders['court-E']))throw Error('Prior comparison no longer bound to current candidate/grid')
 for(const [p,h] of Object.entries(prior.source.basis.files)){const b=readFileSync(new URL('../../../'+p,import.meta.url));if(blob(b)!==h)throw Error('Stale /10 source file: '+p)}
 const warm=Object.values(ground).find(x=>x&&typeof x==='object'&&typeof x.warmFloor==='string')?.warmFloor
 if(!warm?.includes('Stone15/screed65/glass100 over RC200 top−180/bottom−380'))throw Error('Missing exact occupied warm floor source')
 const field=ground.groundFloor.preferredField
 if(!ground.groundFloor.basis.includes('Four independent H12 layers')||field.bar!==12||field.pitch!==100)throw Error('Ground slab stock changed: rebind duct')
 const had=deriveBoundOccupiedServiceHouse(readNativeOccupiedServiceBinding()).model
 const dryX=prior.candidate.opening.rectXYXYMm[0]-prior.checks.opening.clearanceToFinishMm
 const roomStock=[...had.groundWalls.map(w=>{
   const {a,b,finishedFaces:f}=w
   if(a[0]===b[0])return {id:w.id,rect:[f[0],Math.min(a[1],b[1]),w.id==='loggia-east-weather'?dryX:f[1],Math.max(a[1],b[1])]}
   if(a[1]===b[1])return {id:w.id,rect:[Math.min(a[0],b[0]),f[0],Math.max(a[0],b[0]),f[1]]}
   throw Error('Unsupported oblique room stock '+w.id)
 }),...Object.entries(had.groundFurniture).map(([id,r])=>({id,rect:xywh(r)})),...had.fixedObstacles.GROUND.map(([id,r])=>({id,rect:xywh(r)}))]
 const cageFile=read('current-house-ground-ties.json'),cageCode=readFileSync(new URL('current-house-ground-ties.py',import.meta.url),'utf8'),shaftCode=readFileSync(new URL('open-loggia-support.py',import.meta.url),'utf8')
 const oldP37=cageFile.court.find(q=>q.head==='P37'),oldGrid=grid.heads.find(q=>q.id==='P37')
 if(!oldP37||digest(oldP37.axis)!==digest(oldGrid.xy)||!cageCode.includes('P=[(141*math.cos(math.radians(22.5+45*i)),141*math.sin(math.radians(22.5+45*i))) for i in range(8)]')||!oldP37.lowerBarContinuity.includes('Two H22 continue from the original 400 mm pile section')||oldP37.originalBarXYLocal.some(q=>!near(Math.hypot(...q),141)))throw Error('Historic starter ring challenge changed')
 const cageChallenge={basis:'translated historical straight starter ring only; not current bent/cap cage, action or capacity',oldCentre:oldP37.axis,radius:Math.hypot(...oldP37.originalBarXYLocal[0]),diameter:22,count:8,startAngleDeg:22.5,oldOffsetIndices:oldP37.originalPileBarIndicesZeroBased,sourceJson:digest(cageFile),sourceCode:blob(Buffer.from(cageCode)),shaftSource:blob(Buffer.from(shaftCode))}
 return {prior,roomStock,cageChallenge,ground:{warmFloor:warm,slab:[-380,-180],finish:[-180,0],barDiameter:field.bar,pitch:field.pitch,layers:4,source:digest(ground)},joinedInput,joinedSourceIdentity:joinedInput.sourceIdentity}
}
export function compileMechanical(source,c,previous){
 finiteObject(c)
 if(c.schema!=='str-court-east-mechanical/1')throw Error('Unknown mechanical comparison schema')
 const {cheeks:h,upper:u,lower:l,union:n,installation:i}=c
 if(![h.thickness,h.holeDiameter,h.fastenerDiameter,h.headProjection,h.headDiameter,h.toolDiameter,u.neckSquare,u.holeSquare,u.flangeSquare,u.flangeDepth,u.bodySquare,u.bodyDepth,u.rodDiameter,u.threadEngagement,u.threadBoreDepth,l.rejectedPlateSquare,l.plateDepth,l.plateHoleDiameter,l.nutCircumscribedDiameter,l.comparisonChordDiameter,l.comparisonChordVoidCover,l.comparisonChordOffsetY,l.nutDepth,l.rejectedDuctSquare,l.rejectedDuctLowerSquare,n.shaftSquare,n.sleeveSquare,n.sleeveLength,n.lowerThreadLength,n.upperThreadLength,n.jamNutDepth,n.jamNutSquare,n.toolSquare,i.eastOpenWidth,i.relativeSetting,i.tipPivotBelowMouthMm].every(positive)||!(i.tiltDeg>0&&i.tiltDeg<30))throw Error('Invalid geometry size/setting')
 const {prior,ground}=source,{source:s,candidate:p,checks:k}=prior,axis=p.tie.axisXYMm,t=i.relativeSetting
 const arm=p.cleat.boxXYZXYZMm,diaph=p.cleat.diaphragmBoxXYZXYZMm,host=s.floor.host.rect,opening=p.opening.rectXYXYMm,portal=s.portal,sec=portal.section,y=portal.end.reactionXYMm[1],web=[y-sec.webThicknessMm/2,y+sec.webThicknessMm/2]
 const root=sec.rootRadiusMm
 if(!positive(root))throw Error('Missing finite UC root radius')
 const flatWeb=[portal.steelBottomZMm+sec.flangeThicknessMm+root,portal.steelTopZMm-sec.flangeThicknessMm-root]
 const cheekBoxes=[[h.x[0],web[0]-h.thickness,h.z[0],h.x[1],web[0],h.z[1]],[h.x[0],web[1],h.z[0],h.x[1],web[1]+h.thickness,h.z[1]]]
 const boltCentres=h.boltX.flatMap(x=>h.boltZ.map(z=>[x,y,z]))
 const holeEdge=Math.min(...boltCentres.map(([x,,z])=>Math.min(x-h.x[0],h.x[1]-x,z-h.z[0],h.z[1]-z)-h.holeDiameter/2))
 const toolWebReserve=Math.min(...boltCentres.map(([, ,z])=>Math.min(z-flatWeb[0],flatWeb[1]-z)-h.toolDiameter/2))
 const rootClearance=Math.min(h.z[0]-flatWeb[0],flatWeb[1]-h.z[1])
 const minBoltSpacing=Math.min(...boltCentres.flatMap((a,i)=>boltCentres.slice(i+1).map(b=>Math.hypot(a[0]-b[0],a[2]-b[2]))))
 const toolDiaphClearance=diaph[0]-Math.max(...h.boltX)-h.toolDiameter/2
 const boltEnvelopeY=[web[0]-h.thickness-h.headProjection,web[1]+h.thickness+h.headProjection]
 const cheekToDiaph=near(h.x[1],diaph[0])&&h.z[0]>=diaph[2]&&h.z[1]<=diaph[5]&&boltEnvelopeY[0]>=diaph[1]&&boltEnvelopeY[1]<=diaph[4]
 const upperWeb={cheekBoxes,flatWeb,boltCentres,boltEnvelopeY,holeEdge,toolWebReserve,rootClearance,minBoltSpacingMm:minBoltSpacing,toolDiaphClearanceMm:toolDiaphClearance,toolToAdjacentHeadMm:minBoltSpacing-(h.toolDiameter+h.headDiameter)/2,shopHoleCount:boltCentres.length,fastenerRadialFit:(h.holeDiameter-h.fastenerDiameter)/2,cheekToDiaph,cheekSeamFaceAreaMm2:2*h.thickness*(h.z[1]-h.z[0]),armDiaphSeamFaceAreaMm2:(diaph[3]-diaph[0])*(diaph[4]-diaph[1]),topFlangeEndContactMm2:sec.flangeThicknessMm*(arm[4]-arm[1]),padVerticalGapMm:h.z[0]-portal.end.padTopZMm,plateHostGapMm:host[0]-diaph[3],geometry:holeEdge>0&&minBoltSpacing>=h.holeDiameter&&minBoltSpacing>(h.toolDiameter+h.headDiameter)/2&&toolDiaphClearance>=0&&toolWebReserve>=0&&rootClearance>=0&&cheekToDiaph&&h.holeDiameter>h.fastenerDiameter&&boltCentres.length===4&&h.x[0]>=portal.end.steelContactXYXYMm[0]&&h.x[1]<=portal.end.steelContactXYXYMm[2],weldOrFastenerResistanceAccepted:false}
 const neck=around(axis,u.neckSquare),cut=around(axis,u.holeSquare),flange=around(axis,u.flangeSquare),body=around(axis,u.bodySquare),mouthZ=arm[2]-u.bodyDepth,upperRodTopZ=mouthZ+u.threadEngagement
 const joined=source.joinedInput
 const bridge=joined.main?.box
 if(joined.id!=='portal-court/east/joined-upper-base'||!Array.isArray(bridge)||bridge.length!==6||!bridge.every(Number.isFinite))throw Error('Missing stable joined arm')
 const coversAxis=axis[0]>=bridge[0]&&axis[0]<=bridge[3]&&axis[1]>=bridge[1]&&axis[1]<=bridge[4]
 const afterSettingGap=bridge[2]-(arm[5]+u.flangeDepth)-s.floor.camberAndSettingMm
 const upperCapture={neck,cut,flange,body,mouthZ,upperRodTopZ,flangeZ:[arm[5],arm[5]+u.flangeDepth],bodyZ:[mouthZ,arm[2]],afterSettingGap,shopNeckClearanceMm:(u.holeSquare-u.neckSquare)/2,shopBodyInsertionClearanceMm:(u.holeSquare-u.bodySquare)/2,coversAxis,flangeLedgeMm:(u.flangeSquare-u.holeSquare)/2,flangeBearingPlanMm2:u.flangeSquare**2-u.holeSquare**2,armEdgeAfterHoleMm:reserve(rect(arm),cut),flangeContainmentMm:reserve(rect(arm),flange),bodyOpeningAfterSettingMm:reserve(opening,body)-t,bodyOpeningAfterOpposingSettingMm:reserve(opening,body)-2*t,threadEngagementMm:u.threadEngagement,threadBottomReserveMm:u.threadBoreDepth-u.threadEngagement,upperRodEndClearOfCleatMm:arm[2]-upperRodTopZ,geometry:coversAxis&&u.bodyDepth<=p.tie.connectorDepthMm&&u.bodySquare<=p.tie.connectorWidthMm&&u.holeSquare>u.neckSquare&&u.holeSquare>u.bodySquare&&u.flangeSquare>u.holeSquare&&reserve(rect(arm),flange)>=0&&u.bodySquare>u.rodDiameter&&u.bodyDepth>=u.threadBoreDepth&&u.threadBoreDepth>u.threadEngagement&&afterSettingGap>=0&&reserve(opening,body)>=2*t,threadOrPlateResistanceAccepted:false}
 const cap=k.receiver.proposedHeadRect,reserveRect=k.receiver.anchorReserveRect,p37=s.lower.heads.find(a=>a.id==='P37'),plate=l.plateRectXYXYMm,nut=around(axis,l.nutCircumscribedDiameter),plateZ=[l.plateTopZ-l.plateDepth,l.plateTopZ],nutZ=[plateZ[0]-l.nutDepth,plateZ[0]],duct=l.ductRectXYXYMm,lowerDuct=l.ductLowerRectXYXYMm
 const isRect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[2]>r[0]&&r[3]>r[1]
 if(![plate,duct,lowerDuct].every(isRect))throw Error('Invalid finite plate or ground duct')
 const rectArea=r=>(r[2]-r[0])*(r[3]-r[1]),expand=(r,d)=>[r[0]-d,r[1]-d,r[2]+d,r[3]+d]
 const plateAreaMm2=rectArea(plate),holeArea=Math.PI*(l.plateHoleDiameter/2)**2
 const concreteAbovePlateMm=l.ductBottomZ-l.plateTopZ,plateBearingAreaMm2=plateAreaMm2-holeArea
 const {radius,diameter,count,startAngleDeg}=source.cageChallenge
 const barRing=Array.from({length:count},(_,j)=>{const a=(startAngleDeg+j*360/count)*Math.PI/180;return {index:j,at:[p.receiver.headCentreXYMm[0]+radius*Math.cos(a),p.receiver.headCentreXYMm[1]+radius*Math.sin(a)]}})
 const distance=(r,[x,y])=>{const dx=Math.max(r[0]-x,0,x-r[2]),dy=Math.max(r[1]-y,0,y-r[3]);return dx||dy?Math.hypot(dx,dy):-Math.min(x-r[0],r[2]-x,y-r[1],r[3]-y)}
 const compareBar=(r,b)=>({index:b.index,at:b.at,nominalClearanceMm:distance(r,b.at)-diameter/2,relative10ClearanceMm:distance(expand(r,t),b.at)-diameter/2,opposing20ClearanceMm:distance(expand(r,2*t),b.at)-diameter/2})
 const compare=r=>barRing.map(b=>compareBar(r,b)),minimum=a=>Math.min(...a.map(b=>b.opposing20ClearanceMm))
 const rejectedPlate=around(axis,l.rejectedPlateSquare),rejectedPlateBarClearances=compare(rejectedPlate),selectedPlateBarClearances=compare(plate)
 const minSelectedBarOpposingMm=minimum(selectedPlateBarClearances),minRejectedBarOpposingMm=minimum(rejectedPlateBarClearances)
 const ductBarClearances=compare(duct),lowerDuctBarClearances=compare(lowerDuct),rejectedDuctBarClearances=compare(around(axis,l.rejectedDuctSquare)),rejectedLowerDuctBarClearances=compare(around(axis,l.rejectedDuctLowerSquare))
 const rodRect=around(axis,u.rodDiameter),ductRodReserve=Math.min(reserve(duct,rodRect),reserve(lowerDuct,rodRect))
 const netCentroid=[(plateAreaMm2*(plate[0]+plate[2])/2-holeArea*axis[0])/plateBearingAreaMm2,(plateAreaMm2*(plate[1]+plate[3])/2-holeArea*axis[1])/plateBearingAreaMm2]
 const ex=axis[0]-netCentroid[0],ey=axis[1]-netCentroid[1]
 const cageStock={source:source.cageChallenge,barRing,rejectedPlate,rejectedPlateBarClearances,minRejectedBarOpposingMm,selectedPlateBarClearances,minSelectedBarOpposingMm,ductBarClearances,lowerDuctBarClearances,rejectedDuctBarClearances,rejectedLowerDuctBarClearances,rejectedLowerDuctMinOpposingMm:minimum(rejectedLowerDuctBarClearances),ductMinOpposingMm:minimum(ductBarClearances),lowerDuctMinOpposingMm:minimum(lowerDuctBarClearances),
  requiredEastDuctEdgeForRodOpposingMm:axis[0]+u.rodDiameter/2+2*t,maximumEastEdgeForWestUpperBarMm:barRing[3].at[0]-diameter/2-2*t,
  independentSettingDeficitMm:axis[0]+u.rodDiameter/2+2*t-(barRing[3].at[0]-diameter/2-2*t),actualCageAdopted:false}
 const capEdge=reserve(cap,plate),nutEdge=reserve(plate,nut),reserveFit=reserve(reserveRect,plate)-t,nativeDryFaceX=opening[0]-k.opening.clearanceToFinishMm
 const crossBeam=k.receiver.shiftedCrossBeam,beamPlan=[crossBeam.a[0],crossBeam.a[1]-crossBeam.width/2,crossBeam.b[0],crossBeam.b[1]+crossBeam.width/2]
 const roomDuctClashes=source.roomStock.filter(o=>overlap(o.rect,expand(duct,t))>0).map(o=>o.id)
 const capDuctRemovedM3=(rectArea(duct)*(l.slabTopZ-l.slabBottomZ)+rectArea(lowerDuct)*(l.slabBottomZ-l.ductBottomZ))/1e9
 const groundCut={roomDuctClashes,crossBeamDuctOverlapMm2:overlap(beamPlan,duct),crossBeamResidualDepthBelowDuctMm:l.ductBottomZ-crossBeam.z[0],capResidualDepthBelowDuctMm:l.ductBottomZ-p37.capZ[0],capDuctRemovedM3,capUnionAfterDuctOnlyM3:k.receiver.capUnionVolumeM3-capDuctRemovedM3,slabCapOverlapCountedOnce:true,plan:duct,z:[l.slabBottomZ,0],lowerPlan:lowerDuct,lowerZ:[l.ductBottomZ,l.slabBottomZ],openingToDryFinishAfterSettingMm:duct[0]-nativeDryFaceX-t,slabZ:ground.slab,finishZ:ground.finish,barDiameterMm:ground.barDiameter,barPitchMm:ground.pitch,barLayers:ground.layers,minimumIntersectedBarLayers:((duct[2]-duct[0]+ground.barDiameter>ground.pitch?1:0)+(duct[3]-duct[1]+ground.barDiameter>ground.pitch?1:0))*ground.layers/2,slabRemovedM3:rectArea(duct)*(l.slabTopZ-l.slabBottomZ)/1e9,finishRemovedM3:rectArea(duct)*(0-l.slabTopZ)/1e9,rodDuctClearanceAfterRelativeSettingMm:ductRodReserve-t,rodDuctClearanceAfterOpposingSettingMm:ductRodReserve-2*t,coJigRequired:true,independentSettingGeometry:ductRodReserve>=2*t&&source.roomStock.every(o=>overlap(o.rect,expand(duct,2*t))===0),translatedStarterComparisonClear:minimum(ductBarClearances)>=0&&minimum(lowerDuctBarClearances)>=0,formedTrimmerRequired:true,geometry:roomDuctClashes.length===0&&l.ductBottomZ>crossBeam.z[0]&&near(l.slabBottomZ,ground.slab[0])&&near(l.slabTopZ,ground.slab[1])&&l.ductBottomZ<l.slabBottomZ&&reserve(duct,lowerDuct)>=0&&reserve(cap,lowerDuct)>=t&&ductRodReserve>=t&&minimum(ductBarClearances)>=0&&minimum(lowerDuctBarClearances)>=0&&duct[0]-nativeDryFaceX>=t&&reserve(cap,duct)>=t,groundCutAndDrySealQualified:false}
 const lowerCapture={stubZ:[l.stubBottomZ,l.stubTopZ],stubProjectionBelowNutMm:nutZ[0]-l.stubBottomZ,plate,plateZ,nut,nutZ,cap,capZ:p37.capZ,anchorReserve:reserveRect,capEdgeMm:capEdge,capEdgeAfterSettingMm:capEdge-t,nutToPlateEdgeMm:nutEdge,shopHoleRadialPlayMm:(l.plateHoleDiameter-u.rodDiameter)/2,nutEdgeAfterIdealRadialPlayMm:nutEdge-(l.plateHoleDiameter-u.rodDiameter)/2,netCentroid,eccentricityXYMm:[ex,ey],unitUpwardMomentXYKnm:[ey/1000,-ex/1000],nutCircumscribedAnnulusUpperBoundMm2:Math.PI*((l.nutCircumscribedDiameter/2)**2-(l.plateHoleDiameter/2)**2),translatedRingMinOpposingMm:minSelectedBarOpposingMm,anchorReserveAfterSettingMm:reserveFit,upperDuctProjectedRimAfterSettingMm:reserve(plate,duct)-t,lowerDuctProjectedRimAfterSettingMm:reserve(plate,lowerDuct)-t,concreteAbovePlateToDuctMm:concreteAbovePlateMm,plateBearingAreaMm2,unitNominalMeanBearingDemandMPa:1000/plateBearingAreaMm2,belowNutToCapBottomMm:nutZ[0]-p37.capZ[0],plateWithinCap:capEdge>=t&&plateZ[1]<p37.capZ[1]&&nutZ[0]>p37.capZ[0],geometry:minSelectedBarOpposingMm>=0&&capEdge>=t&&reserveFit>=0&&concreteAbovePlateMm>0&&l.plateHoleDiameter>u.rodDiameter&&l.nutCircumscribedDiameter>l.plateHoleDiameter&&nutEdge>=(l.plateHoleDiameter-u.rodDiameter)/2&&l.nutCircumscribedDiameter>u.rodDiameter&&l.stubBottomZ>=p37.capZ[0]&&l.stubBottomZ<nutZ[0]&&plateZ[1]<p37.capZ[1]&&plateBearingAreaMm2>0&&p.receiver.commonCapUnion,localPositiveContactTopology:minSelectedBarOpposingMm>=0&&capEdge>=t&&reserveFit>=0&&concreteAbovePlateMm>0&&l.plateHoleDiameter>u.rodDiameter&&l.nutCircumscribedDiameter>l.plateHoleDiameter&&nutEdge>=(l.plateHoleDiameter-u.rodDiameter)/2&&l.stubBottomZ>=p37.capZ[0]&&l.stubBottomZ<nutZ[0]&&plateZ[1]<p37.capZ[1]&&plateBearingAreaMm2>0&&p.receiver.commonCapUnion,cageAndConcreteResistanceAccepted:false,siteResistanceAccepted:false}
 const pw=plate[2]-plate[0],ph=plate[3]-plate[1],pc=[(plate[0]+plate[2])/2,(plate[1]+plate[3])/2]
 const Icircle=Math.PI*(l.plateHoleDiameter/2)**4/4
 const ixx=plateAreaMm2*ph**2/12+plateAreaMm2*(pc[1]-netCentroid[1])**2-Icircle-holeArea*ey**2
 const iyy=plateAreaMm2*pw**2/12+plateAreaMm2*(pc[0]-netCentroid[0])**2-Icircle-holeArea*ex**2
 const ixy=plateAreaMm2*(pc[0]-netCentroid[0])*(pc[1]-netCentroid[1])-holeArea*ex*ey
 const det=ixx*iyy-ixy**2,ax=1000*(ex*ixx-ey*ixy)/det,ay=1000*(ey*iyy-ex*ixy)/det
 const cornerPressure=[plate[0],plate[2]].flatMap(x=>[plate[1],plate[3]].map(y=>1000/plateBearingAreaMm2+ax*(x-netCentroid[0])+ay*(y-netCentroid[1])))
 const anchorPressure={scope:'unit kN, hypothetical linear full-face pressure over net plate; not stiffness or capacity',netCentroid,ixx,iyy,ixy,cornerPressureMPa:cornerPressure,minMPa:Math.min(...cornerPressure),maxMPa:Math.max(...cornerPressure),fullFaceCompression:det>0&&cornerPressure.every(v=>v>=0),actualResistanceAccepted:false}
 const chordRadius=l.comparisonChordDiameter/2,chordZ=l.ductBottomZ-l.comparisonChordVoidCover-chordRadius,chordY=[axis[1]-l.comparisonChordOffsetY,axis[1]+l.comparisonChordOffsetY]
 const chordStarterClearanceMm=chordY.map(y=>Math.min(...barRing.map(b=>distance([plate[0]-2*t,y-2*t,plate[2]+2*t,y+2*t],b.at)-diameter/2-chordRadius)))
 const chordSpace={translatedStarterOpposingClearanceMm:chordStarterClearanceMm,translatedStarterClash:chordStarterClearanceMm.some(v=>v<0),scope:'historical H12/40 geometric challenge, no adopted cage',chordAxes:chordY.map(y=>[[plate[0],y,chordZ],[plate[2],y,chordZ]]),plateGapMm:chordZ-chordRadius-l.plateTopZ,plateGapAfterOpposingMm:chordZ-chordRadius-l.plateTopZ-2*t,tieClearAfterOpposingMm:l.comparisonChordOffsetY-u.rodDiameter/2-chordRadius-2*t,singleSharedStackReserveMm:concreteAbovePlateMm-l.comparisonChordVoidCover-l.comparisonChordDiameter-2*t,independentTwoSettingStackReserveMm:concreteAbovePlateMm-l.comparisonChordVoidCover-l.comparisonChordDiameter-4*t,actualCoverAndDevelopmentAccepted:false}
 const top=upperRodTopZ,bottom=n.rodBottomZ,length=top-bottom,preBottom=mouthZ-length,finalZ=[l.stubTopZ-u.threadEngagement,n.rodBottomZ+u.threadEngagement],parkZ=[l.stubTopZ-n.sleeveLength,l.stubTopZ]
 const sleeveFits=near(finalZ[1]-finalZ[0],n.sleeveLength),lowerNutZ=[finalZ[0]-n.jamNutDepth,finalZ[0]],upperNutZ=[finalZ[1],finalZ[1]+n.jamNutDepth]
 const tilt=i.tiltDeg*Math.PI/180,tiltedBottomOffset=length*Math.sin(tilt),tiltedBottomAtMouth=mouthZ-length*Math.cos(tilt),diameterEnvelope=u.rodDiameter+2*t
 const openingDepth=mouthZ-s.floor.plankZMm[0],throughTiltClearance=(opening[2]-opening[0])/2-(u.rodDiameter/2/Math.cos(tilt)+t)-openingDepth*Math.tan(tilt)
 const threadRun=finalZ[0]-parkZ[0]
 // Upper jam nut is carried with the rod, and may clock during engagement.
 // Include its circumradius, rather than testing the bare rod only.
 const carriedRadius=Math.max(u.rodDiameter/2,n.jamNutSquare/Math.sqrt(2))+t
 const sweptRadius=carriedRadius+n.jamNutDepth*Math.sin(tilt)
 const sweepPlan=[axis[0]-sweptRadius,axis[1]-sweptRadius,axis[0]+tiltedBottomOffset+sweptRadius,axis[1]+sweptRadius]
 const pivotZ=mouthZ-i.tipPivotBelowMouthMm
 const tipDiskClearanceMm=i.tipPivotBelowMouthMm-u.rodDiameter/2*Math.sin(tilt)
 const pivotPlumbBottomZ=pivotZ-length
 const sweepClashes=source.roomStock.filter(o=>overlap(o.rect,sweepPlan)>0).map(o=>o.id)
 const shaftPlan=around(axis,n.shaftSquare),shaftClashes=source.roomStock.filter(o=>overlap(o.rect,expand(shaftPlan,t))>0).map(o=>o.id),shaftOpposingClashes=source.roomStock.filter(o=>overlap(o.rect,expand(shaftPlan,2*t))>0).map(o=>o.id)
 const spineFace=source.roomStock.find(o=>o.id==='service-spine').rect[0]
 const groundAccess={shaftPlan,shaftClashes,shaftOpposingClashes,shaftClearToDryFaceAfterSettingMm:shaftPlan[0]-nativeDryFaceX-t,sweepPlan,sweepClashes,nominalClearGalleryAfterShaftMm:spineFace-(axis[0]+n.shaftSquare/2),rodZ:[bottom,top],rodLengthMm:length,stubTopZ:l.stubTopZ,preEngagementBottomZ:preBottom,preEngagementStubGapMm:preBottom-l.stubTopZ,preEngagementAfterSettingMm:preBottom-l.stubTopZ-t,tiltedBottomAtMouth,tiltedBottomOffsetMm:tiltedBottomOffset,tiltedThroughOpeningReserveMm:throughTiltClearance,carriedJamNutSquareMm:n.jamNutSquare,pivotZ,tipDiskClearanceMm,pivotPlumbBottomZ,pivotStubGapAfterSettingMm:pivotPlumbBottomZ-l.stubTopZ-t,firstFixEastSweepMm:tiltedBottomOffset+sweptRadius,openingDepthMm:openingDepth,sleeveParkZ:parkZ,sleeveFinalZ:finalZ,sleeveTravelMm:threadRun,lowerNutZ,upperNutZ,engagementEachMm:u.threadEngagement,toolSquare:n.toolSquare,openPanelZ:n.openPanelZ,toolReserveMm:(n.shaftSquare-n.toolSquare)/2-t,lowerThreadRunReserveMm:n.lowerThreadLength-n.sleeveLength-n.jamNutDepth,geometry:shaftClashes.length===0&&sweepClashes.length===0&&n.openPanelZ[0]>=0&&n.openPanelZ[1]<=s.floor.groundCeilingMm&&l.stubTopZ<n.rodBottomZ&&n.rodBottomZ<s.floor.groundCeilingMm&&length>0&&tipDiskClearanceMm>=0&&pivotPlumbBottomZ-l.stubTopZ>=t&&preBottom-l.stubTopZ>=t&&throughTiltClearance>=0&&tiltedBottomOffset+sweptRadius<=i.eastOpenWidth&&sleeveFits&&n.lowerThreadLength>=n.sleeveLength+n.jamNutDepth&&n.upperThreadLength>=u.threadEngagement+n.jamNutDepth&&parkZ[0]-n.jamNutDepth>=n.openPanelZ[0]&&upperNutZ[1]<=n.openPanelZ[1]&&n.shaftSquare>=n.toolSquare+2*t,threadPhaseAdjustmentAndHandlingHeld:true,finishedRenewalProved:false}
 // Self-equilibrated comparison only: bolt shear pair balances 1kN downward at tie.
 const cx=h.boltX.reduce((a,b)=>a+b,0)/h.boltX.length,cz=h.boltZ.reduce((a,b)=>a+b,0)/h.boltZ.length
 const my=(axis[0]-cx)/1000,spread=(h.boltZ[1]-h.boltZ[0])/1000
 if(!(spread>0&&h.boltX.length===2&&h.boltZ.length===2))throw Error('Expected finite four-fastener comparison')
 const boltForces=boltCentres.map(at=>{const fx=(at[2]>cz?-1:1)*my/(2*spread);return {at,force:[fx,0,.25],shearResultantKn:Math.hypot(fx,.25),myKnm:(at[2]-cz)*fx/1000-(at[0]-cx)*.25/1000}})
 const sumF=boltForces.map(x=>x.force).reduce(dsum,[0,0,-1]),sumM=my+boltForces.reduce((a,b)=>a+b.myKnm,0)
 const momentResidualXYZKnm=[(y-axis[1])/1000,sumM,0]
 const unitWrench={momentResidualXYZKnm,finiteComparisonBalanced:sumF.every(v=>near(v,0))&&momentResidualXYZKnm.every(v=>near(v,0)),scope:'1kN vertical downward at tie; not an action or bolt design',boltGroupCentre:[cx,y,cz],tieAxisXY:axis,appliedMomentKnm:my,boltForces,netForceResidualKn:sumF,momentYResidualKnm:sumM,reverseSignsForUplift:true,actualSixComponentEnvelopeAccepted:false}
 const mov=i.operatingMovementProbeMm,freeLength=length-2*u.threadEngagement
 const movement={scope:'bare upper bar between socket mouth and lower sleeve, not whole tie',probeMm:mov,freeLengthMm:freeLength,straightChordTiltDeg:Math.atan2(mov,freeLength)*180/Math.PI,chordLengthIncreaseMm:Math.hypot(freeLength,mov)-freeLength,rigidThreadedEnds:true,geometricRodOpeningReserveMm:(opening[2]-opening[0]-p.tie.grossDiameterMm)/2-t-mov,articulationOrSlipClaimed:false,operativeMovementAccepted:false,required:'signed imposed displacements/rotations, rod tension-bending, slack/preload, sleeve/web/cleat/pad contact and actual thread locking'}
 const checks={upperWeb,upperCapture,lowerCapture,cageStock,anchorPressure,chordSpace,groundCut,groundAccess,unitWrench,movement}
 const scope={upperWeb:[portal,h,arm,diaph],upperCapture:[u,arm,opening,bridge,s.floor.camberAndSettingMm,t],lowerCapture:[u.rodDiameter,l,cap,p37.capZ,reserveRect,p.receiver,axis,t,source.cageChallenge],cageStock:[source.cageChallenge,plate,duct,lowerDuct,p.receiver,axis,l.rejectedPlateSquare,l.rejectedDuctSquare,l.rejectedDuctLowerSquare,u.rodDiameter,t],anchorPressure:[plate,l.plateHoleDiameter,axis],chordSpace:[plate,l.plateTopZ,l.ductBottomZ,l.comparisonChordDiameter,l.comparisonChordVoidCover,l.comparisonChordOffsetY,axis,u.rodDiameter,t,source.cageChallenge,p.receiver],groundCut:[ground,[duct,lowerDuct,l.ductBottomZ,l.slabBottomZ,l.slabTopZ],source.cageChallenge,p.receiver,u.rodDiameter,axis,nativeDryFaceX,t,cap,crossBeam,source.roomStock,k.receiver.capUnionVolumeM3,p37.capZ],groundAccess:[n,u,l.stubTopZ,i,arm,opening,s.floor.plankZMm,s.floor.groundCeilingMm,source.roomStock,axis,nativeDryFaceX],unitWrench:[h,axis,y],movement:[i,upperCapture.mouthZ,n,u,opening,p.tie.grossDiameterMm],unchanged:[prior.receipts.find(x=>x.stage==='unrelated-source-unit')]}
 const receipts=Object.entries(scope).map(([stage,settings])=>({stage,settingsDigest:digest(settings),resultDigest:digest(stage==='unchanged'?settings:checks[stage]),evidence:'comparison-only'}))
 const previousEvidence=(previous?.receipts??[]).map(r=>({stage:r.stage,priorResultDigest:r.resultDigest,disposition:receipts.some(x=>x.stage===r.stage&&x.settingsDigest===r.settingsDigest&&x.resultDigest===r.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-mechanical-replay/1',source:{priorRevision:prior.revision,basis:s.basis,ground,cageChallenge:source.cageChallenge,roomStockIdentity:digest(source.roomStock),joinedSourceIdentity:source.joinedSourceIdentity,joinedInputIdentity:digest(joined)},candidate:c,revision:digest(c),checks,receipts,previousEvidence,holds:['shop welds and drilled-web section/bolt capacity','special P1 cut/reduced bearing','rigid tie movement and signed action envelope','thread machining, assembly support and actual locking','ground slab trimmer, co-jigged rod/duct and current cap cage transfer','eccentric plate and independent setting failure; no full-faced pressure credit','dry/fire/thermal/air seal and maintainability','head-to-ground signed resistance'],structuralAdequacyAccepted:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=compileMechanical(readMechanicalSource(),read('court-east-mechanical-inputs.json')),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-mechanical-replay.json',import.meta.url)
 if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Stale finite mechanical replay')}
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
}
