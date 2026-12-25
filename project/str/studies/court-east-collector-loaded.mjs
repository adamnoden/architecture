/** G122: source-fed, finite, elastic comparison, not physical acceptance. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readCollectorSource,compareCollector,collectorSourceIdentity} from './court-east-collector.mjs'
import {mastChoice,grossSection} from './court-east-positive-mast-strengthening.mjs'
import {readReverseActionsSource,compareReverseActions,anchorPartialContact} from './court-east-reverse-actions.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
export const loadedDigest=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const near=(a,b)=>Math.abs(a-b)<1e-7
const abs=Math.abs
const pos=x=>Number.isFinite(x)&&x>0
const centre=(a,b)=>(a+b)/2
const range=(a,b)=>[Math.min(a,b),Math.max(a,b)]
const width=r=>r[1]-r[0]
const intersection=(...rs)=>[Math.max(...rs.map(x=>x[0])),Math.min(...rs.map(x=>x[1]))]
const inside=(r,x,d=0)=>Math.min(x-d-r[0],r[1]-x-d)
const rectSep=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])
export function readCollectorLoadedSource(){
 const collector=readCollectorSource(),reverse=readReverseActionsSource(),had=read('../../had/studies/open-north-loggia.json')
 const base=read('court-east-collector-inputs.json'),prior=read('court-east-collector-replay.json')
 assert.equal(collectorSourceIdentity(collector),base.sourceIdentity,'Changed G121 canonical collector source')
 assert.equal(loadedDigest(compareCollector(collector,base)),loadedDigest(prior),'Stale G121 collector receipt')
 const {steelEMpa,stability,bearingToleranceEachMm}=reverse.prior.settings
 const grid=reverse.prior.grid,lower=reverse.prior.restraint.checks.receiver
 const groundWalls=had.groundWalls.filter(w=>collector.native.geometry.seats.some(s=>s.wallId===w.id))
 assert(groundWalls.length===2&&groundWalls.every(w=>w.holes.length===0),'Ground wall continuity changed; new opening evidence needed')
 const nr=read('court-east-loaded-native-replay.json'),nativeReceipt=Object.fromEntries(['schema','sourceIdentity','nativeCaseDigest','exactG121CaseMatches','seats','p1'].map(k=>[k,nr[k]]))
 return {collector,base,nativeReceipt,oldReceipts:prior.receipts,settings:{steelEMpa,shearModulusMpa:stability.shearModulusMpa,bearingToleranceEachMm},groundWalls,grid,retainedLower:{tie:reverse.geometry,heads:reverse.triangle,territories:reverse.lowerTerritories,receiver:lower},reverseSourceIdentity:reverse.sourceIdentity}
}
export const readCollectorLoadedChoice=()=>read('court-east-collector-loaded-inputs.json')
/** Positive Y-deflection force Fy; positive Mx is negative Y deflection.
 * Neither fixed base nor independent guide is provided by house geometry. */
export function mastElastic(FyKn,MxKnm,MzKnm,L,section,E,G,limitMm){
 assert([L,E,G,limitMm,section.IstrongMm4,section.illustrativeTorsionConstantMm4].every(pos),'Invalid elastic mast screen')
 const EI=E*section.IstrongMm4,GJ=G*section.illustrativeTorsionConstantMm4,F=FyKn*1000,M=-MxKnm*1e6
 const delta=(z,f=F,m=M)=>f*z*z*(3*L-z)/(6*EI)+m*z*z/(2*EI)
 const slope=(z,f=F,m=M)=>f*z*(2*L-z)/(2*EI)+m*z/EI
 const free=delta(L),theta=slope(L),torsion=MzKnm*1e6*L/GJ
 const flex=L**3/(3*EI),k=Math.max(0,(abs(free)/limitMm-1)/flex)
 const guideF=-free/flex,net=F+guideF
 const zturn=net===0?null:2*L+2*M/net
 const guideNodes=[0,L,...(zturn>0&&zturn<L?[zturn]:[])]
 const maxGuide=guideNodes.map(z=>({zMm:z,yMm:delta(z,net),rotationRad:slope(z,net)})).sort((a,b)=>abs(b.yMm)-abs(a.yMm))[0]
 const yAtFinite=free/(1+k*flex)
 // With an ideal lateral guide the remaining bending moment sets the
 // interior bow; an independent rotational spring can reduce it, unlike
 // merely enlarging the lateral spring. Ideal translation retained.
 const idealGuideRotationStiffnessKnmPerRad=Math.max(0,abs(maxGuide.yMm)/limitMm-1)*4*EI/L/1e6
 const springKy=3000,springKr=600e6,A=flex,B=L*L/(2*EI),C=L/EI,det=(1+A*springKy)*(1+C*springKr)-B*B*springKy*springKr
 const ds=((A*F+B*M)*(1+C*springKr)-B*springKr*(B*F+C*M))/det
 const ts=((1+A*springKy)*(B*F+C*M)-B*springKy*(A*F+B*M))/det
 const fs=F-springKy*ds,ms=M-springKr*ts,zs=fs===0?null:2*L+2*ms/fs
 const maxSpring=Math.max(abs(delta(L,fs,ms)),zs>0&&zs<L?abs(delta(zs,fs,ms)):0)
 return {free:{topYmm:free,rotationXrad:-theta,twistZrad:torsion,maxTwistCornerYmm:abs(torsion)*(section.dimensionsMm[0]/2),movementScreenPass:abs(free)<=limitMm},
  pointGuide:{reactionKn:guideF/1000,baseFyKn:-net/1000,maxInterior:maxGuide,topRotationXrad:-slope(L,net),movementScreenPass:abs(maxGuide.yMm)<=limitMm},
  finiteTranslationalGuide:{targetTopMovementMm:limitMm,minIndependentStiffnessKnPerMm:k/1000,reactionKn:-k*yAtFinite/1000,achievedTopYmm:yAtFinite,wholeMastMovementNotEstablished:true},
  idealTranslationGuideMinRotationalStiffnessKnmPerRad:idealGuideRotationStiffnessKnmPerRad,
  finiteIndependentPair:{translationStiffnessKnPerMm:springKy/1000,rotationStiffnessKnmPerRad:springKr/1e6,headYmm:ds,headRotationXrad:-ts,forceKn:-springKy*ds/1000,momentXKnm:springKr*ts/1e6,maxLateralBowMm:maxSpring,conservativeBowPlusFreeTwistEdgeMm:maxSpring+abs(torsion)*(section.dimensionsMm[0]/2),actualSupportsPresent:false},
  idealTopTranslationAndRotationSupport:{requiredIndependentHeadWrenchKnKnm:[0,-FyKn,0,-MxKnm,0,-MzKnm],supportPresent:false},
  limitMm,illustrativeElasticOnly:true,actualCompatibleMotionAccepted:false}
}
/** Two actual-height, independent transverse bearing rows in the roof
 * void. Unlike a rotational spring invented at one point, the two discrete
 * guide forces act at their actual Z. Ideal linear elasticity; no support
 * accepted. Closed-form interior extrema on both beam intervals. */
