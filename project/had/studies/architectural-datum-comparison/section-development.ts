import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {ringRoofHeightAtDistance} from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
// @ts-expect-error Native JavaScript study exports no declaration; execute its actual function.
import { headMaintenance } from '../service-head-maintenance.mjs'
import type {Aperture,Wall} from './source.js'
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const read=(path:string)=>JSON.parse(readFileSync(new URL(path,new URL('../../../../',import.meta.url)),'utf8'))
const rcFiles=['joined-rc-floor-proof','continuous-rc-portal-proof','north-portal-receiving-proof','continuous-rc-closed-links-proof','vertical-rc-floor-proof','monolithic-rc-native96-proof'].map(x=>'project/str/studies/'+x+'.json')
type Levels={ground:number;groundCeiling:number;first:number;upperCeiling:number}
const round=(x:number)=>Math.round(x*1000)/1000
export function developSection(model:any,L:Levels,upper:Aperture[],walls:Wall[],roof:Parameters<typeof ringRoofHeightAtDistance>[0]){
 const g=spawnSync('python3',['-B',fileURLToPath(new URL('./rc-guard.py',import.meta.url))],{cwd:root,encoding:'utf8'})
 if(g.status!==0)throw Error('Actual RC guard could not be replayed: '+g.stderr)
 const guard=JSON.parse(g.stdout) as {original:number[],baselineGuard:string,trials:{first:number,slab:number[],refusal:string}[],identities:Record<string,string>}
 const [joined,portal,receiving,cage,vertical,mono]=rcFiles.map(read)
 const f=model.sections.firstFloorRC,depth=f.top-f.bottom,finish=model.sections.firstFFL-f.top
 const wrap=['insulation','railLathTerritory','mineralProtection'].reduce((a,k)=>a+model.sections.loggiaSoffit[k],0)
 const bottom=L.first-finish-depth,top=L.first-finish,soffit=bottom-wrap
 const ringCrown=model.insulatedPortal.rawCrown+model.insulatedPortal.ring,minimum=ringCrown+25+wrap+depth+finish
 const purlin=model.roofDevelopment.purlinLowest,stack=model.roofDevelopment.protectedCeiling.total,stackTop=L.upperCeiling+stack
 const closureMax=purlin-stack-(L.upperCeiling-L.first),wallUnderside=ringRoofHeightAtDistance(roof,0)-roof.buildDepth,roomEdge=ringRoofHeightAtDistance(roof,model.envelope)-roof.buildDepth
 const sw=model.stairGuard,t=sw.treadGeometry,landing=L.first/2,rise=L.first/t.risers
 const stairWindow=model.archOpeningRegister.GROUND.find((a:any)=>a.id==='west-window-2')
 const match:Record<string,string>={'bed2-S':'south-window-1','bed3-S':'south-window-3','bed4-N':'north-window-1','principal-N':'north-window-4','rear-W':'west-window-3','family-E':'east-window-1'}
 const radiator=model.architecturalServices.emitters.filter((e:any)=>match[e.id]).map((e:any)=>{
   const a=upper.find(a=>a.id==='FIRST-'+match[e.id])!
   const [x,y,w,h]=e.completePlanWithValvesAndBrackets
   const [lo,hi]=a.host.endsWith('north')||a.host.endsWith('south')?[x,x+w]:[y,y+h]
   const overlap=Math.max(0,Math.min(hi,a.u+a.width/2)-Math.max(lo,a.u-a.width/2))
   const thickness=e.renewal.maximumCompleteCillThickness??50,lift=e.renewal.requiredLift??50,post=e.renewal.cillReserveAfterLift??50
   const underside=a.sill-thickness,bodyTop=L.first+e.topLocal
   return {id:e.id,room:e.room,aperture:a.id,plan:e.completePlanWithValvesAndBrackets,overlap,sill:a.sill,underside,bodyBottom:L.first+e.bottomLocal,bodyTop,lift,post,
    installedGap:underside-bodyTop,liftGap:underside-bodyTop-lift,renewalGap:underside-bodyTop-lift-post,neededSill:bodyTop+lift+post+thickness,renewal:e.renewal}
 })
 if(radiator.length!==6||radiator.some((r:any)=>r.overlap<=0))throw Error('Changed under-sill emitter correspondence')
 const mat=read('project/mat/studies/whole-house-service-baseline.json'),trunks=mat.trunks.filter((r:any)=>r.id.startsWith('upper-'))
 const ground=mat.trunks.find((r:any)=>r.id==='ground-front-west'),upperBand=trunks[0].ordinaryBand as number[],axis=trunks[0].axisZ
 const watched=new Set(['FIRST/north-corridor-wall','FIRST/north-corridor-east-cap','FIRST/rear-split-east'])
 const crossings:any[]=[]
 for(const tr of trunks)for(let i=1;i<tr.selected3DProfile.length;i++){
  const a=tr.selected3DProfile[i-1],b=tr.selected3DProfile[i]
  if(a[2]!==b[2]||a[0]===b[0]&&a[1]===b[1])continue
  for(const wall of walls.filter(w=>watched.has(w.id))){
   const j=wall.axis==='x'?0:1,k=1-j,at=(wall.band[0]+wall.band[1])/2
   if(a[j]!==b[j]||a[k]===b[k]||at<Math.min(a[k],b[k])||at>Math.max(a[k],b[k])||a[j]<wall.lo||a[j]>wall.hi)continue
   const interval=[a[j]-tr.ordinaryBand[0]/2,a[j]+tr.ordinaryBand[0]/2]
   const hole=wall.holes.find(h=>Math.max(h[0],interval[0])<Math.min(h[1],interval[1]))
   const margin=hole?Math.min(interval[0]-hole[0],hole[1]-interval[1]):null
   crossings.push({trunk:tr.id,wall:wall.id,at,along:a[j],axisZ:a[2],interval,hole:hole??null,margin,solid:!hole||margin!<0})
  }
 }
 const parked=radiator.find((r:any)=>r.id==='principal-N').renewal.parkedBed as number[]
 const parkedClashes=walls.filter(w=>watched.has(w.id)).flatMap(w=>{
  const [px,py,pw,ph]=parked,j=w.axis==='x'?0:1
  const p0=j===0?px:py,p1=p0+(j===0?pw:ph),b0=j===0?py:px,b1=b0+(j===0?ph:pw)
  const width=Math.min(b1,w.band[1])-Math.max(b0,w.band[0]);if(width<=0)return []
  const cuts=[...new Set([w.lo,w.hi,...w.holes.flat()])].sort((a,b)=>a-b)
  return cuts.slice(0,-1).flatMap((lo,i)=>{const hi=cuts[i+1],m=(hi+lo)/2,along=Math.min(p1,hi)-Math.max(p0,lo)
   return along>0&&!w.holes.some(h=>m>h[0]&&m<h[1])?[{wall:w.id,along,across:width}]:[]})
 })
 const maintenance=(id:string,first:number,deck?:number)=>{
  const m=structuredClone(model),a=m.archOpeningRegister.FIRST.find((a:any)=>a.id===id)
  m.sections.firstFFL=first
  const h=structuredClone(a.serviceHead)
  if(deck!==undefined)h.roomAccess.deckZ=deck
  const r=headMaintenance(h,m)
  return {id,first,deck:r.roomDeckLocalZ,bodyGap:round(r.roomBodyToInstalledDuctMM),armGap:round(r.cartridges[0].roomRelease.armToInstalledDuctMinimumMM),stageRoofGap:r.stage.roofVerticalReserveMM}
 }
 const renewals=[maintenance('west-window-3',model.sections.firstFFL),...((L.first===3700?[900,754,753,750,729,728,725]:[900,754,753,750]).map(deck=>maintenance('west-window-3',L.first,deck))),maintenance('east-window-2',L.first)]
 const north=model.archOpeningRegister.FIRST.find((a:any)=>a.id==='north-window-0'),purge=north.selectedPurge
 const arch=upper.find(a=>a.id==='FIRST-north-window-0')!,riseArch=arch.head-arch.spring!,radius=((arch.width/2)**2+riseArch**2)/(2*riseArch)
 const radialFinish=model.internalArchControls.actualRadialFinish
 const finishedIntrados=arch.head-radius+Math.sqrt((radius-radialFinish)**2-purge.hingeHalfSpacingMM**2)
 const principal=upper.find(a=>a.id==='FIRST-east-window-3')!,bed=model.furnitureRequirements.principalBed
 const windowOperation={north:{id:north.id,angle:purge.openingAngleMinimumDegrees,radialFinish,finishedIntrados:round(finishedIntrados),translatedLeafTop:L.first+purge.operatingTierLocalZ[1],conflict:round(L.first+purge.operatingTierLocalZ[1]-finishedIntrados)},principal:{id:principal.id,sill:principal.sill,neededLeaf:L.first+bed.minCill,headHeight:bed.maxHeadHeight}}
 const access=read('project/had/studies/detached-pavilion-result.json').access
 const pavilion=read('project/had/studies/detached-pavilion-case.json').pavilion.body
 const near=access.walkway.outerBands[0],nearClear=access.walkway.clearBands[0],far=access.walkway.outerBands[2],farClear=access.walkway.clearBands[2]
 const walkway={frontShellGap:-(near[1]+near[3]),frontClearGap:-(nearClear[1]+nearClear[3]),frontJoinReserve:access.walkway.frontJoinReserve,endOuterGap:far[0]-pavilion[0]-pavilion[2],endClearGap:farClear[0]-pavilion[0]-pavilion[2],controlledApproach:access.controlledApproach,coveredFromThresholdProved:access.walkway.coveredFromThresholdProved}
 return {scope:'UNSELECTED GEOMETRIC RC SENSITIVITY — native floor, receiving, closure, service and renewal admission withheld',
  guard,rc:{depth,finish,wrap,bottom,top,soffit,ringCrown,ringGap:soffit-ringCrown,settingReserve:soffit-ringCrown-25,ceilingGap:soffit-L.groundCeiling,minimum,
   comparison3770RoofGap:purlin-(3770+2750+stack),maximumFflAtPurlin:closureMax,maximumFflFor25PurlinGap:closureMax-25,
   oldJoined:joined.physicalReceivingPathsAssembled,oldJoinedAccepted:joined.candidateAccepted,oldPortalComplete:portal.completeReceivingPaths,oldPortalUnresolved:portal.unresolvedReceivingPortCount,
   northComplete:receiving.completeFloorReceiverPaths,northPartial:receiving.finiteLowerRCSubpaths,oldMonolithicComplete:mono.completeReceivingPaths,oldMonolithicAccepted:mono.candidateAccepted,
   oldCageRejected:cage.completeCageFabricationGeometryRejected,oldVertical:Object.fromEntries(['completeReceivingPaths','unresolvedReceivingPortCount','missingGroundContactAreaMm2','principalWetReservationXYMm','northUpstandStrips','floorGravityAccepted','candidateAccepted','completeHouseProof'].map(k=>[k,vertical.baseline[k]])),lowerPaths:receiving.sourceGeometry,
   outerUpstandTop:bottom+joined.authoredNumericalCase.geometry.outerUpstandDepthMm,courtUpstandTop:bottom+joined.authoredNumericalCase.geometry.courtUpstandDepthMm},
  roof:{protected:model.protectedRoofClosureDomains.rectangles,stack,stackTop,purlin,purlinGap:round(purlin-stackTop),wallUnderside,wallStackGap:round(wallUnderside-stackTop),roomEdge,roomStackGap:round(roomEdge-stackTop),minStackInset:round((stackTop-wallUnderside)/Math.tan(roof.pitchDeg*Math.PI/180)),tieUnderside:model.roofDevelopment.tieBounds[0],archCrown:Math.max(...upper.map(x=>x.head))+215},
  stair:{...sw,treadGeometry:{...t,rise,pitchDegrees:Math.atan(rise/t.going)*180/Math.PI},landing,rawSill:stairWindow.sill,requiredSill:landing+25,sillDeficit:landing+25-stairWindow.sill,oldGuard:model.lowCillWindowGuard,carry:model.stairCarryVolume},
  mat:{groundAxis:ground.axisZ,groundTop:ground.axisZ+ground.ordinaryBand[1]/2,groundRcGap:bottom-(ground.axisZ+ground.ordinaryBand[1]/2),trunks:trunks.map((t:any)=>({id:t.id,axisZ:t.axisZ,band:t.ordinaryBand,path:t.selected3DProfile})),axis,upperBand,upperTop:axis+upperBand[1]/2,upperConflict:axis+upperBand[1]/2-L.upperCeiling,loweredAxis:L.upperCeiling-25-upperBand[1]/2,loweredBottom:L.upperCeiling-25-upperBand[1],aboveClosureCollision:stackTop+25+upperBand[1]-purlin,crossings},
  radiator,parked,parkedClashes,renewals,windowOperation,walkway,doors:model.protectedRoute.doors.filter((d:any)=>d.level==='GROUND'),
  extraSources:[...rcFiles,'project/had/studies/architectural-datum-comparison/rc-guard.py',...Object.keys(guard.identities)]}
}
