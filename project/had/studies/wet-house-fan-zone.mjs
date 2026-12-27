// Independent dedicated territory comparison for the retained Utility extract.
// All geometry is reference only. No existing wet operation or fan is removed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
import {derivePlantReleaseProfiles} from './plant-release-profiles.mjs'
import {pathSeparation,segmentBodyDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const pins={
 'project/had/studies/wet-south-result.json':'bf82dfa1b8c337a301ca5b6fab294ed48a02b498',
 'project/had/studies/plant-release-route.json':'3f26fdd31187298c86c5a4e63e1c167afbdb6f27',
 'project/had/studies/plant-release-profiles.mjs':'6c140a8bb44a2ca8e36e6fd4f87303ddf2779e6a',
 'project/mat/studies/plant-threshold.json':'58c0c78aa8985d4299c8d8b8750e55c98a129de2',
 'project/had/studies/selected-service-interfaces.mjs':'712065e8dfefc0c2d357e232ca17bbed5a376ea2',
 'project/had/studies/utility-wide-capture.mjs':'6d5550e414d68a5b2e7189b5e1517689c3ee1614',
}
const f=v=>+v.toFixed(6),min=a=>Math.min(...a),max=a=>Math.max(...a),eps=1e-7
const root=new URL('../../../',import.meta.url),hex=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const box4=a=>[a[0],a[1],a[3],a[4]]
const rect=(id,p)=>({id,p})
const segments=(id,path,r)=>path.slice(1).map((b,i)=>{const a=path[i];return rect(`${id}/${i+1}`,[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r])})
const gap=(a,b)=>Math.max(b[0]-a[0]-a[2],a[0]-b[0]-b[2],b[1]-a[1]-a[3],a[1]-b[1]-b[3])
const wallGap=(a,b)=>min([a[0]-b[0],a[1]-b[1],b[0]+b[2]-a[0]-a[2],b[1]+b[3]-a[1]-a[3]])
const rectUnion=(a,b)=>{const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]);return [x,y,Math.max(a[0]+a[2],b[0]+b[2])-x,Math.max(a[1]+a[3],b[1]+b[3])-y]}
function rotate(p,quarter){let [x,y]=p;for(let i=0;i<quarter;i++)[x,y]=[-y,x];return [x,y]}
const corners=p=>[[p[0],p[1]],[p[0]+p[2],p[1]],[p[0]+p[2],p[1]+p[3]],[p[0],p[1]+p[3]]]
const relative=(p,b)=>([p[0]-b[0],p[1]-b[1],p[2],p[3]])
function rotatedRect(p,q){const a=corners(p).map(v=>rotate(v,q)),x=min(a.map(v=>v[0])),y=min(a.map(v=>v[1]));return [x,y,max(a.map(v=>v[0]))-x,max(a.map(v=>v[1]))-y]}
const translated=(p,c)=>[p[0]+c[0],p[1]+c[1],p[2],p[3]]
const sorted=a=>[...new Set(a)].sort((a,b)=>a-b)
const candidates=a=>a.flatMap((x,i)=>i<a.length-1?[x,(x+a[i+1])/2]:[x])
const within=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const wetHouseFanZoneSettings={settingEach:10,targetReserve:15,
 actual:{fanProductAndSuctionPort:null,ductSectionAndBendFittings:null,masonryAndClassifiedClosure:null,actualIndependentSupport:null,
  actualCapturedRenewal:null,fanPressureFlowAndAcoustics:null,actualPlatformInstallation:null,retainedServiceCutover:null,actualDrainAndWeatherDischarge:null}}
