import {sha256SemanticFingerprint} from '../../core/identity.js'
import {segmentBoxDistance,segmentDistance} from '../../../project/had/studies/service-interface-geometry.mjs'
import type {inletSplitPlantBranch} from './inlet-split-plant-branch.js'

type Branch=ReturnType<typeof inletSplitPlantBranch>
type Point=readonly[number,number]
type Box=readonly[number,number,number,number,number,number]
type Vector=readonly[number,number,number]
/** A conditional local released-end screen. No field can promote a design trial
 * to a fitted article, safe method, pressure boundary or handling approval. */
export type PlantDisconnectInterface={id:string;stationRole:string;documentRef:string|null;
 socketFaceOffsetMm:Vector|null;withdrawalAxis:Vector|null;requiredWithdrawalMm:number|null;
 insertionDepthMm:number|null;releaseTranslationMm:Vector|null;releasedEndRadiusMm:number|null;toolSphereRadiusMm:number|null}
export type PlantDisconnectChoice={schema:'had-plant-disconnect-trial/1';qualification:'unqualified-design-trial';
 sourceGeometryDigest:string;interfaces:readonly PlantDisconnectInterface[]}
const tuple=(v:unknown):v is Vector=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n))
const exact=(v:unknown,fields:readonly string[])=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...fields].sort().join(',')
export function admitPlantDisconnectChoice(value:unknown):PlantDisconnectChoice{
 if(!exact(value,['schema','qualification','sourceGeometryDigest','interfaces']))throw Error('Complete versioned Plant disconnect trial required')
 const c=value as PlantDisconnectChoice,fields=['id','stationRole','documentRef','socketFaceOffsetMm','withdrawalAxis','requiredWithdrawalMm','insertionDepthMm','releaseTranslationMm','releasedEndRadiusMm','toolSphereRadiusMm']
 if(c.schema!=='had-plant-disconnect-trial/1'||c.qualification!=='unqualified-design-trial'||!/^[a-f0-9]{64}$/.test(c.sourceGeometryDigest)||!Array.isArray(c.interfaces)||!c.interfaces.length||new Set(c.interfaces.map(v=>v.id)).size!==c.interfaces.length||new Set(c.interfaces.map(v=>v.stationRole)).size!==c.interfaces.length
  ||c.interfaces.some(v=>!exact(v,fields)||!v.id||typeof v.id!=='string'||typeof v.stationRole!=='string'||!v.stationRole||(v.documentRef!==null&&(typeof v.documentRef!=='string'||!v.documentRef))
   ||[v.socketFaceOffsetMm,v.withdrawalAxis,v.releaseTranslationMm].some(p=>p!==null&&!tuple(p))
   ||[v.requiredWithdrawalMm,v.insertionDepthMm,v.releasedEndRadiusMm,v.toolSphereRadiusMm].some(n=>n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0))
   ||(v.withdrawalAxis!==null&&Math.abs(Math.hypot(...v.withdrawalAxis)-1)>1e-8)
   ||(v.releasedEndRadiusMm!==null&&v.releasedEndRadiusMm<=0)||(v.toolSphereRadiusMm!==null&&v.toolSphereRadiusMm<=0)))
  throw Error('Unsupported Plant disconnect trial geometry')
 return structuredClone(c)
}

/** Terminal directions of authored polylines. A straight union needs opposite
 * away tangents. This can reject that direct arrangement, but cannot establish
 * a fitting bore axis, socket face, drainability or actual disconnection. */