function twoRowGuide(root,mast,section,E,G,upperZ,lowerZ){
 const L=mast.openLengthMm,a=[lowerZ-mast.mast[2],upperZ-mast.mast[2]]
 assert(a[0]>0&&a[1]===L&&a[0]<a[1],'Guide row does not land on finite mast')
 const EI=E*section.IstrongMm4,F=root.FyKn*1000,M=-root.MxAtMastTopKnm*1e6
 const infl=(z,x)=>Math.min(z,x)**2*(3*Math.max(z,x)-Math.min(z,x))/(6*EI)
 const free=z=>F*infl(z,L)+M*z*z/(2*EI)
 const twistEdge=abs(root.MzKnm*1e6*L/(G*section.illustrativeTorsionConstantMm4))*section.dimensionsMm[0]/2
 function trial(stiffKnMm){
  const k=stiffKnMm*1000,D=a.map(z=>a.map(x=>infl(z,x)*k)),det=(1+D[0][0])*(1+D[1][1])-D[0][1]*D[1][0],v=a.map(free)
  const dy=[((1+D[1][1])*v[0]-D[0][1]*v[1])/det,((1+D[0][0])*v[1]-D[1][0]*v[0])/det]
  const R=dy.map(z=>-k*z)
  const y=z=>free(z)+R.reduce((n,v,i)=>n+v*infl(z,a[i]),0)
  const nodes=[0,...a]
  // On each segment y'(z) numerator is a quadratic; check every real
  // interior root, not just demand stations or sampled displacement.
  for(const [u,v] of [[0,a[0]],[a[0],L]]){
   const active=a.map(z=>z>=(u+v)/2),AA=-F-R.reduce((n,x,i)=>n+(active[i]?x:0),0),BB=2*L*F+2*M+R.reduce((n,x,i)=>n+(active[i]?2*a[i]*x:0),0),CC=R.reduce((n,x,i)=>n+(active[i]?0:x*a[i]**2),0)
   const dd=BB*BB-4*AA*CC
   const roots=abs(AA)>1e-9&&dd>=0?[(-BB+Math.sqrt(dd))/(2*AA),(-BB-Math.sqrt(dd))/(2*AA)]:abs(BB)>1e-9?[-CC/BB]:[]
   nodes.push(...roots.filter(z=>z>u&&z<v))
  }
  const max=Math.max(...nodes.map(z=>abs(y(z))))
  return {independentLateralSpringEachKnPerMm:stiffKnMm,rowDeflectionMm:dy,rowForceKn:R.map(x=>x/1000),resultantKn:R.reduce((n,x)=>n+x,0)/1000,resultantMxAboutHeadKnm:-R.reduce((n,x,i)=>n+x*(a[i]-L),0)/1e6,maxLateralBowMm:max,bowPlusConservativeTwistMm:max+twistEdge}
 }
 return {rowZMm:[lowerZ,upperZ],pitchMm:upperZ-lowerZ,finiteTrials:[10,25,27,28,50,100].map(trial),independentSupportAndFiniteConnectionStockAccepted:false,scope:'Two external guide forces on the actual mast heights; not the existing loaded rails. Must carry reversible reactions through genuinely independent supports. Header transverse diaphragm and lower rail do not qualify as such supports.'}
}
function headerStock(candidate,source,choice){
 const t=choice.headerDiaphragmThicknessMm,w=source.collector.rail.width,h=candidate.choice.roof.headerHalfWidthYMm,wall=candidate.choice.roof.headerWallMm,q=candidate.choice
 assert(t+2*(q.shopRelativeMm+q.weldToeMm)<Math.min(w,2*h-2*wall),'Header internal diaphragm cannot fit positive toe')
 return candidate.roof.members.filter(m=>m.kind==='header').map(m=>{
  const mId=m.id.replace('/header',''),mast=candidate.masts.find(v=>v.id===mId),ids=source.collector.rail.centresX.slice(mId.endsWith('/west')?0:2,mId.endsWith('/west')?2:4)
  const planeXs=[mast.mast[0],mast.mast[3],...ids].sort((a,b)=>a-b),s=q.shopRelativeMm+q.weldToeMm
  const plateEdgeMm=Math.min(...planeXs.map(x=>inside([m.box[0],m.box[3]],x,t/2+s)))
  const separationMm=Math.min(...planeXs.slice(1).map((x,i)=>x-planeXs[i]-t-2*s))
  const plates=planeXs.map(x=>[x-t/2,m.box[1]+wall,m.box[2]+wall,x+t/2,m.box[4]-wall,m.box[5]-wall])
  const addedKg=plates.reduce((n,b)=>n+(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2])*7850e-9,0)
  return {id:mId,box:m.box,spanFromMastX:ids.map(x=>x-mast.atXY[0]),plateXs:planeXs,plates,plateEdgeMm,separationMm,addedKg,
   geometry:plateEdgeMm>0&&separationMm>0,sectionType:'Same envelope fabricated 8 mm four-wall box, 12 mm internal full-height diaphragm trial (sharp corners), not rolled RHS corner capacity',
   assembly:'Open fabricated three-wall U-box, install and weld diaphragm accessible edges, close last wall by designed external slot/groove access. Last-wall continuity and inspection not qualified. No exterior plate or added MAT depth.',resistanceAccepted:false}
 })
}
function headerElastic(source,candidate,stock,row){
 const E=source.settings.steelEMpa,G=source.settings.shearModulusMpa,q=candidate.choice,rail=source.collector.rail,neck=candidate.roof.upperEndCantileverMm,zPitch=(candidate.roof.topCentreZMm-candidate.roof.lowerCentreZMm)/1000
 const h=2*q.roof.headerHalfWidthYMm,depth=rail.depth,headerWall=q.roof.headerWallMm,Iz=(depth*h**3-(depth-2*headerWall)*(h-2*headerWall)**3)/12
 const area=(h-headerWall)*(depth-headerWall),J=4*area**2/(2*(h+depth-2*headerWall)/headerWall),A=rail.grossArea,I=(rail.width*depth**3-(rail.width-2*rail.wall)*(depth-2*rail.wall)**3)/12,S=I/(depth/2)
 return stock.map(s=>{
  const m=candidate.masts.find(m=>m.id===s.id),w=s.id.endsWith('/west'),court=s.id.includes('court'),sign=court?1:-1
  const local=row.chords.slice(w?0:2,w?2:4).map(q=>({x:q.xMm,u:abs(q.xMm-m.atXY[0]),FyKn:sign*(q.upperCourtKn+q.lowerCourtKn),MxAtHeaderCentroidKnm:sign*q.lowerCourtKn*zPitch}))
  const points=local.map(a=>{
   const dy=local.reduce((v,b)=>v+b.FyKn*1000*Math.min(a.u,b.u)**2*(3*Math.max(a.u,b.u)-Math.min(a.u,b.u))/(6*E*Iz),0)
   const rx=local.reduce((v,b)=>v+b.MxAtHeaderCentroidKnm*1e6*Math.min(a.u,b.u)/(G*J),0)
   const neckN=a.FyKn,neckM=a.MxAtHeaderCentroidKnm
   return {...a,headerYmm:dy,headerTwistRad:rx,headerMaxFaceYmm:abs(dy)+abs(rx)*depth/2,
    neck:{lengthMm:neck,NKn:neckN,MxKnm:neckM,grossMaxNormalMpa:abs(neckN)*1000/A+abs(neckM)*1e6/S,axialShorteningMm:neckN*1000*neck/(E*A),rotationRad:neckM*1e6*neck/(E*I),endZmm:neckM*1e6*neck**2/(2*E*I)}}
  })
  const root={FyKn:local.reduce((n,a)=>n+a.FyKn,0),MzKnm:local.reduce((n,a)=>n+(a.x-m.atXY[0])/1000*a.FyKn,0),MxAtMastTopKnm:local.reduce((n,a)=>n+a.MxAtHeaderCentroidKnm-a.FyKn*(depth/2)/1000,0)}
  const old=row.individualHeaderDuties.find(a=>a.id===s.id)
  assert(near(root.FyKn,old.collectorOnlyFyKn)&&near(root.MzKnm,old.collectorOnlyMzKnm)&&near(root.MxAtMastTopKnm,old.collectorOnlyMxAtHeaderKnm),'Header local action centroid lost')
  return {id:s.id,points,root,illustrativeRootBendingStressMPa:abs(root.MzKnm)*1e6/(Iz/(h/2)),illustrativeRootTorsionalShearMPa:abs(root.MxAtMastTopKnm+root.FyKn*depth/2000)*1e6/(2*area*headerWall),actualJointResistanceAccepted:false}
 })
}
function lowerGeometry(source,candidate,choice){
 const q=candidate.choice,p=source.collector.portalSection,setting=choice.anchorDuctSettingMm,rodR=choice.anchorRodDiameterMm/2,headR=choice.anchorNutCircumMm/2,d=choice.anchorDuctDiameterMm/2,s=q.shopRelativeMm+q.weldToeMm,off=choice.anchorRowOffsetMm
 return source.collector.native.geometry.seats.map(seat=>{
  const wall=source.groundWalls.find(w=>w.id===seat.wallId),m=candidate.masts.find(m=>m.id===seat.id),sx0=seat.steelContact[0],sx1=seat.steelContact[2],y=m.atXY[1],core=wall.structuralCore
  // Entire rod duct and nut footprint remain inside the actual continuous
  // wall core and bearing: new hole explicitly proposed, not assumed present.
  const anchorLimits=arg=>intersection([sx0+headR+s,sx1-headR-s],[seat.padRect[0]+d+arg,seat.padRect[2]-d-arg],[core[0]+d+arg,core[1]-d-arg])
  const bounds=anchorLimits(setting),adverseBounds=anchorLimits(source.settings.bearingToleranceEachMm),x=centre(...bounds)
  const rowYs=[y-off,y+off],rootOuter=p.webThicknessMm/2+p.rootRadiusMm
  const flangeLandMm=Math.min(off-headR-s-rootOuter,p.widthMm/2-off-headR-s)
  const rodFitMm=choice.anchorHoleDiameterMm/2-rodR,ductFreeRadialMm=d-rodR
  const rodDuctSetting={holeRadialPlayMm:rodFitMm,nominalDuctRadialMm:ductFreeRadialMm,strictDuctToHoleRelativeSettingUpperMm:ductFreeRadialMm-rodFitMm,independentDuctToHoleSettingMm:setting,independentWorstRadialReserveMm:ductFreeRadialMm-rodFitMm-setting,relative10MmReserve:ductFreeRadialMm-rodFitMm-10,nominalMeasured5MmTrialReserve:ductFreeRadialMm-rodFitMm-5,actualCoJigMeasured:false,fullIndependentFit:ductFreeRadialMm>rodFitMm+setting}
  const wing=(seat.padRect[3]-seat.padRect[1]-p.widthMm)/2
  const wingWithIndependentHeadMarginMm=wing-2*headR-2*q.settingMm
  const groundId=seat.id==='portal-court/west'?'P28':seat.id==='portal-garden/west'?'P25':seat.id==='portal-court/east'?'P30':'P26'
  const head=source.grid.heads.find(h=>h.id===groundId),cap=[head.xy[0]-head.capXY[0]/2,head.xy[1]-head.capXY[1]/2,head.xy[0]+head.capXY[0]/2,head.xy[1]+head.capXY[1]/2]
  const panelPlanes=m.stiffener.panels.map(a=>a.xMm).filter((b,i,a)=>a.findIndex(v=>v[0]===b[0])===i)
  const panelClearMm=at=>Math.min(...panelPlanes.map(r=>Math.max(r[0]-(at+headR+s),(at-headR-s)-r[1])))
  const currentPanelClearMm=panelClearMm(x)
  const obstacles=panelPlanes.map(r=>[r[0]-headR-s,r[1]+headR+s]).sort((a,b)=>a[0]-b[0])
  const available=[bounds]
  for(const o of obstacles){for(let i=available.length-1;i>=0;i--){const b=available[i];if(width(b)>0&&o[0]<b[1]&&o[1]>b[0])available.splice(i,1,...[[b[0],Math.min(b[1],o[0])],[Math.max(b[0],o[1]),b[1]]].filter(r=>width(r)>0))}}
  const strictPanelFree=available.filter(b=>width(b)>0)
  const ys=rowYs.map(Y=>{
   const duct=[x-d-setting,Y-d-setting,x+d+setting,Y+d+setting],tool=[x-choice.anchorToolRadiusMm,Y-choice.anchorToolRadiusMm,x+choice.anchorToolRadiusMm,Y+choice.anchorToolRadiusMm],nut=[x-headR,Y-headR,x+headR,Y+headR]
   const coverMm=Math.min(inside([cap[0],cap[2]],x,d+setting),inside([cap[1],cap[3]],Y,d+setting))
   // Socket height a trial, not a claimed product; explicit occupied CE
   // cheek volumes and existing floor stock remain, no drilling through plank.
   const bottom=source.collector.native.geometry.steelZ[0],toolZ=[bottom+p.flangeThicknessMm,bottom+p.flangeThicknessMm+40]
   const cheeks=seat.id==='portal-court/east'?source.collector.mechanical.cheekBoxes.filter(b=>b[2]<toolZ[1]&&b[5]>toolZ[0]).map(b=>({box:b,marginMm:rectSep(tool,[b[0],b[1],b[3],b[4]])-q.shopRelativeMm})):[]
   const floorZ=source.collector.native.stock.zMm,allStock=[...source.collector.native.stock.units,...source.collector.native.stock.closures]
   const stockAtNut=allStock.map(u=>({id:u.id,marginMm:rectSep(nut,u.rect)-q.settingMm})).sort((a,b)=>a.marginMm-b.marginMm).slice(0,2)
   const floorAccess=toolZ[0]<floorZ[1]&&toolZ[1]>floorZ[0]?allStock.map(u=>({id:u.id,marginMm:rectSep(tool,u.rect)-q.settingMm})).sort((a,b)=>a.marginMm-b.marginMm).slice(0,2):[]
   return {Y,duct,nut,tool,toolZ,padLongitudinalMm:inside([seat.padRect[1],seat.padRect[3]],Y,d+setting),capProjectedMm:coverMm,wallRunMm:inside(range(wall.a[1],wall.b[1]),Y,d+setting),cheeks,floorAccess,permanentNutStock:stockAtNut}
  })
  // Compare one joined lower plate (not two independently set stock
  // blocks) with the actual retained dry plate thickness and flank dimensions.
  const oldPlate=source.retainedLower.tie.plate,hx=(oldPlate[2]-oldPlate[0])/2,hy=(oldPlate[3]-oldPlate[1])/2,pZ=source.retainedLower.tie.plateZ
  const pairPlate=[x-hx,rowYs[0]-hy,x+hx,rowYs[1]+hy],plateCapReserve=Math.min(pairPlate[0]-cap[0],pairPlate[1]-cap[1],cap[2]-pairPlate[2],cap[3]-pairPlate[3])-setting
  const joinedLowerPlate={rect:pairPlate,z:pZ,individualPlateStockGapMm:2*off-2*hy,individualPlateIndependentSettingMarginMm:2*off-2*hy-2*setting,capPlanReserveAfterSettingMm:plateCapReserve,capDepthReserveMm:Math.min(pZ[0]-head.capZ[0],head.capZ[1]-pZ[1]),separateX7880PlateReserveMm:rectSep(pairPlate,oldPlate)-2*setting,
   rows:rowYs.map(Y=>({axis:[x,Y],plate:[x-hx,Y-hy,x+hx,Y+hy],nutCircumDiameter:choice.anchorNutCircumMm,holeDiameter:choice.anchorHoleDiameterMm,rodDiameter:choice.anchorRodDiameterMm,nutZ:[pZ[0]-20,pZ[1]+20]})),
   coFormedJoinedPlateComparisonOnly:true,actualCrossBeamCapStarterCageAndAccessQualified:false,resistanceAccepted:false}
  const strictClear=width(bounds)>0&&flangeLandMm>0&&rodFitMm>0&&ductFreeRadialMm>0&&rodDuctSetting.fullIndependentFit&&ys.every(r=>r.padLongitudinalMm>0&&r.capProjectedMm>0&&r.wallRunMm>0&&r.permanentNutStock.every(x=>x.marginMm>0))&&strictPanelFree.length>0
  return {id:seat.id,wall:wall.id,capId:groundId,capRect:cap,capZ:head.capZ,siteResistance:head.siteResistance,steelContact:seat.steelContact,pad:seat.padRect,padZ:seat.padZ,core,anchorXBoundsMm:bounds,widthMm:width(bounds),adverse25MmBounds:adverseBounds,adverse25MmWidth:width(adverseBounds),chosenX:x,rowOffsetMm:off,rowYs,rows:ys,flangeLandMm,rodFitMm,ductFreeRadialMm,rodDuctSetting,wingWidthMm:wing,wingWithIndependentHeadMarginMm,currentPanelClearMm,joinedLowerPlate,permittedWithExistingStiffeners:strictPanelFree,sameNativeFootprintLocalGeometry:strictClear,toolIndependentAccessAccepted:false,existingDryTieXClearanceMm:abs(source.retainedLower.tie.axis[0]-x)-d-setting,
   explicitChange:'New bottom flange holes and paired dry anchor ducts plus genuinely independent shear spine/receiver required. Relocate conflicting stiffeners and verify net flange/web, pad, thread and cage development. Existing X7880 tie and relocated P37 retained separately; no P30 reaction reused.'}
 })
}
function lowerDuties(source,candidate,choice,geometry,headers,update){
 const E=source.settings.steelEMpa,bottom=source.collector.native.geometry.steelZ[0],A=Math.PI*choice.anchorRodDiameterMm**2/4,I=Math.PI*choice.anchorRodDiameterMm**4/64
 return geometry.map(g=>{
  const m=candidate.masts.find(x=>x.id===g.id),d=headers.find(a=>a.id===g.id).root,capZ=g.capZ[1],pitch=2*g.rowOffsetMm/1000
  const wAt=z=>({FyKn:d.FyKn,MxKnm:d.MxAtMastTopKnm-d.FyKn*(m.mast[5]-z)/1000,MzKnm:d.MzKnm+(m.atXY[0]-g.chosenX)/1000*d.FyKn})
  const couple=w=>{
   const a=[w.MzKnm/pitch,w.FyKn/2,-w.MxKnm/pitch],b=[-w.MzKnm/pitch,w.FyKn/2,w.MxKnm/pitch]
   const res=[a[0]+b[0],a[1]+b[1]-w.FyKn,a[2]+b[2],(-g.rowOffsetMm*a[2]+g.rowOffsetMm*b[2])/1000-w.MxKnm,(g.rowOffsetMm*a[0]-g.rowOffsetMm*b[0])/1000-w.MzKnm]
   assert(res.every(v=>near(v,0)),'Pair did not reproduce local signed wrench')
   return {signedForcesAtMinusPlusYKn:[a,b],resultantResidual:res,absoluteForceCoupleKn:abs(w.MxKnm/pitch),maxRowShearKn:Math.hypot(a[0],a[1]),noCompressionOrTensionCredit:true}
  }
  const fw=wAt(bottom),cw=wAt(capZ),f=couple(fw),c=couple(cw)
  const lowerPartialContact=g.joinedLowerPlate.rows.map((row,i)=>{
   const axial=c.signedForcesAtMinusPlusYKn[i][2]
   const witness=anchorPartialContact(row,abs(axial),row.axis)
   assert(witness.nonnegativeFiniteWitness,'Lost finite joined-plate partial contact witness')
   return {axis:row.axis,rodAxialKn:axial,loadedFace:axial>0?'underside / upward rod action':'upper face / downward rod action',witness,resistanceAccepted:false}
  })
  // Exact opposite Y hole-limit shifts shorten the pair lever. Both
  // rods can touch the hole edge; this is not clearance for assembly.
  const play=(choice.anchorHoleDiameterMm-choice.anchorRodDiameterMm)/2,minPitchMm=2*g.rowOffsetMm-2*play,minPitch=minPitchMm/1000
  assert(minPitch>0,'Rod play eliminates positive pair pitch')
  const av=[cw.MzKnm/minPitch,cw.FyKn/2,-cw.MxKnm/minPitch],bv=[-cw.MzKnm/minPitch,cw.FyKn/2,cw.MxKnm/minPitch]
  const ar=[av[0]+bv[0],av[1]+bv[1]-cw.FyKn,av[2]+bv[2],(-minPitch/2*av[2]+minPitch/2*bv[2])-cw.MxKnm,(minPitch/2*av[0]-minPitch/2*bv[0])-cw.MzKnm]
  assert(ar.every(v=>near(v,0)),'Adverse pitch pair lost signed balance')
  const adverseAxial=abs(cw.MxKnm/minPitch)
  const adverseLowerContact=g.joinedLowerPlate.rows.map((row,i)=>{
   const shifts=Array.from({length:8},(_,n)=>[play*Math.cos(n*Math.PI/4),play*Math.sin(n*Math.PI/4)])
   const samples=shifts.map(shift=>{
    const xy=row.axis.map((v,j)=>v+shift[j]),witness=anchorPartialContact(row,adverseAxial,xy,shift)
    assert(witness.nonnegativeFiniteWitness,'Adverse local finite contact lost')
    return {shiftMm:shift,peakMpa:witness.peakMpa,residual:witness.residual}
   })
   // Exact geometric dMin for the nut sweep at every |s|<=play;
   // bound each bilinear weight separately for a conservative pressure
   // index. No pressure compatibility or material resistance asserted.
   const hx=(row.plate[2]-row.plate[0])/2,hy=(row.plate[3]-row.plate[1])/2,nut=row.nutCircumDiameter/2
   const dMin=(Math.min(hx,hy)-nut-play)/2,dMax=(Math.min(hx,hy)-nut)/2
   assert(dMin>0,'Adverse nut sweep removes finite contact')
   const pressureUpper=adverseAxial*1000*(.5+play/(2*hx-dMax))*(.5+play/(2*hy-dMax))/(dMin*dMin)
   return {axis:row.axis,axialKn:i===0?av[2]:bv[2],allDirectionGeometricMinimumPatchWidthMm:dMin,allDirectionGeometricPressureIndexUpperMpa:pressureUpper,maximumSamplePressureIndexMpa:Math.max(...samples.map(s=>s.peakMpa)),samples,strictlyOutsideHoleRejected:!anchorPartialContact(row,adverseAxial,[row.axis[0]+play+.001,row.axis[1]],[play+.001,0]).nonnegativeFiniteWitness,holeTangencyNotAssemblyAcceptance:true,resistanceAccepted:false}
  })
  const adversePair={minimumPitchMm:minPitchMm,signedForcesAtMinusPlusYKn:[av,bv],resultantResidual:ar,localAxialMagnitudeKn:adverseAxial,arbitraryOpposedXShiftUnclosedMomentYAtNominalPitchKnm:2*play*c.absoluteForceCoupleKn/1000,arbitraryDirectionPairEquilibriumAccepted:false,scope:'Exact opposite Y hole-limit trial balances at shortened pitch. Arbitrary independent shifts can introduce unclosed My. Local plate contact does not solve pair support, and full independent duct fit fails.'}
  const seat=update.portal.flatMap(p=>p.seats).find(q=>q.id===g.id),rodL=bottom-capZ,Ktwo=2*12*E*I/rodL**3
  return {id:g.id,collectorOnlyAtMastTop:d,collectorOnlyAtFlange:fw,collectorOnlyAtCap:cw,flangePair:f,capPair:c,lowerPartialContact,adversePair,adverseLowerContact,concurrentNativeSeatNormalKn:seat.downKn,gravityNotAssignedToLocalMast:true,
   evenAllNativeNormalAtEdgeMomentKnm:Math.max(0,seat.downKn)*(g.steelContact[3]-g.steelContact[1])/2000,normalOnlyCanCarryCollectorComparison:abs(fw.MxKnm)<Math.max(0,seat.downKn)*(g.steelContact[3]-g.steelContact[1])/2000,
   rodFreeLengthComparisonMm:rodL,rodGrossAxialElongationAtFlangeTensionMm:f.absoluteForceCoupleKn*1000*rodL/(E*A),rodGrossAxialElongationAtCapCoupleMm:c.absoluteForceCoupleKn*1000*rodL/(E*A),
   twoFixedEndedBareRodsShearStiffnessKnPerMm:Ktwo/1000,idealBarePairNetShearDisplacementMm:abs(d.FyKn)*1000/Ktwo,bareRodDeflectionIsLinearRejectionIndexNotPhysicalDisplacement:true,
   retainedX7880SingleTieDoesNotSupplyYSeparatedMoment:true,actualLowerShearSpineOrAnchorPairDeveloped:false,physicalAcceptance:false}
 })
}
function braceTrial(source,candidate,choice){
 const q=candidate.choice,b=choice.braceOuterWidthMm/2+q.settingMm+q.movementScreenMm
 const sides=['west','east'].map(side=>{
  const a=candidate.masts.find(x=>x.id==='portal-court/'+side),v=candidate.masts.find(x=>x.id==='portal-garden/'+side)
  const continuous=source.collector.had.wallStock.filter(w=>w.a[0]===w.b[0]&&w.core[1]>Math.min(a.atXY[0],v.atXY[0])&&w.core[0]<Math.max(a.atXY[0],v.atXY[0])).map(w=>({id:w.id,rect:[w.core[0],Math.min(w.a[1],w.b[1]),w.core[1],Math.max(w.a[1],w.b[1])]}))
  const from=[...a.atXY,a.mast[5]],to=[...v.atXY,v.mast[2]],L=Math.hypot(...from.map((x,i)=>x-to[i])),alpha=abs(to[1]-from[1])/L
  const A=choice.braceOuterWidthMm*choice.braceOuterDepthMm-(choice.braceOuterWidthMm-2*choice.braceWallMm)*(choice.braceOuterDepthMm-2*choice.braceWallMm)
  const cover=continuous.map(w=>{
   const tx=(lo,hi,aa,bb)=>lo>hi?[1,0]:aa===bb?(aa>=lo&&aa<=hi?[0,1]:[1,0]):range((lo-aa)/(bb-aa),(hi-aa)/(bb-aa))
   const tt=intersection([0,1],tx(w.rect[0]+b,w.rect[2]-b,from[0],to[0]),tx(w.rect[1]+b,w.rect[3]-b,from[1],to[1]))
   return {id:w.id,parameters:tt,coveredLengthMm:Math.max(0,width(tt))*L,coveredYLengthMm:Math.max(0,width(tt))*(to[1]-from[1])}
  })
  const yCovered=Math.min(abs(to[1]-from[1]),cover.reduce((s,a)=>s+a.coveredYLengthMm,0))
  return {side,from,to,reverseDiagonal:[[...a.atXY,a.mast[2]],[...v.atXY,v.mast[5]]],lengthMm:L,sweptHalfWidthMm:b,cover,openYLengthLowerBoundMm:abs(to[1]-from[1])-yCovered,independentAxialGuideStiffnessKnPerMm:source.settings.steelEMpa*A/L*alpha**2/1000,possibleOnlyOnNewPositiveAxialPath:true,continuousCurrentWallFit:cover.some(c=>c.parameters[0]<=0&&c.parameters[1]>=1),terminalGussetsAndDevelopmentAccepted:false}
 })
 return {shape:[choice.braceOuterWidthMm,choice.braceOuterDepthMm,choice.braceWallMm],sides,verdict:'Direct X-brace is another possible shear path, not a qualified moment guide. Current finite swept diagonals leave wall core; west crosses unframed space. Needs definite architectural reentry and lower shear anchorage, not an assumed in-wall guide.'}
}
export function compileCollectorLoaded(source=readCollectorLoadedSource(),choice=readCollectorLoadedChoice(),previous=null){
 assert(choice.schema==='str-court-east-collector-loaded-choice/1'&&choice.preferredMastVariant==='strengthening','Keep exact 44×90 mast comparison')
 for(const [k,x] of Object.entries(choice).filter(([k])=>k.endsWith('Mm'))) assert(pos(x),'Invalid '+k)
 assert(choice.anchorDuctSettingMm>=20&&choice.anchorHoleDiameterMm>choice.anchorRodDiameterMm&&choice.anchorNutCircumMm>choice.anchorHoleDiameterMm&&choice.anchorDuctDiameterMm>choice.anchorRodDiameterMm&&choice.anchorToolRadiusMm>=choice.anchorNutCircumMm/2&&2*choice.braceWallMm<Math.min(choice.braceOuterWidthMm,choice.braceOuterDepthMm),'Invalid or weakened loaded fit envelope')
 const collector=source.collector,base={...source.base,sourceIdentity:collectorSourceIdentity(collector)},q=mastChoice(base,choice.preferredMastVariant),candidate=compareCollector(collector,q,source.oldReceipts)
 const header=headerStock(candidate,source,choice),geometry=lowerGeometry(source,candidate,choice)
 const L=candidate.masts[0].openLengthMm,section=grossSection(q.mastWidthXMm,q.mastWidthYMm,q.mastWallMm,L,{MxKnm:0,MzKnm:0,FyKn:0})
 const brace=braceTrial(source,candidate,choice)
 const native=source.nativeReceipt
 assert(native&&native.schema==='str-court-east-loaded-native-receipt/1'&&typeof native.exactG121CaseMatches==='boolean'&&typeof native.nativeCaseDigest==='string'&&typeof native.sourceIdentity==='string'&&native.seats.length===4&&native.seats.every((seat,i)=>seat.id===candidate.masts[i].id&&[seat.GKn,seat.QKn,seat.ULSKn].every(Number.isFinite))&&native.p1.id==='east-gallery-north/P1','Missing/malformed native budget receipt')
 // Current native gravity can change without editing the frozen G121
 // collector stock. In that case the old coupled controls must withdraw,
 // not regenerate under an assumed unchanged native ledger.
 const nativeBasisMatches=native.exactG121CaseMatches&&native.nativeCaseDigest===collector.native.basis.caseDigest
 if(nativeBasisMatches){const exact=read('court-east-loaded-native-replay.json'),fields=['schema','sourceIdentity','nativeCaseDigest','exactG121CaseMatches','seats','p1'];const subset=v=>Object.fromEntries(fields.map(k=>[k,v[k]]));assert.equal(loadedDigest(subset(native)),loadedDigest(subset(exact)),'Forged same-case native budget receipt')}
 const held=candidate.actions.held||!nativeBasisMatches,actualReverse=held?null:readReverseActionsSource()
 const heldReason=candidate.actions.held?candidate.actions.reason:!nativeBasisMatches?'Changed current native budget: G121 coupled controls and inherited gravity withdrawn until matched recompile':null
 if(!held)assert.equal(actualReverse.sourceIdentity,source.reverseSourceIdentity,'Changed signed reverse source')
 const cases=held?[]:candidate.actions.cases.map(row=>{
  const hdr=headerElastic(source,candidate,header,row),control=structuredClone(row.control)
  // Every diaphragm trial is additional gravity stock in the SAME paired
  // pressure/suction+grid control, not a separate favourable case.
  for(const h of header){const a=control.actions.find(a=>a.id===h.id.split('/')[0]),G=h.addedKg*9.81/1000,xc=h.plateXs.reduce((n,x)=>n+x,0)/h.plateXs.length,yc=centre(h.box[1],h.box[4]);a.forceKn[2]-=G;a.momentKnm[0]-=G*(yc-a.atXYZMm[1])/1000;a.momentKnm[1]+=G*(xc-a.atXYZMm[0])/1000}
  const update=compareReverseActions(actualReverse,control)
  const masts=hdr.map(h=>{const m=candidate.masts.find(x=>x.id===h.id),screen=mastElastic(h.root.FyKn,h.root.MxAtMastTopKnm,h.root.MzKnm,m.openLengthMm,section,source.settings.steelEMpa,source.settings.shearModulusMpa,q.movementScreenMm)
   const upperY=m.seatChecks.coreAfterSeparateMotionMm+q.movementScreenMm
   const twoIndependentRows=twoRowGuide(h.root,m,section,source.settings.steelEMpa,source.settings.shearModulusMpa,candidate.roof.bottomZ,candidate.roof.lowerCentreZMm)
   return {id:h.id,freeLengthMm:m.openLengthMm,coreAfterSettingMm:upperY,archAfterSettingMm:m.seatChecks.minArchMm,screen,twoIndependentRows,freeHeadFitsAfterActualSetting:abs(screen.free.topYmm)<upperY}
  })
  return {id:row.id,control,header:hdr,masts,lower:lowerDuties(source,candidate,choice,geometry,hdr,update),addedDiaphragmKg:header.reduce((s,h)=>s+h.addedKg,0),fourNativeSeatNormals:update.portal.flatMap(p=>p.seats),physicalResidualAtLowerGridKnKnm:update.beforeUnqualifiedPlaceholders.actualUnresolvedWrenchKnKnm,actualNewNetMastLoadAvailable:false}
 })
 // Smallest full-height change bound, independent of clever RHS grade or
 // optimistic contact. ANY solid section inside the actual tight CW
 // wall/core/arch envelope cannot have more Ix than this rectangle.
 const cw=candidate.masts.find(m=>m.id==='portal-court/west'),seat=collector.native.geometry.seats.find(m=>m.id===cw.id)
 const maxX=cw.mast[3]+cw.seatChecks.archAfterSeparateMotionMm-(seat.steelContact[0]+2*(q.shopRelativeMm+q.weldToeMm))
 const maxY=collector.wallCoreFaces.court[1]-collector.wallCoreFaces.court[0]-2*(q.settingMm+q.movementScreenMm)
 const ImaxSolid=maxX*maxY**3/12,maxDef=held?null:Math.max(...cases.flatMap(c=>c.masts.map(m=>abs(m.screen.free.topYmm))))
 const reqI=held?null:section.IstrongMm4*maxDef/q.movementScreenMm
 const reqSolidY=held?null:(12*reqI/maxX)**(1/3),reqSolidX=held?null:12*reqI/maxY**3,reqCore=held?null:reqSolidY+2*(q.settingMm+q.movementScreenMm)
 const envelopeReentry={CWStrictTouchXmm:maxX,CWStrictTouchYmm:maxY,optimisticFullySolidWithinTouchIxMm4:ImaxSolid,optimisticFullySolidSwayMm:held?null:maxDef*section.IstrongMm4/ImaxSolid,requiredIxFor3MmMm4:reqI,requiredFullySolidDepthAtMaxXTouchMm:reqSolidY,requiredFullySolidWidthAtMaxYTouchMm:reqSolidX,requiredWallCoreAtMaxXTouchMm:reqCore,existingCoreDepthMm:collector.wallCoreFaces.court[1]-collector.wallCoreFaces.court[0],minimumAddedCoreDepthMm:held?null:reqCore-(collector.wallCoreFaces.court[1]-collector.wallCoreFaces.court[0]),requiredHeaderYWidthMm:held?null:reqSolidY+2*(q.shopRelativeMm+q.weldToeMm),existingHeaderYWidthMm:2*q.roof.headerHalfWidthYMm,existingUCFlangeYWidthMm:collector.portalSection.widthMm,
   note:'At exact touch no assembly reserve. Required solid rectangle dimensions are optimistic necessary bounds to carry these signed controls without independent top restraint, NOT recommended stock. Must widen wall/core, header and UC positive bearing, recompile arch/floor/HAD/MAT/RWT and all added gravity. Translation-only guide needs finite independent fixing and separate rotational support.'}
 const matchedNative=!held&&nativeBasisMatches
 const nativeTerminal=matchedNative?{sourceIdentity:native.sourceIdentity,seatCuts:native.seats,p1:native.p1,scope:'Fresh baseline native terminal cuts G/Q and ULS only, not full pad loads. Revised joined repartition in G121 is a different gravity parcel ledger, so these cuts are retained as concurrent provenance and NOT numerically added again to normalized signed controls.'}:null
 const receipts={nativeStock:candidate.receipts.plateStock,mastSeat:candidate.receipts.mastSeat,materialReentry:candidate.receipts.materialReentry,header:loadedDigest(header),lowerGeometry:loadedDigest(geometry),brace:loadedDigest(brace),signedElastic:held?null:loadedDigest([cases,envelopeReentry]),nativeTerminal:matchedNative?loadedDigest(nativeTerminal):null,inheritedGravity:nativeBasisMatches?candidate.receipts.inheritedGravity:null,inheritedUnrelated:candidate.receipts.inheritedUnrelated}
 return {schema:'str-court-east-collector-loaded/1',sourceIdentity:loadedDigest(source),choice,collectorChoice:q,section:{dimensionsMm:section.dimensionsMm,IstrongMm4:section.IstrongMm4,IweakMm4:section.IweakMm4,illustrativeTorsionConstantMm4:section.illustrativeTorsionConstantMm4,steelEMpa:source.settings.steelEMpa,shearModulusMpa:source.settings.shearModulusMpa,actualMaterialGradeAvailable:false},header,lowerGeometry:geometry,brace,envelopeReentry,cases,nativeTerminal,receipts,previousEvidence:previous?Object.entries(previous).map(([k,v])=>({stage:k,state:v!==null&&receipts[k]===v?'retained':'withdrawn'})):[],
  signedControlsHeld:held,heldReason,actionScope:'Inherited joined gravity and exact simultaneous +/-1 kN/m² roof normal-pressure comparison with same grid controls and re-applied added diaphragm own mass. No actual site wind, compatible mast/anchor force or foundation resistance.',
  conclusion:'REJECT free-head 44×90×6 mast and unchanged lower receiver as load/renewal arrangement. Preserve finite +130 collector/header geometry as held comparison only. Independent positive lateral AND rotational support or deliberate full force-path change required; the direct longitudinal brace does not fit actual wall cores. Proposed two anchor rows expose exact setting/stiffener/tool and foundation continuity holds. Neither pad friction, masonry tension nor single X7880 rod carries missing shear/roll by assumption.',physicalAcceptance:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const result=JSON.stringify(compileCollectorLoaded(),null,2)+'\n',out=new URL('court-east-collector-loaded-replay.json',import.meta.url);if(process.argv.includes('--write'))writeFileSync(out,result);else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),result,'Stale collector loaded replay');else process.stdout.write(result)}