function readBound(){
 const files={};for(const [path,b] of Object.entries(pins)){const bytes=readFileSync(new URL(path,root));assert.equal(hex(bytes),b,`Fan-zone source drift: ${path}`);if(path.endsWith('.json'))files[path]=JSON.parse(bytes)}
 const source=readWetSouthEntrySources(),old=files['project/had/studies/wet-south-result.json'],release=files['project/had/studies/plant-release-route.json'],threshold=files['project/mat/studies/plant-threshold.json']
 assert.deepEqual(old.entrySource,source.source);assert.equal(old.inside.allRepresentedInstalledMarginsMeet15,true);assert.equal(old.inside.allRepresentedRetainedOperationMarginsMeet15,false)
 assert.equal(old.inside.operations.fanWorker.minimumMm,-62.025701);assert.equal(old.completeRouteProved,false)
 const geometry=source.wet.source.geometry,wall=id=>geometry.groundWalls.find(w=>w.id===id),left=wall('service-spine').finishedFaces[1],right=geometry.wallX[0],utilitySouth=source.utilityInlet.walls.innerFaceY,
  u=wall('utility-north').finishedFaces,p=wall('plant-intermediate-arch').finishedFaces,n=wall('plant-north').finishedFaces[0],fan=source.wet.source.retained.fan
 const goods=derivePlantReleaseProfiles({plant:source.occupied.plant,insideWestMm:left,insideSouthMm:p[1],openingHeightMm:threshold.opening.height})
 for(const k of ['cylinder','buffer']){assert.deepEqual(goods[k].pathMm,release[k].centrePath);assert.equal(goods[k].completeRadiusMm,release[k].completeRadiusMM);assert.equal(goods[k].maximumCompleteHeightMm,release[k].maximumTransportHeightMM)}
 return {source,old,geometry,wall,left,right,utilitySouth,u,p,n,fan,goods}
}
// Exact orthogonal territory feasibility: for a requested margin, partition
// centre X by every forbidden rectangle edge, then its Y by active edges.
// The continuous arrangement of the rectangular reservations is exhausted;
// these are intentionally conservative plan allocations, not all 3-D poses.
function place(region,shape,obstacles,margin){
 const w=Math.max(0,margin),x0=region[0]-shape[0]+w,x1=region[0]+region[2]-shape[0]-shape[2]-w,y0=region[1]-shape[1]+w,y1=region[1]+region[3]-shape[1]-shape[3]-w
 if(x0>x1||y0>y1)return null
 const F=obstacles.map(({p})=>[p[0]-shape[0]-shape[2]-margin,p[1]-shape[1]-shape[3]-margin,p[0]+p[2]-shape[0]+margin,p[1]+p[3]-shape[1]+margin]).filter(a=>a[0]<a[2]&&a[1]<a[3]&&a[2]>=x0&&a[0]<=x1&&a[3]>=y0&&a[1]<=y1)
 const xs=candidates(sorted([x0,x1,...F.flatMap(a=>[within(a[0],x0,x1),within(a[2],x0,x1)])]))
 for(const x of xs){const active=F.filter(a=>x>a[0]+eps&&x<a[2]-eps),ys=candidates(sorted([y0,y1,...active.flatMap(a=>[within(a[1],y0,y1),within(a[3],y0,y1)])]));for(const y of ys){
  if(active.some(a=>y>a[1]+eps&&y<a[3]-eps))continue
  const t=translated(shape,[x,y]);if(wallGap(t,region)+eps>=w&&obstacles.every(a=>gap(t,a.p)+eps>=margin))return [x,y]
 }}return null
}
function optimise(region,shape,obstacles,rawRequired){
 const atRequired=place(region,shape,obstacles,rawRequired),atZero=place(region,shape,obstacles,0)
 let lo=-Math.max(...shape.slice(2),...obstacles.flatMap(v=>v.p.slice(2))),hi=Math.min(region[2],region[3]),best=place(region,shape,obstacles,lo)
 if(!best)return {roomCannotContainWholeShape:true,atRequired:null,atZero:null,best:null,bestRawMarginMm:null,limiting:[]}
 for(let i=0;i<34;i++){const mid=(lo+hi)/2,p=place(region,shape,obstacles,mid);if(p){lo=mid;best=p}else hi=mid}
 const territory=translated(shape,best),rows=obstacles.map(o=>({id:o.id,rawPlanGapMm:f(gap(territory,o.p))})).sort((a,b)=>a.rawPlanGapMm-b.rawPlanGapMm)
 return {roomCannotContainWholeShape:false,atRequired,atZero,best,bestRawMarginMm:f(Math.min(wallGap(territory,region),...rows.map(r=>r.rawPlanGapMm))),wallRawMarginMm:f(wallGap(territory,region)),territory,limiting:rows.slice(0,6)}
}
function routeLowerBound(start,end,crossings,fall){
 // Centreline through both faces at each existing aperture. This does not
 // assume a bend, actual fitted frame, wall cut or full raised duct module.
 const xy=[start.slice(0,2),...crossings.flatMap(c=>[[c.x,c.faces[1]],[c.x,c.faces[0]]]),end.slice(0,2)]
 const remaining=xy.map((_,i)=>xy.slice(i+1).reduce((sum,p,j)=>sum+Math.hypot(p[0]-xy[i+j][0],p[1]-xy[i+j][1]),0))
 const points=xy.map(([x,y],i)=>[x,y,i===0?start[2]:end[2]+fall*remaining[i]])
 return {points,minimumStartZMm:f(end[2]+fall*remaining[0]),startReserveMm:f(start[2]-end[2]-fall*remaining[0]),lengthMm:f(points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...p.map((v,j)=>v-points[i][j])),0))}
}
export function compareWetHouseFanZone(s=wetHouseFanZoneSettings){
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetHouseFanZoneSettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Actual fan-zone evidence cannot be invented')
 assert.equal(s.settingEach,10);assert.equal(s.targetReserve,15)
 const b=readBound(),{source,old,geometry,left,right,utilitySouth,u,p,n,fan,goods}=b,rawRequired=2*s.settingEach+s.targetReserve,body=fan.selectedRoute.maintenance.body,platform=fan.selectedRoute.maintenance.platform
 assert.deepEqual(platform.slice(2),[650,650]);assert.deepEqual(body,[platform[0]+325,platform[1]+325]);assert.deepEqual(fan.podPlan.slice(2),[650,500]);assert.equal(fan.workerEquipmentRequirement.maximumHeadTopLocal,2750)
 const rr=old.inside.routes,wetPlans=rr.flatMap(r=>segments(`G110/${r.id}`,r.vertices,r.radius+r.sagitta)),nativeTrunk=geometry.retainedTrunk,
  trunkPlans=segments('retained-MAT-trunk',nativeTrunk.path,nativeTrunk.ordinaryBand[0]/2),coldPlans=source.underSill.branches.flatMap(c=>segments(`independent-cold/${c.id}`,c.coordinates,source.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+s.settingEach))
 const op=geometry.plantReferenceDoor,operator=segments('retained-ordinary-operator',op.operatorCentrePath,op.retainedBodyRadius),h=source.occupied.utility,plant=source.occupied.plant
 const utility=[...['washerReservation','washerFirstRest','sink','rearServiceChase','valveBay','electricalStation','electricalWorkingField','PVinverter','PVworkingField'].map(k=>rect(`retained-utility/${k}`,h[k])),
  ...old.inside.utilityRemoval.stages.map(t=>rect(`retained-620/${t.id}`,box4(t.box))),rect('retained-620/first-rest-stand',box4(old.inside.utilityRemoval.stand)),rect('retained-utility-emitter',source.material.heat.emitterSchedule.find(e=>e.id==='utility-E').completePlanWithValvesAndBrackets)]
 const plantFixed=[rect('cylinder-station',plant.cylinder.station),rect('cylinder-working',plant.cylinder.workingEast),rect('buffer-station',plant.primaryBuffer.station),rect('hydraulic-controls',plant.controlsHydraulics),rect('riser',plant.riserGross),rect('plant-emitter',source.material.heat.emitterSchedule.find(e=>e.id==='plant-N').completePlanWithValvesAndBrackets)]
 const cargo=['cylinder','buffer'].flatMap(k=>segments(`native-${k}-release`,goods[k].pathMm,goods[k].completeRadiusMm))
 const obstacles=[...wetPlans,...trunkPlans,...coldPlans,...operator,...utility,...plantFixed,...cargo,rect('retained-plant-leaf',op.fullyOpenEastLeaf)]
 const regions=[{id:'utility',region:[left,utilitySouth,right-left,u[0]-utilitySouth],crossings:[]},{id:'lobby',region:[left,u[1],right-left,p[0]-u[1]],crossings:[b.wall('utility-north')]},{id:'plant',region:[left,p[1],right-left,n-p[1]],crossings:[b.wall('plant-intermediate-arch'),b.wall('utility-north')]}]
 const relativePlatform=relative(platform,body),relativePod=relative(fan.podPlan,body),mainR=fan.selectedRoute.maximumCollarOD/2+20,drainR=fan.ceilingTrapDrainPort.maximumDrainOD/2,
  outlet=fan.path.at(-1),drainOutlet=fan.ceilingTrapDrainPort.path.at(-1),fall=fan.selectedRoute.minimumOutwardGradient,bodyZ=[700,fan.workerEquipmentRequirement.maximumHeadTopLocal]
 const minimumFullWidth=min([0,1,2,3].map(q=>rectUnion(rotatedRect(relativePlatform,q),rotatedRect(relativePod,q))[2]))
 const compareDuct=(id,pts,r)=>rr.map(q=>({id:q.id,reserveMm:f(pathSeparation(pts,q.points)-r-q.radius-q.sagitta-s.settingEach)}))
 const result=regions.map(({id,region,crossings})=>{
  const orientations=[0,1,2,3].map(q=>{const relPlatform=rotatedRect(relativePlatform,q),relPod=rotatedRect(relativePod,q),shape=rectUnion(relPlatform,relPod),full=optimise(region,shape,obstacles,rawRequired),platformOnly=optimise(region,relPlatform,obstacles,rawRequired);return {quarterTurns:q,shape,relPlatform,relPod,full,platformOnly}})
  const chosen=orientations.reduce((a,c)=>(c.full.bestRawMarginMm??-Infinity)>(a.full.bestRawMarginMm??-Infinity)?c:a),centre=chosen.full.atRequired??chosen.full.best
  if(!centre)return {id,region,orientations,chosen,trial:null,qualified:false}
  const pod=translated(chosen.relPod,centre),platformPlan=translated(chosen.relPlatform,centre),movePoint=point=>{const q=rotate([point[0]-body[0],point[1]-body[1]],chosen.quarterTurns);return [q[0]+centre[0],q[1]+centre[1],point[2]]},start=movePoint(fan.path[0]),drainStart=movePoint(fan.ceilingTrapDrainPort.path[0])
  const rawCrossings=crossings.map(w=>({id:w.id,rawX:w.holes[0],faces:w.finishedFaces,x:(w.holes[0][0]+w.holes[0][1])/2}))
  const main=routeLowerBound(start,outlet,rawCrossings,fall),drain=routeLowerBound(drainStart,drainOutlet,rawCrossings.map(o=>({...o,x:o.x+200})),fall)
  const mainAgainstWet=compareDuct('exhaust',main.points,mainR),drainAgainstWet=compareDuct('condensate',drain.points,drainR)
  const workerAgainstWet=rr.map(r=>({id:r.id,reserveMm:f(min(r.points.slice(1).map((v,i)=>segmentBodyDistance(r.points[i],v,centre,bodyZ,300)))-r.radius-r.sagitta-s.settingEach)}))
  const centreLine=[[centre[0],centre[1],0],[centre[0],centre[1],0]]
  const workerAgainstNativeCargo=['cylinder','buffer'].map(k=>({id:k,reserveMm:f(pathSeparation(centreLine,goods[k].pathMm.map(v=>[...v,0]))-300-goods[k].completeRadiusMm-2*s.settingEach),sourceProfile:goods[k].id,rowsOverlapInHeight:true,actualWorkerAndLoad:null}))
  const workerAgainstOperatorPlanMm=f(pathSeparation(centreLine,op.operatorCentrePath.map(v=>[...v,0]))-300-op.retainedBodyRadius-2*s.settingEach)
  const podAgainstWet=rr.map(r=>({id:r.id,reserveMm:f(tubeBoxGap(r.points,[pod[0],pod[1],fan.podZ[0],pod[2],pod[3],fan.podZ[1]-fan.podZ[0]],r.radius+r.sagitta)-s.settingEach)}))
  const wallCrossings=rawCrossings.map((w,i)=>{const a=main.points[1+2*i],z=a[2],drainP=drain.points[1+2*i];return {id:w.id,rawX:w.rawX,finishedY:w.faces,comparisonMainCentreAtNorth:a,comparisonDrainCentreAtNorth:drainP,
   rawMainJambReserveMm:f(Math.min(a[0]-w.rawX[0],w.rawX[1]-a[0])-mainR-s.settingEach),
   minimumMainClearHeaderMm:f(z+mainR+s.settingEach+s.targetReserve),belowSpringWithFinishReserveMm:f(source.selectedHouse.model.internalArchControls.spring-source.selectedHouse.model.internalArchControls.actualRadialFinish-z-mainR-s.settingEach),
   actualFittedHeaderDoorAndIndependentDuctSupport:null}})
  const fanPressure=fan.selectedRoute.operatingModes.map(o=>{const velocity=(o.flowLps/1000)/(Math.PI*(fan.selectedRoute.clearDuctMM/1000)**2/4),ductPa=.6*velocity**2*(fan.selectedRoute.sumKMaximum+.025*(main.lengthMm/1000)/(fan.selectedRoute.clearDuctMM/1000));return {flowLps:o.flowLps,unchangedKComparisonPa:f(ductPa),oldRoomDepressionPa:o.roomDepressionPa,chartReserveReusingOldRoomAndKPa:f(o.chartComparisonPa-ductPa-o.roomDepressionPa-fan.selectedRoute.secondaryFrontPa),actualNewKAndSuctionPa:null}})
  return {id,region,orientations,chosen,trial:{centre,pod,platformPlan,main,drain,mainAgainstWet,drainAgainstWet,workerAgainstWet,podAgainstWet,wallCrossings,workerAgainstNativeCargo,workerAgainstOperatorPlanMm,
    minimumWorkerAgainstWetMm:min(workerAgainstWet.map(v=>v.reserveMm)),minimumPodAgainstWetMm:min(podAgainstWet.map(v=>v.reserveMm)),minimumMainAgainstWetMm:min(mainAgainstWet.map(v=>v.reserveMm)),minimumDrainAgainstWetMm:min(drainAgainstWet.map(v=>v.reserveMm)),mainDrainReserveMm:f(pathSeparation(main.points,drain.points)-mainR-drainR-2*s.settingEach),
    extraSuction:{requiredIfSeparateFromServedUtility:id!=='utility',minimumPlanDistanceFromOldPodOutletMm:f(Math.hypot(start[0]-fan.path[0][0],start[1]-fan.path[0][1])),actualUtilityIntakeAndFanSuctionPort:null,actualSuctionPressureAndFireBoundary:null},fanPressure,
    moduleRenewal:{sourceMaximumStraightSplitMm:fan.selectedRoute.splitLengthsMaximumMM,sourceCompleteCollarODMm:fan.selectedRoute.maximumCollarOD,actualModuleDimensionsAndRelease:null,actualDriveIndependentSupportAndFirstRest:null},
    scope:'Only separated territory candidate plus optimistic segmented centreline to the two exact unchanged Utility outlets. It is not a fitted duct/condensate, or qualified suction, fan maintenance or renewal.'},qualified:false}
 })
 return {schema:'had-wet-house-fan-zone/1',sourceBlobs:{...pins,...Object.fromEntries(Object.values(source.source).map(v=>[v.path,v.blob]))},oldG110:{blob:pins['project/had/studies/wet-south-result.json'],fanWorkerMinimumMm:old.inside.operations.fanWorker.minimumMm,completeRouteProved:false},
  sourceFan:{podPlan:fan.podPlan,podZ:fan.podZ,platform,body,bodyZ,mainPath:fan.path,drainPath:fan.ceilingTrapDrainPort.path,mainRadiusWithSupportMm:mainR,drainRadiusMm:drainR,actualOutsideOutletsUnchanged:true},
  roomGeometry:regions.map(r=>({id:r.id,region:r.region})),lobbyIndependentEastStrip:{rawWidthMm:f(right-op.operatorCentrePath.at(-1)[0]-op.retainedBodyRadius),fullShapeMinimumWidthMm:minimumFullWidth,
   requiredWidthMm:minimumFullWidth+2*rawRequired,widthSurplusMm:f(right-op.operatorCentrePath.at(-1)[0]-op.retainedBodyRadius-minimumFullWidth-2*rawRequired),scope:'East-only dedicated strip beside retained operator sweep, not all possible route states.'},strictSeparatedTerritoryRawMarginMm:rawRequired,obstacles,result,
  standaloneDedicatedTerritoryExistsOnRepresentedPlan:result.some(r=>r.orientations.some(o=>o.full.atRequired!==null)),
  newOutsideOutlet:{actualNewOpening:null,actualReceivingAndRWT:null,selected:false},retiringOldPlant:{actualCompleteCutover:null,cargoAndSafetyReservationsWithdrawn:false},
  actual:s.actual,completeRouteProved:false,adoptedHouse:false,physicalAcceptance:false,siteAcceptance:false}
}