export function reviewPlantInterfaceTopology(stations:readonly {role:string;localPointMm:readonly number[]}[],paths:readonly {id:string;points:readonly(readonly number[])[]}[]){
 const same=(a:readonly number[],b:readonly number[])=>a.length===3&&b.length===3&&a.every((v,k)=>Math.abs(v-b[k])<1e-7)
 return stations.map(station=>{
  const incident=paths.flatMap(path=>{if(path.points.length<2)return[];return ([['start',path.points[0],path.points[1]],['end',path.points.at(-1)!,path.points.at(-2)!]] as const).flatMap(([endpoint,point,next])=>{
   if(!same(point,station.localPointMm))return[]
   const delta=next.map((v,k)=>v-point[k]),length=Math.hypot(...delta)
   if(!Number.isFinite(length)||length<=0)return[]
   return[{pathId:path.id,endpoint,awayUnitVector:delta.map(v=>v/length)}]
  })}),dot=incident.length===2?incident[0].awayUnitVector.reduce((n,v,k)=>n+v*incident[1].awayUnitVector[k],0):null,
   crossNorm=incident.length===2?Math.hypot(...[0,1,2].map(k=>incident[0].awayUnitVector[(k+1)%3]*incident[1].awayUnitVector[(k+2)%3]-incident[0].awayUnitVector[(k+2)%3]*incident[1].awayUnitVector[(k+1)%3])):null,
   includedAngleDeg=dot===null||crossNorm===null?null:Math.atan2(crossNorm,dot)*180/Math.PI,
   changeInDirectionDeg=includedAngleDeg===null?null:180-includedAngleDeg
  return{stationRole:station.role,topologyPointLocalMm:station.localPointMm,incidentEndpointTangents:incident,includedAngleDeg,changeInDirectionDeg,
   directStraightUnionGeometry:changeInDirectionDeg===null?'UNASSESSED':changeInDirectionDeg>1e-6?'INCOMPATIBLE':'NECESSARY_COAXIAL_CONDITION_ONLY',
   basis:'Authored terminal-segment directions; not manufacturer socket faces or fitting bore axes.',actualInterfaceQualified:false}
 })
}

/** Shared branch stations are topology. Only an explicitly authored offset can
 * locate a trial face; insertion depth is deliberately never used as retreat. */
