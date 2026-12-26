/** G124 independent relocated courtyard receiver; comparative geometry only. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {validateCollectorNative} from './court-east-collector.mjs'
const here=new URL('.',import.meta.url)
const paths={
 native:'court-east-positive-native-source.json',grid:'current-house-grid.json',
 foundation:'current-house-joined-foundation.json',loaded:'court-east-collector-loaded-replay.json',
 loadedInterface:'court-east-loaded-interface-replay.json',pin:'court-east-pin-loaded-replay.json',
 roof:'court-east-roof-normal-actions-source.json',had:'../../had/studies/open-north-loggia.json',
 mat:'../../mat/studies/loggia-envelope-section.json',eave:'../../mat/studies/ordinary-eave-joined.json',
 rwt:'../../rwt/studies/high-eave-service.json'}
const canon=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canon):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])]))
const digest=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex')
const sha=x=>createHash('sha256').update(x).digest('hex')
const within=(o,i)=>Math.min(i[0]-o[0],i[1]-o[1],o[2]-i[2],o[3]-i[3])
const sep=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
const intersect=(a,b)=>[Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])),Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))]
const rect=(x,y,w,d)=>[x-w/2,y-d/2,x+w/2,y+d/2]
const origin=(a)=>[a[0],a[1],a[0]+a[2],a[1]+a[3]]
const section=(w,d,t)=>({outerX:w,outerDepth:d,wall:t,areaMm2:w*d-(w-2*t)*(d-2*t),IxMm4:(w*d**3-(w-2*t)*(d-2*t)**3)/12,IyMm4:(d*w**3-(d-2*t)*(w-2*t)**3)/12})
export function readCourtReceiverSource(){
 const raw=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,readFileSync(new URL(p,here))]))
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)]))
 validateCollectorNative(data.native)
 assert.equal(data.native.basis.caseDigest,data.roof.basis.caseDigest,'Unbound native/roof case')
 for(const item of [data.grid,data.foundation]) for(const [p,h] of Object.entries(item.sources))
   assert.equal(sha(readFileSync(new URL('../../../'+p,here))),h,'Stale lower dependency '+p)
 return {...data,rawDigests:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,sha(v)]))}
}
export const courtReceiverSourceIdentity=s=>digest(s)
export function courtReceiverChoice(source){
 return {schema:'str-court-independent-receiver/1',sourceIdentity:courtReceiverSourceIdentity(source),
  headXmm:4600,headYsMm:[4540,7460],headCapMm:[600,480],shaftDiameterMm:400,
  newCapTopZmm:-575,capDepthMm:570,footZmm:-180,frameXmm:4415,legYsMm:[4490,7510],
  legSectionMm:[80,160,6],diagonalSectionMm:[80,80,6],horizontalSectionMm:[80,40,6],
  linkSectionMm:[40,40,4],upperTurnYmm:7820,lowerTurnYmm:7720,underLipYmm:7550,receiverRowsZmm:[6570,6710],
  pedestalXmm:[4350,4725],pedestalDepthYMm:220,basePlateXmm:[4355,4720],basePlateDepthYMm:200,basePlateThicknessMm:20,
  ductXsMm:[4530,4650],ductInnerMm:64,ductOuterMm:70,rodMm:20,holeMm:22,
  pocketXmm:[4335,4730],pocketDepthYMm:220,toeXMm:4700,releaseLiftMm:80,
  settingMm:source.loaded.collectorChoice.settingMm,motionMm:source.loaded.collectorChoice.movementScreenMm,
  weldToeMm:source.loaded.collectorChoice.weldToeMm,toolDiameterMm:2*source.loaded.choice.anchorToolRadiusMm}
}
const member=(id,a,b,stock)=>({id,a,b,section:stock,lengthMm:Math.hypot(...a.map((v,i)=>v-b[i]))})
const at=(path,y)=>{
 const seg=path.slice(1).map((p,i)=>[path[i],p]).find(([a,b])=>y<=a[1]+1e-9&&y>=b[1]-1e-9)
 assert(seg,'Y outside link')
 const [a,b]=seg,t=(a[1]-y)/(a[1]-b[1])
 return [a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])]
}
function roofCheck(path,roof,faceX,faceY,env,depth,width,corner){
 const reach=width/2+env,edge=faceY-roof.overhang
 const ys=[...new Set([...path.map(p=>p[1]),faceY,faceY+reach,edge,edge+reach,edge-reach].filter(y=>y>=path.at(-1)[1]&&y<=path[0][1]))].sort((a,b)=>b-a)
 const bottom=q=>roof.eaves+q*Math.tan(roof.pitchDeg*Math.PI/180)-roof.buildDepth
 const checks=ys.map(y=>{
   const [x,,z]=at(path,y)
   const qN=y-faceY,qW=faceX-x
   const north=qN+reach>=-roof.overhang?bottom(Math.max(-roof.overhang,qN-reach)):Infinity
   const west=corner&&y-reach<=faceY&&qW+reach>=-roof.overhang?bottom(Math.max(-roof.overhang,qW-reach)):Infinity
   const underside=Math.min(north,west)
   return {at:[x,y,z],undersideMm:Number.isFinite(underside)?underside:null,
     marginMm:Number.isFinite(underside)?underside-z-depth/2-env:null}
 })
 return {checks,minMarginMm:Math.min(...checks.flatMap(v=>v.marginMm===null?[]:[v.marginMm])),scope:'Transferred roof plane; bounding corner takes both competing planes. Actual corner/eave gutter geometry unqualified.'}
}
function facadeProjection(m,o,ffl,half){
 const [a,b]=[m.a,m.b],oy=[o.centre-o.width/2,o.centre+o.width/2],oz=[ffl+o.sill,ffl+o.head]
 const y0=Math.max(Math.min(a[1],b[1]),oy[0]-half),y1=Math.min(Math.max(a[1],b[1]),oy[1]+half)
 if(y0>=y1)return null
 const z=y=>a[2]+(b[2]-a[2])*(y-a[1])/(b[1]-a[1]),zs=[z(y0),z(y1)].sort((a,b)=>a-b)
 return zs[0]-half<oz[1]&&zs[1]+half>oz[0]?{id:o.id,openingY:oy,openingZ:oz,diagonalSegmentY:[y0,y1],diagonalZ:zs}:null
}
const receipt=(stage,input,result)=>({stage,inputDigest:digest(input),resultDigest:digest(result)})
export function compareCourtReceiver(source=readCourtReceiverSource(),c=courtReceiverChoice(source),previous=[]){
 assert.equal(c.schema,'str-court-independent-receiver/1')
 assert.equal(c.sourceIdentity,courtReceiverSourceIdentity(source),'Stale or unbound courtyard receiver input')
 assert([c.headXmm,c.frameXmm,...c.headYsMm,...c.legYsMm,...c.headCapMm,c.newCapTopZmm,c.capDepthMm,c.footZmm,c.settingMm,c.motionMm,c.weldToeMm,c.toolDiameterMm,...c.receiverRowsZmm].every(Number.isFinite),'Nonfinite receiver')
 assert(c.headYsMm[1]>c.headYsMm[0]&&c.legYsMm[1]>c.legYsMm[0]&&c.receiverRowsZmm[1]>c.receiverRowsZmm[0]&&c.capDepthMm>0&&c.shaftDiameterMm>0&&c.newCapTopZmm<c.footZmm&&c.settingMm>=0&&c.motionMm>=0&&c.weldToeMm>=0,'Malformed head or setting')
 for(const [w,d,t] of [c.legSectionMm,c.diagonalSectionMm,c.horizontalSectionMm,c.linkSectionMm])assert(w>2*t&&d>2*t&&t>0,'Malformed finite section')
 const {native,grid,loaded,had,mat,rwt,roof:roofSource}=source
 validateCollectorNative(native)
 const roof=roofSource.roof,pieces=[...native.stock.units,...native.stock.closures]
 const court=origin(had.court),stage=[rwt.plan.sourceStage.x0,rwt.plan.sourceStage.y0,rwt.plan.sourceStage.x1,rwt.plan.sourceStage.y1]
 assert.deepEqual(court,[rwt.court.x0,rwt.court.y0,rwt.court.x1,rwt.court.y1])
 assert.equal(native.geometry.firstFfl,3800)
 assert.equal(roof.eaves,source.loadedInterface.material.currentRoofDatumMm)
 assert.equal(roof.overhang,rwt.section.overhang)
 const inlet=origin(mat.protectedWater.normal.inlet),coverStage=origin(mat.protectedWater.normal.renewal.coverStage)
 const env=c.settingMm+c.motionMm+c.weldToeMm,opp=c.settingMm+env
 const [legW,legD]=c.legSectionMm,[linkW,linkD]=c.linkSectionMm
 const existing=[
  ...grid.heads.map(h=>({id:h.id,rect:rect(...h.xy,...h.capXY)})),
  ...Object.entries(grid.girders).map(([id,g])=>({id,rect:g.axis==='y'?[g.datum-g.width/2,g.extent[0],g.datum+g.width/2,g.extent[1]]:[g.extent[0],g.datum-g.width/2,g.extent[1],g.datum+g.width/2]})),
  ...Object.entries(grid.crossBeams).map(([id,g])=>({id,rect:g.a[0]===g.b[0]?[g.a[0]-g.width/2,Math.min(g.a[1],g.b[1]),g.a[0]+g.width/2,Math.max(g.a[1],g.b[1])]:[Math.min(g.a[0],g.b[0]),g.a[1]-g.width/2,Math.max(g.a[0],g.b[0]),g.a[1]+g.width/2]}))]
 const deckMin=mat.protectedWater.deckRecess.lowestLocalSoffit
 const toolR=c.toolDiameterMm/2,ductR=c.ductOuterMm/2
 const heads=c.headYsMm.map((hy,i)=>{
  const ly=c.legYsMm[i],cap=rect(c.headXmm,hy,...c.headCapMm),leg=rect(c.frameXmm,ly,legW,legD)
  const pedestal=[c.pedestalXmm[0],ly-c.pedestalDepthYMm/2,c.pedestalXmm[1],ly+c.pedestalDepthYMm/2]
  const plate=[c.basePlateXmm[0],ly-c.basePlateDepthYMm/2,c.basePlateXmm[1],ly+c.basePlateDepthYMm/2]
  const pocket=[c.pocketXmm[0],ly-c.pocketDepthYMm/2,c.pocketXmm[1],ly+c.pocketDepthYMm/2]
  const obstacles=existing.map(o=>({id:o.id,marginMm:sep(cap,o.rect)-2*c.settingMm})).sort((a,b)=>a.marginMm-b.marginMm)
  const floor=pieces.map(p=>({id:p.id,marginMm:sep(leg,p.rect)-opp})).sort((a,b)=>a.marginMm-b.marginMm)
  const ducts=c.ductXsMm.map(x=>{
   const d=rect(x,ly,2*ductR,2*ductR),tool=rect(x,ly,2*toolR,2*toolR)
   return {axis:[x,ly],box:d,tool,toolZoneZ:[c.footZmm+c.basePlateThicknessMm,c.footZmm+c.basePlateThicknessMm+c.releaseLiftMm],toolAfterPostMm:sep(tool,leg)-env,toolAfterPocketMm:within(pocket,tool)-env,
    ductPedestalAfterSettingMm:within(pedestal,d)-c.settingMm,ductCapAfterSettingMm:within(cap,d)-c.settingMm,
    toolStageAfterSettingMm:sep(tool,stage)-env,toolCoverStagingAfterSettingMm:sep(tool,coverStage)-env,
    toe:[c.toeXMm-10,ly-45,c.toeXMm+10,ly+45],
    remainingAnchorUpliftFactor:(c.toeXMm-c.frameXmm)/(c.toeXMm-x),toeCompressionFactor:(x-c.frameXmm)/(c.toeXMm-x)}
  })
  return {id:i===0?'CW-J1':'CW-J2',candidateOnly:true,head:{xy:[c.headXmm,hy],cap,capZ:[c.newCapTopZmm-c.capDepthMm,c.newCapTopZmm],shaftDiameterMm:c.shaftDiameterMm,shaftAxialResistance:null,siteResistance:null},
   leg:{centre:[c.frameXmm,ly],rect:leg,z:[c.footZmm,c.receiverRowsZmm[1]],offsetToHeadMm:[c.frameXmm-c.headXmm,ly-hy]},
   headInsideCourtAfterSettingMm:within(court,cap)-c.settingMm,shaftEdgeWithinCapMm:Math.min(...c.headCapMm)/2-c.shaftDiameterMm/2,
   closestExisting:obstacles.slice(0,4),existingConflicts:obstacles.filter(o=>o.marginMm<=0),nearestFloor:floor.slice(0,4),floorConflicts:floor.filter(p=>p.marginMm<=0),floorPiecesChecked:pieces.length,
   capInletPlanOverlapMm:intersect(cap,inlet),oldCapTopToInletLowestMm:Math.min(...mat.protectedWater.normal.crossCourtBottom)-c.footZmm,
   deckUnderpassAfterIndependentSettingMm:deckMin-c.newCapTopZmm-2*c.settingMm,
   pedestal:{rect:pedestal,z:[c.newCapTopZmm,c.footZmm],capAfterSettingMm:within(cap,pedestal)-opp,inletAfterIndependentMm:sep(pedestal,inlet)-opp,weatherDeckOpeningRequired:true,rotationAndReinforcementAccepted:false},
   plate:{rect:plate,z:[c.footZmm,c.footZmm+c.basePlateThicknessMm],capAfterSettingMm:within(cap,plate)-opp,pedestalContainmentMm:within(pedestal,plate)},
   pocket:{rect:pocket,flushRecessRequired:true,inletAfterIndependentMm:sep(pocket,inlet)-opp,stageOverlapAfterSettingMm:sep(pocket,stage)-opp,coverStageOverlapAfterSettingMm:sep(pocket,coverStage)-opp,sealAndDeckCapacityAccepted:false},
   legStageAfterSettingMm:sep(leg,stage)-env,legCoverStagingAfterSettingMm:sep(leg,coverStage)-env,
   ducts,requiredSurvivingAnchorCapacityAccepted:false,actualContactPatchAccepted:false}
 })
 const [sY,nY]=c.legYsMm,[lowZ,highZ]=c.receiverRowsZmm,x=c.frameXmm,z0=c.footZmm
 const post=section(...c.legSectionMm),brace=section(...c.diagonalSectionMm),bar=section(...c.horizontalSectionMm),link=section(...c.linkSectionMm)
 const zs=[z0,lowZ,highZ],nodes=zs.flatMap((z,i)=>[{id:'S'+i,xyz:[x,sY,z]},{id:'N'+i,xyz:[x,nY,z]}])
 const frameMembers=[...['S','N'].flatMap((side,i)=>[0,1].map(j=>member(side+'-post-'+j,[x,c.legYsMm[i],zs[j]],[x,c.legYsMm[i],zs[j+1]],post))),
  ...zs.map((z,i)=>member('bar-'+i,[x,sY,z],[x,nY,z],bar)),
  member('diag-A',[x,sY,z0],[x,nY,lowZ],brace),member('diag-B',[x,nY,lowZ],[x,sY,highZ],bar)]
 const braces=frameMembers.filter(m=>m.id.startsWith('diag'))
 const braceProjected=Object.entries(had.openings).flatMap(([storey,ops])=>ops.filter(o=>o.wall==='court-west').flatMap(o=>braces.flatMap(m=>{
  const q=facadeProjection(m,o,storey==='FIRST'?native.geometry.firstFfl:0,m.section.outerDepth/2+opp)
  return q?[{...q,storey,member:m.id}]:[]
 })))
 const mast=loaded.lowerGeometry.find(v=>v.id==='portal-court/west')
 const header=loaded.header.find(h=>h.id===mast.id),mastX=mast.steelContact[0]+loaded.collectorChoice.courtWestMastInsetMm,mastY=(header.box[1]+header.box[4])/2
 const mastRows=loaded.cases[0].masts.find(m=>m.id===mast.id).twoIndependentRows.rowZMm
 const pathsStepped=[
  [[mastX,mastY,mastRows[0]],[x,c.lowerTurnYmm,mastRows[0]],[x,c.underLipYmm,lowZ],[x,nY,lowZ]],
  [[mastX,mastY,mastRows[1]],[x,c.upperTurnYmm,mastRows[1]],[x,c.underLipYmm,highZ],[x,nY,highZ]]]
 assert(pathsStepped.every(p=>p.slice(1).every((v,i)=>v[1]<p[i][1])),'Non-monotone fitted transition')
 const pathsStraight=mastRows.map(z=>[[mastX,mastY,z],[x,nY,z]])
 const roofStraight=pathsStraight.map(p=>roofCheck(p,roof,court[0],court[3],opp,linkD,linkW,false))
 const roofStepped=pathsStepped.map(p=>roofCheck(p,roof,court[0],court[3],opp,linkD,linkW,false))
 const roofCorner=pathsStepped.map(p=>roofCheck(p,roof,court[0],court[3],opp,linkD,linkW,true))
 const planeLipZ=roof.eaves-roof.overhang*Math.tan(roof.pitchDeg*Math.PI/180)-roof.buildDepth
 const rowGaps=[...new Set(pathsStepped.flatMap(p=>p.map(v=>v[1])))].sort((a,b)=>b-a).map(y=>({y,pitchMm:at(pathsStepped[1],y)[2]-at(pathsStepped[0],y)[2]}))
 const ceilingZ=had.roofDevelopment.protectedCeiling.top
 const lowerWorstAtWeather=at(pathsStepped[0],court[3]-opp)[2]-linkD/2-env-ceilingZ
 // Two independent sleeves through actual court-north 140 core, not
 // empty attic air. Check exact round arch outer ring at the exposed face.
 const core=roofSource.portalGeometry.find(v=>v.id==='portal-court').wallFacesYMm
 const sleeves=pathsStepped.map(p=>{
  const [sx,,sz]=at(p,core[0]),w=linkW/2+opp,d=linkD/2+opp
  const boxXZ=[sx-w,sz-d,sx+w,sz+d]
  const rings=native.geometry.arches.filter(o=>o.wall==='court-north').map(o=>{
    const rise=o.head-o.spring,R=((o.width/2)**2+rise**2)/(2*rise),cz=native.geometry.firstFfl+o.head-R
    const dx=Math.max(boxXZ[0]-o.centre,o.centre-boxXZ[2],0),dz=Math.max(boxXZ[1]-cz,cz-boxXZ[3],0)
    return {id:o.id,outerRadiusMm:R+o.radialRingTrial,minimumOuterCircleClearanceMm:Math.hypot(dx,dz)-R-o.radialRingTrial}
   })
  return {atCoreY:core[0],wallCoreY:core,boxXZ,areaMm2:(2*w)*(2*d),rings,actualSleeveAndWallContinuityAccepted:false}
 })
 const lowerCeilingAtIndependentZMm=at(pathsStepped[0],court[3]-opp)[2]-linkD/2-opp-ceilingZ
 const frameW=Math.max(post.outerX,brace.outerX,bar.outerX)
 const frameEnvelope=[x-frameW/2,sY-legD/2,x+frameW/2,nY+legD/2]
 const braceEndZ=Math.max(...braces.map(m=>m.b[2]+m.section.outerDepth/2*Math.abs(m.b[1]-m.a[1])/m.lengthMm))
 const coverProjection=braces.filter(m=>m.id==='diag-A').map(m=>{
  const y=Math.max(m.a[1],coverStage[1]-opp-m.section.outerDepth/2)
  const t=(y-m.a[1])/(m.b[1]-m.a[1])
  const z=m.a[2]+t*(m.b[2]-m.a[2])-opp-m.section.outerDepth/2
  return {id:m.id,firstPossibleCoverStageY:y,lowerBoundZmm:z,stageHeightUnknown:true}
 })
 const frameTopEnvelopeZ=Math.max(highZ+bar.outerDepth/2,braceEndZ)+opp
 const door=had.loggia.clear
 const lipOverhangMax=(roof.eaves-roof.buildDepth-mastRows[1]-linkD/2-opp)/Math.tan(roof.pitchDeg*Math.PI/180)
 const profileCount=source.loadedInterface.material.fittedCollars.profiles.length
 assert.equal(profileCount,4)
 const forces=loaded.cases.map(k=>{
  const guide=k.masts.find(m=>m.id===mast.id).twoIndependentRows.finiteTrials.find(t=>t.independentLateralSpringEachKnPerMm===50)
  const f=guide.rowForceKn.map(v=>-v)
  return {id:k.id,forceOnReceiverKn:f,mastRowsZMm:mastRows,necessarySteppedEndCouplesAboutXKnm:f.map((v,i)=>-(mastRows[i]-c.receiverRowsZmm[i])*v/1000),
   scope:'Retained k50 isolated unit action only. New rigid step stiffness, strength and simultaneous combinations require recomputation.'}
 })
 const toolDuct={ductPlayMm:(c.ductInnerMm-c.rodMm)/2-(c.holeMm-c.rodMm)/2-c.settingMm,
 pairedDuctAfterIndependentMm:Math.abs(c.ductXsMm[1]-c.ductXsMm[0])-c.ductOuterMm-2*c.settingMm,
 pairedSocketAfterIndependentMm:Math.abs(c.ductXsMm[1]-c.ductXsMm[0])-c.toolDiameterMm-2*c.settingMm}
 const geometry={
  court,stage,water:{inlet,coverStage,existingStageInletOverlapMm:intersect(stage,inlet),deepestDeckSoffitMm:deckMin,capDepthBelowSourceDatumMm:c.footZmm-c.newCapTopZmm,
   allSourceWaterDutiesRetained:true,actualDeckPenetrationAccepted:false},
  heads,frame:{nodes,members:frameMembers,planEnvelope:frameEnvelope,stageAfterSettingMm:sep(frameEnvelope,stage)-env,
   westFacadeAfterIndependentSettingMm:frameEnvelope[0]-court[0]-opp,
   coverStageAfterIndependentMm:sep(frameEnvelope,coverStage)-opp,coverProjection,
   northDoorAfterIndependentMm:door[0]-frameEnvelope[2]-opp,
   windowProjections:braceProjected,windowOpeningOperationAccepted:false,visibilityChange:true,
   roofMarginMm:planeLipZ-frameTopEnvelopeZ,finiteEndJointAccepted:false,
   outOfPlaneAndReversibleCompressionBucklingAccepted:false},
  links:{mastRowsZMm:mastRows,mastCentre:[mastX,mastY],receiverRowsZMm:c.receiverRowsZmm,straight:pathsStraight,stepped:pathsStepped,section:link,
   roofStraight,roofStepped,roofCorner,rowGaps,minRowGapAfterTwoEnvelopesMm:Math.min(...rowGaps.map(v=>v.pitchMm))-linkD-2*env,
   straightMaximumOverhangBeforeTouchMm:lipOverhangMax,roofComparisonScope:'Actual /10 eaves/build; transferred MAT ordinary face and eave, inner corner gutter and sealed passage are unadmitted.',
   lowerCeilingAfterWeatherRelativeMm:lowerWorstAtWeather,lowerCeilingAtIndependentZMm,sleeves,remainingCoreBetweenSleevesMm:sleeves[1].boxXZ[1]-sleeves[0].boxXZ[3],weatherFaceYmm:court[3],underLipYmm:c.underLipYmm,
   actualFormedRigidStepAndSealedPassageAccepted:false,forces},
  tools:{...toolDuct,releaseLiftMm:c.releaseLiftMm,
   protectedAnchorRenewalSequence:['Keep fixed two-head receiver, both signed anchor paths and independently developed shear key engaged; bound actual signed same-state actions.',
    'From court surface remove only split flush recess lid; require qualified dry/open working field and isolation of active water paths, retained cap/pedestal and positive compression toe.',
    'Measure whole head reaction/rotation, hold surviving tension anchor and toe, and demonstrate their complete force and moment balance before unloading one upper nut.',
    'Withdraw the unloaded accessible nut/socket upwards only; embedded rod, cage, positive seat and shear key remain retained. Verify no support displacement or sign reversal; stop on any loss of contact, drain/cover conflict, or insufficient force witness.',
    'Reinstate positively and verify both same-state anchor actions, toe and shear path before repeating on opposite anchor. This is not proof of full shaft/rod/frame replacement or rail shoe release.'],
   localSocketEnvelopeFit:heads.every(h=>h.ducts.every(d=>d.toolAfterPostMm>0&&d.toolAfterPocketMm>0))&&toolDuct.pairedSocketAfterIndependentMm>0,
   actualProtectiveDryAccessAccepted:false,actualSignedUnloadAccepted:false,fullSupportedRenewalProved:false},
  unchanged:{nativeGravity:loaded.nativeTerminal,matReservations:profileCount,retainedPinStock:source.pin.selectedComparativeStockId,allPriorPhysicalHoldsRetained:true},
  conclusion:{decision:'Reject unchanged straight receiver. Move two-head trial to courtyard with lowered cap, independently developed wet-deck pedestals and rigid stepped links; no adoption while water staging, roof corner, window, shaft, cap, anchor and actual loaded pin evidence fail or remain held.',
   newReceiverResistance:null,actualStructuralAdequacyAccepted:false,actualPhysicalAcceptance:false,actualSimultaneousHouseLoadAccepted:false,actualPinReleaseAccepted:false}}
 const physicalChoice=Object.fromEntries(Object.entries(c).filter(([k])=>k!=='sourceIdentity'))
 const receipts=[
   receipt('floor-and-head-plan',[native.stock,grid.heads,grid.girders,grid.crossBeams,had.court,c.headXmm,c.headYsMm,c.headCapMm,c.legYsMm,c.frameXmm,c.legSectionMm,c.settingMm,c.motionMm,c.weldToeMm],heads.map(h=>[h.closestExisting,h.floorConflicts,h.headInsideCourtAfterSettingMm])),
   receipt('wet-deck-and-stage',[mat.protectedWater,rwt.plan,c.newCapTopZmm,c.pedestalXmm,c.pedestalDepthYMm,c.pocketXmm,c.pocketDepthYMm,c.headYsMm,c.headCapMm,c.legYsMm,c.settingMm,c.motionMm,c.weldToeMm],geometry.water),
   receipt('frame-and-roof',[roof,had.openings,had.roofDevelopment.protectedCeiling,rwt.plan,physicalChoice],{frame:geometry.frame,links:{roofStraight,roofStepped,roofCorner,rowGaps}}),
   receipt('accessible-head-tool',[physicalChoice,stage,inlet,coverStage],heads.map(h=>h.ducts)),
   receipt('retained-signed-actions',[loaded.cases,mast,header,source.pin],loaded.cases.map(k=>k.masts.find(m=>m.id===mast.id).twoIndependentRows)),
   receipt('stepped-end-couples',[loaded.cases,c.receiverRowsZmm],forces),
   receipt('unrelated-native-gravity',loaded.nativeTerminal,loaded.nativeTerminal),
 ]
 return {schema:'str-court-independent-receiver-replay/1',sourceIdentity:c.sourceIdentity,choice:c,geometry,receipts,
   previousEvidence:previous.map(o=>{const now=receipts.find(r=>r.stage===o.stage);return {stage:o.stage,state:now?.inputDigest===o.inputDigest&&now?.resultDigest===o.resultDigest?'retained':'withdrawn'}})}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=compareCourtReceiver(),p=new URL('court-east-two-head-court-replay.json',here),b=JSON.stringify(r,null,2)+'\n'
 if(process.argv.includes('--write'))writeFileSync(p,b)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(p,'utf8'),b,'Stale courtyard receiver')
 else process.stdout.write(b)
}