function reviewDisconnects(branch:Branch,objects:readonly{id:string;boxMm:Box}[],buffer:{centreMm:Point;completeDiameterMm:number;maxRetainedHeightMm?:number},choice?:PlantDisconnectChoice){
 if(choice)choice=admitPlantDisconnectChoice(choice)
 const sourceGeometryDigest=sha256SemanticFingerprint({branch:branch.resolvedInput,retainedBuffer:{centreMm:buffer.centreMm,completeDiameterMm:buffer.completeDiameterMm,maxRetainedHeightMm:buffer.maxRetainedHeightMm??branch.resolvedInput.ceilingMm}}),stations=branch.incidentStations.stations
 if(choice&&choice.sourceGeometryDigest!==sourceGeometryDigest)throw Error('Stale Plant disconnect trial geometry binding')
 if(choice?.interfaces.some(v=>!stations.some(s=>s.role===v.stationRole)))throw Error('Missing source Plant disconnect station')
 const trials=new Map(choice?.interfaces.map(v=>[v.stationRole,v])??[]),setting=branch.resolvedInput.envelope.settingsEachMm
 // The station allocation is not a physical 650 mm square. Retain the
 // source-bound complete circular buffer, with its full retained height.
 const bufferCheck=(a:Vector,b:Vector,radius:number)=>{
  const top=buffer.maxRetainedHeightMm??branch.resolvedInput.ceilingMm,margin=radius+setting
  if(Math.max(a[2],b[2])+margin<0||Math.min(a[2],b[2])-margin>top)return []
  return [{objectId:'actual-retained-buffer-complete-circle',clearanceAfterSettingMm:segmentDistance([a[0],a[1],0],[b[0],b[1],0],[buffer.centreMm[0],buffer.centreMm[1],0],[buffer.centreMm[0],buffer.centreMm[1],0])-buffer.completeDiameterMm/2-margin}]
 }
 const verticalBoundaries=(a:Vector,b:Vector,radius:number)=>[
  {objectId:'room-floor',clearanceAfterSettingMm:Math.min(a[2],b[2])-radius-setting},
  {objectId:'room-ceiling',clearanceAfterSettingMm:branch.resolvedInput.ceilingMm-Math.max(a[2],b[2])-radius-setting}]
 const interfaces=stations.map(station=>{
  const v=trials.get(station.role),face=v?.socketFaceOffsetMm?.map((n,k)=>n+station.localPointMm[k]) as unknown as Vector|undefined,
   end=face&&v?.releaseTranslationMm?.map((n,k)=>n+face[k]) as unknown as Vector|undefined,
   withdrawal=face&&v?.withdrawalAxis&&v?.releaseTranslationMm?v.releaseTranslationMm.reduce((n,p,k)=>n+p*v.withdrawalAxis![k],0):null,
   lateral=v?.withdrawalAxis&&v?.releaseTranslationMm&&withdrawal!==null?Math.hypot(...v.releaseTranslationMm.map((n,k)=>n-withdrawal*v.withdrawalAxis![k])):null,
   reserve=withdrawal!==null&&v?.requiredWithdrawalMm!==null&&v?.requiredWithdrawalMm!==undefined?withdrawal-v.requiredWithdrawalMm:null,
   endChecks=face&&end&&v?.releasedEndRadiusMm!==null&&v?.releasedEndRadiusMm!==undefined?[...objects.map(o=>({objectId:o.id,clearanceAfterSettingMm:segmentBoxDistance(face,end,o.boxMm)-v.releasedEndRadiusMm!-setting})),...bufferCheck(face,end,v.releasedEndRadiusMm),...verticalBoundaries(face,end,v.releasedEndRadiusMm)]:null,
   toolChecks=face&&v?.toolSphereRadiusMm!==null&&v?.toolSphereRadiusMm!==undefined?[...objects.map(o=>({objectId:o.id,clearanceAfterSettingMm:segmentBoxDistance(face,face,o.boxMm)-v.toolSphereRadiusMm!-setting})),...bufferCheck(face,face,v.toolSphereRadiusMm),...verticalBoundaries(face,face,v.toolSphereRadiusMm)]:null,
   unknown=[...(!v?.documentRef?['dimension-source']:[]),...(!face?['socket-face-location']:[]),...(!v?.withdrawalAxis?['withdrawal-axis']:[]),...(v?.requiredWithdrawalMm===null||v?.requiredWithdrawalMm===undefined?['independent-withdrawal-dimension']:[]),...(!end?['release-translation']:[]),...(!endChecks?['released-end-envelope']:[]),...(!toolChecks?['tool-sphere-envelope']:[])],
   failures=[...(reserve!==null&&reserve<0?['insufficient-withdrawal-travel']:[]),...(lateral!==null&&lateral>1e-7?['non-axial-initial-withdrawal']:[]),...endChecks?.filter(v=>v.clearanceAfterSettingMm<0).map(v=>'released-end/'+v.objectId)??[],...toolChecks?.filter(v=>v.clearanceAfterSettingMm<0).map(v=>'tool-sphere/'+v.objectId)??[]]
  return{id:v?.id??station.id,stationRole:station.role,topologyPointLocalMm:station.localPointMm,stationKind:station.kind,
   documentRef:v?.documentRef??null,socketFaceLocalMm:face??null,withdrawalAxis:v?.withdrawalAxis??null,requiredWithdrawalMm:v?.requiredWithdrawalMm??null,
   insertionDepthMm:v?.insertionDepthMm??null,insertionDepthUsedAsWithdrawal:false,releaseTranslationMm:v?.releaseTranslationMm??null,
   projectedWithdrawalMm:withdrawal,withdrawalTravelReserveMm:reserve,lateralInitialWithdrawalMm:lateral,endChecks,toolChecks,unknown,failures,
   state:failures.length?'REJECT':unknown.length?'UNASSESSED':'NECESSARY_LOCAL_SCREENS_ONLY',physicalInterfaceQualified:false}
 })
 return{schema:'had-plant-disconnect-review/1',sourceGeometryDigest,qualification:'unqualified-design-trial',interfaces,topologyAudit:reviewPlantInterfaceTopology(stations,branch.paths),
  geometryRejected:interfaces.some(v=>v.failures.length),actualHardwareQualified:false,actualDrainageAssessed:false,humanHandlingAssessed:false,
  retainedBufferScreen:'Source-bound complete circular XY envelope with swept vertical-overlap filter; conservative when the release changes height.',
  scope:'Local released-end capsule and conservative tool sphere against retained represented room objects, floor and ceiling only. Does not represent complete detached part, mating fitting/counterhold tools, grip, operator or continuous support. No pipe flex or insertion-depth retreat credit.'}
}
// Conservative finite capsule/rectangle separation for an upright circular complete carrier.
// Reuse the shared segment primitive; no pose sampling or centreline-only fit.
function sweepGap(path:readonly Point[],radius:number,box:Box,height:number){
 if(box[2]>=height||box[2]+box[5]<=0)return null
 return Math.min(...path.slice(1).map((p,k)=>segmentBoxDistance([...path[k],0],[...p,0],[box[0],box[1],-1,box[3],box[4],2])))-radius
}

/** Necessary transport screens on the already compiled current branch. These do
 * not admit the goods reservation as a product, an operator route or a bearing. */
export function reviewPlantExchange(branch:Branch,installed:{buffer:{centreMm:Point;completeDiameterMm:number;article?:string;bodyDiameterMm?:number;bodyHeightMm?:number;maxRetainedHeightMm?:number;dryMassKg?:number};emitter:{boxMm:Box}},disconnectChoice?:PlantDisconnectChoice){
 const i=branch.resolvedInput,f=branch.fittedFrame,s=i.envelope.settingsEachMm,
  [west,south,width,depth]=i.roomPlanMm,east=west+width,north=south+depth,
  [jambSouth,jambNorth]=f.effectiveClearYMm,wallDepth=f.resolvedInput.wallOuterXMm-east,
  [dx,dy,dw,dh]=f.choice.externalWorkDeckPlanMm,guard=f.choice.deckGuardIntrusionMm,
  objects=[...i.obstacles.filter(o=>!['actual-radiator-renewal-reservation','actual-buffer-complete-station'].includes(o.id)),
   {id:'actual-installed-emitter',boxMm:installed.emitter.boxMm},
   {id:'finished-west-wall',boxMm:[west-width,south,0,width,depth,i.ceilingMm] as Box},
   {id:'finished-south-wall',boxMm:[west,south-depth,0,width,depth,i.ceilingMm] as Box},
   {id:'finished-north-wall',boxMm:[west,north,0,width,depth,i.ceilingMm] as Box},
   {id:'fitted-south-jamb',boxMm:[east,south,0,wallDepth,jambSouth-south,i.ceilingMm] as Box},
   {id:'fitted-north-jamb',boxMm:[east,jambNorth,0,wallDepth,north-jambNorth,i.ceilingMm] as Box}],
  loads=i.goods.map(g=>{
   const own=g.id==='actual-cylinder-full-profile'?'actual-vessel-home-conservative-box':'actual-buffer-complete-station',
    checks=objects.filter(o=>o.id!==own).flatMap(o=>{const raw=sweepGap(g.pathMm,g.completeRadiusMm,o.boxMm,g.maximumCompleteHeightMm);return raw===null?[]:[{objectId:o.id,clearanceAfterSettingMm:raw-s,requiredMm:25}]}),
    retainedBufferCheck=g.id==='actual-cylinder-full-profile'?{objectId:'actual-retained-buffer-complete-circle',clearanceAfterSettingMm:Math.min(...g.pathMm.slice(1).map((p,k)=>segmentDistance([...g.pathMm[k],0],[...p,0],[...installed.buffer.centreMm,0],[...installed.buffer.centreMm,0])))-g.completeRadiusMm-installed.buffer.completeDiameterMm/2-s,requiredMm:25}:null,
    allChecks=[...checks,...(retainedBufferCheck?[retainedBufferCheck]:[])],
    fixedPipeChecks=branch.geometry.goodsChecks.filter(v=>v.goods===g.id),
    end=g.pathMm.at(-1)!,r=g.completeRadiusMm,
    staging={westAfterSettingMm:end[0]-r-dx-s,westIfGuardContinuousAfterSettingMm:end[0]-r-dx-guard-s,westEntryTransition:'UNASSESSED',requiresOpenWestEntryComparison:true,southAfterSettingMm:end[1]-r-dy-guard-s,northAfterSettingMm:dy+dh-guard-end[1]-r-s,eastAfterSettingMm:dx+dw-guard-end[0]-r-s,
     wholeLoadBeyondWallAfterSettingMm:end[0]-r-f.resolvedInput.wallOuterXMm-s,
     singleSouthOperatorWidthMm:end[1]-r-dy-guard-s,operatorWidthComparisonMm:600},
    opening={heightAfterSettingMm:f.clearHeightMm-g.maximumCompleteHeightMm-s,roomCeilingAfterSettingMm:i.ceilingMm-g.maximumCompleteHeightMm-s,requiredMm:25},
    failures=[...allChecks.filter(v=>v.clearanceAfterSettingMm<v.requiredMm).map(v=>v.objectId),
     ...fixedPipeChecks.filter(v=>v.reserveMm<0).map(v=>'fixed-pipe/'+v.path),
     ...(opening.heightAfterSettingMm<opening.requiredMm?['fitted-head']:[]),
     ...(opening.roomCeilingAfterSettingMm<opening.requiredMm?['room-ceiling']:[]),
     ...(['westAfterSettingMm','southAfterSettingMm','northAfterSettingMm','eastAfterSettingMm','wholeLoadBeyondWallAfterSettingMm'] as const).filter(k=>staging[k]<25).map(k=>'first-rest/'+k),
     ...(staging.singleSouthOperatorWidthMm<staging.operatorWidthComparisonMm?['first-rest/operator']:[])],
    reverse=[...g.pathMm].reverse(),reverseChecks=objects.filter(o=>o.id!==own).flatMap(o=>{const raw=sweepGap(reverse,r,o.boxMm,g.maximumCompleteHeightMm);return raw===null?[]:[{objectId:o.id,clearanceAfterSettingMm:raw-s,requiredMm:25}]})
   const reverseBufferCheck=retainedBufferCheck?{...retainedBufferCheck,clearanceAfterSettingMm:Math.min(...reverse.slice(1).map((p,k)=>segmentDistance([...reverse[k],0],[...p,0],[...installed.buffer.centreMm,0],[...installed.buffer.centreMm,0])))-r-installed.buffer.completeDiameterMm/2-s}:null,
    allReverseChecks=[...reverseChecks,...(reverseBufferCheck?[reverseBufferCheck]:[])]
   return{id:g.id,profile:{radiusMm:r,heightMm:g.maximumCompleteHeightMm,pathMm:g.pathMm},checks:allChecks,fixedPipeChecks,opening,staging,
    reverseChecks:allReverseChecks,reverseComparisonToleranceMm:1e-6,reverseGeometryIdentical:allChecks.length===allReverseChecks.length&&allChecks.every((v,k)=>v.objectId===allReverseChecks[k].objectId&&Math.abs(v.clearanceAfterSettingMm-allReverseChecks[k].clearanceAfterSettingMm)<1e-6),failures,
    geometryState:failures.length?'REJECT':'NECESSARY_SCREENS_ONLY'}
  }),
  cylinder=loads.find(g=>g.id==='actual-cylinder-full-profile')!,riser=objects.find(o=>o.id==='actual-riser-full-height-comparator'),
  throat=riser?riser.boxMm[1]-south:null,
  body=i.cylindricalStore,first=cylinder.profile.pathMm[0],offset=Math.hypot(first[0]-body.centreXYMm[0],first[1]-body.centreXYMm[1]),
   result={schema:'had-plant-exchange-review/1',sourceDigest:sha256SemanticFingerprint({branch:i,installed,disconnectChoice:disconnectChoice??null}),units:'mm',datum:'occupied-ground-FFL',
   disconnectReview:reviewDisconnects(branch,objects,installed.buffer,disconnectChoice),
   geometry:{cylinderBody:{centreMm:i.cylindricalStore.centreXYMm,radiusMm:i.cylindricalStore.radiusMm,heightMm:i.cylindricalStore.heightMm},fixedPipePaths:branch.paths.map(p=>({id:p.id,points:p.formedGeometry?.path??p.points,radiusMm:p.radiusMm,removable:p.removable})),interfaceStations:branch.incidentStations.stations.map(s=>({id:s.id,role:s.role,kind:s.kind,localPointMm:s.localPointMm,actualSocketFace:false})),roomPlanMm:i.roomPlanMm,wallOuterXMm:f.resolvedInput.wallOuterXMm,openingYMm:f.effectiveClearYMm,openingHeightMm:f.clearHeightMm,deckPlanMm:f.choice.externalWorkDeckPlanMm,guardMm:guard,
    installedBuffer:installed.buffer,objects:objects.map(o=>({id:o.id,boxMm:o.boxMm}))},settingEachMm:s,requiredClearanceMm:25,loads,
   cylinderContainment:{jacketRadiusMm:body.radiusMm,captureOffsetMm:offset,remainingRadialGaugeMm:cylinder.profile.radiusMm-body.radiusMm-offset,actualCaptureQualified:false},
   throat:throat===null?null:{widthMm:throat,maximumCompleteWidthMm:throat-2*(25+s),remainingWidthBesideCylinderMm:throat-2*cylinder.profile.radiusMm,operatorWidthComparisonMm:600,
    simultaneousLateralOperatorFits:throat-2*cylinder.profile.radiusMm>=600+2*s},
   overallVerdict:'HOLD_ON_NAMED_EVIDENCE',firstOperationalStop:'Installed vessel to captured rolling support: native support, release, mass, CG and approved transfer are absent.',
   evidenceWithdrawn:['Old P0 release coordinates/vectors do not qualify this fitted branch.','Old 120mm-span plate calculation does not rate the successor threshold.','A clear centreline does not establish full goods, worker or bearing clearance.'],
   unchecked:['Exact bespoke pressure-rated body, ports, drained mass and centre of gravity.','Cylinder release, D1/expansion removal, lower L support release and complete safety-system geometry.','Continuous worker/control/remote-restraint route; a 600mm first-rest station is only a comparison.','Threshold gap, relative levels, wheel contact and load capacity; no bearing or level continuity inferred.','Intermediate exterior support, external receiver, guard/gate transfer and onward route beyond this deck.','Nonpipe near-overhead clearance outside represented boxes.','Arbitrary topology/automatic rerouting: goods stations remain explicit versioned route reservations, not generated routes.'],
   installedAcceptance:false,loadCapacityQualified:false,completeOperationDemonstrated:false}
 if(result.cylinderContainment.remainingRadialGaugeMm<0){cylinder.failures.push('body-exceeds-complete-carrier');cylinder.geometryState='REJECT'}
 return{...result,reviewSvg:drawPlantExchange(result)}
}

function drawPlantExchange(r:Omit<ReturnTypeShape,'reviewSvg'>){
 const g=r.geometry,[wx,wy,ww,wh]=g.roomPlanMm,[dx,dy,dw,dh]=g.deckPlanMm,
  minX=Math.min(wx,dx),maxX=Math.max(wx+ww,dx+dw),minY=Math.min(wy,dy),maxY=Math.max(wy+wh,dy+dh),scale=Math.min(870/(maxX-minX),330/(maxY-minY)),
  x=(v:number)=>55+(v-minX)*scale,y=(v:number)=>430-(v-minY)*scale,
  rect=(p:readonly number[],fill:string)=>`<rect x="${x(p[0])}" y="${y(p[1]+p[3])}" width="${p[2]*scale}" height="${p[3]*scale}" fill="${fill}" stroke="#777"/>`,
  colors=['#9d4938','#276d67'],esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;'),
  strokes=r.loads.map((v,k)=>`<polyline points="${v.profile.pathMm.map(p=>`${x(p[0])},${y(p[1])}`).join(' ')}" fill="none" stroke="${colors[k]}" stroke-opacity=".22" stroke-width="${v.profile.radiusMm*2*scale}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${v.profile.pathMm.map(p=>`${x(p[0])},${y(p[1])}`).join(' ')}" fill="none" stroke="${colors[k]}"/>`).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 880" role="img"><title>Current branch plant exchange: necessary screens and first support hold</title><rect width="1000" height="880" fill="#fbf8ef"/><g font-family="sans-serif" fill="#243b38"><text x="35" y="32" font-size="23">Plant exchange · HOLD before first motion</text><text x="35" y="58" font-size="13">Same compiled branch; full circular sweeps. Home outlines: own load removed; other retained. No rated carrier.</text><defs><clipPath id="plan-clip"><rect x="35" y="80" width="930" height="365"/></clipPath></defs><g clip-path="url(#plan-clip)">${rect(g.roomPlanMm,'#eee4d1')}${rect(g.deckPlanMm,'#dfebe2')}${g.objects.filter(o=>!o.id.startsWith('finished-')).map(o=>rect([o.boxMm[0],o.boxMm[1],o.boxMm[3],o.boxMm[4]],'#c7cdd0')).join('')}<circle cx="${x(g.installedBuffer.centreMm[0])}" cy="${y(g.installedBuffer.centreMm[1])}" r="${g.installedBuffer.completeDiameterMm/2*scale}" fill="none" stroke="#333" stroke-dasharray="4 3"/>${strokes}</g><text x="35" y="458" font-size="14">Plan limits: room ${ww} × ${wh}; opening ${g.openingYMm.join('–')}; deck ${dw} × ${dh} mm.</text><text x="35" y="488" font-size="18">Section at fitted opening · occupied FFL datum</text><path d="M55 650H900M55 520H900" stroke="#777" stroke-dasharray="8 6"/><text x="60" y="515" font-size="13">Clear head ${g.openingHeightMm} mm</text>${r.loads.map((v,k)=>{const h=130*v.profile.heightMm/g.openingHeightMm;return`<rect x="${120+k*260}" y="${650-h}" width="130" height="${h}" fill="${colors[k]}" opacity=".4"/><text x="${100+k*260}" y="675" font-size="13">${esc(v.id)}: ${2*v.profile.radiusMm} × ${v.profile.heightMm}</text>`}).join('')}<text x="35" y="708" font-size="14">Threshold and receiver levels/support unqualified: section does not assert a continuous bearing.</text>${r.loads.map((v,k)=>`<text x="35" y="${738+k*25}" font-size="14">${esc(v.id)}: ${v.geometryState}; ${v.failures.length} failures; reverse sweep ${v.reverseGeometryIdentical?'identical':'CHANGED'}.</text>`).join('')}<text x="35" y="804" font-size="14">${esc(r.firstOperationalStop)}</text><text x="35" y="832" font-size="13">Safety assemblies, release tools, continuous operator route, support and outer handoff remain unchecked.</text><text x="35" y="858" font-size="11">Input digest ${r.sourceDigest}</text></g></svg>`
}
// Keep renderer coupled to the computed result without a second authored model.
type ReturnTypeShape={schema:string;sourceDigest:string;units:string;datum:string;geometry:{roomPlanMm:readonly number[];wallOuterXMm:number;openingYMm:readonly number[];openingHeightMm:number;deckPlanMm:readonly number[];guardMm:number;installedBuffer:{centreMm:Point;completeDiameterMm:number};objects:{id:string;boxMm:Box}[]};settingEachMm:number;requiredClearanceMm:number;loads:{id:string;profile:{radiusMm:number;heightMm:number;pathMm:readonly Point[]};geometryState:string;failures:string[];reverseGeometryIdentical:boolean}[];firstOperationalStop:string}
