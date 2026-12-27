/** Room use comparison. Complete body sizes retained, except explicit rotations.
 * Rectangle fit is not actor/handling proof or installed equipment admission. */
import type {Aperture,Wall} from './source.js'
type Rect=[number,number,number,number]
type Room={id:string,boxes:readonly {x:number,y:number,width:number,depth:number}[]}
type Input={data:{upperWalls:Wall[],apertures:Aperture[],levels:{first:number,upperCeiling:number},upperEnvelope:number},snapshot:{storeys:{FIRST:{rooms:readonly Room[]}}}}
const rnd=(v:number)=>Math.round(v*1000)/1000
const overlap=(a:Rect,b:Rect):number=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]))
const distance=(a:Rect,b:Rect)=>rnd(Math.hypot(Math.max(0,a[0]-b[0]-b[2],b[0]-a[0]-a[2]),Math.max(0,a[1]-b[1]-b[3],b[1]-a[1]-a[3])))
const hull=(a:Rect,b:Rect):Rect=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0]+a[2],b[0]+b[2])-Math.min(a[0],b[0]),Math.max(a[1]+a[3],b[1]+b[3])-Math.min(a[1],b[1])]
const move=(a:Rect,x:number,y:number):Rect=>[a[0]+x,a[1]+y,a[2],a[3]]
const wallRect=(w:Wall,lo=w.lo,hi=w.hi):Rect=>w.axis==='x'?[lo,w.band[0],hi-lo,w.band[1]-w.band[0]]:[w.band[0],lo,w.band[1]-w.band[0],hi-lo]
const has=(r:Rect,x:number,y:number)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]
const intersectionArea=(r:Rect,rooms:Rect[],exclude:Rect[])=>{
 const xs=[...new Set([r[0],r[0]+r[2],...rooms.flatMap(b=>[b[0],b[0]+b[2]]),...exclude.flatMap(b=>[b[0],b[0]+b[2]])])].sort((a,b)=>a-b)
 const ys=[...new Set([r[1],r[1]+r[3],...rooms.flatMap(b=>[b[1],b[1]+b[3]]),...exclude.flatMap(b=>[b[1],b[1]+b[3]])])].sort((a,b)=>a-b)
 let area=0;for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const x=(xs[i]+xs[i-1])/2,y=(ys[j]+ys[j-1])/2
  if(has(r,x,y)&&rooms.some(b=>has(b,x,y))&&!exclude.some(b=>has(b,x,y)))area+=(xs[i]-xs[i-1])*(ys[j]-ys[j-1])
 }return rnd(area)
}
/** Constructive conservative square-gauge route inside the raw room. Every
 * axis segment checks the complete swept square, not point samples. No door
 * crossing, valve reach, hand/tool, load or full renewal admission follows. */
type P=[number,number]
function actorPaths(start:P,room:Rect[],obstacles:Rect[],target:Rect,normal:P){
 const r=325,step=50,square=(p:P):Rect=>[p[0]-r,p[1]-r,2*r,2*r]
 const valid=(a:Rect)=>Math.abs(a[2]*a[3]-room.reduce((sum,b)=>sum+overlap(a,b),0))<1e-5&&!obstacles.some(b=>overlap(a,b)>1e-5)
 const id=(x:number,y:number)=>x+','+y, q:P[]=[start],prev=new Map<string,P|null>([[id(...start),null]])
 const targets:(P|null)[]=[null,null]
 const tangential=normal[0]===0?0:1,k=1-tangential,front=normal[k]>0?target[k]+target[k+2]:target[k]
 const ends=[target[tangential],target[tangential]+target[tangential+2]]
 const distanceNormal=(p:P)=>normal[k]>0?p[k]-r-front:front-(p[k]+r)
 if(!valid(square(start)))return {start,radius:r,startFits:false,nearEnd:[],farEnd:[],visited:0}
 for(let at=0;at<q.length;at++){
  const p=q[at],dn=distanceNormal(p)
  for(let i=0;i<2;i++)if(!targets[i]&&dn>=-1e-6&&dn<=200&&Math.abs(p[tangential]-ends[i])<=325)targets[i]=p
  if(targets.every(Boolean))break
  for(const d of [[step,0],[-step,0],[0,step],[0,-step]]){
   const n:P=[p[0]+d[0],p[1]+d[1]],key=id(...n)
   if(prev.has(key)||!valid(hull(square(p),square(n))))continue
   prev.set(key,p);q.push(n)
  }
 }
 const path=(p:P|null):P[]=>{if(!p)return [];const result:P[]=[];let a:P|null=p;while(a){result.push(a);a=prev.get(id(...a))??null}result.reverse();return result.filter((p,i)=>i===0||i===result.length-1||(p[0]-result[i-1][0])*(result[i+1][1]-p[1])!==(p[1]-result[i-1][1])*(result[i+1][0]-p[0]))}
 return {start,radius:r,startFits:true,nearEnd:path(targets[0]),farEnd:path(targets[1]),visited:q.length}
}
export function developRooms(model:any,candidate:Input){
 const {data,snapshot}=candidate,L=data.levels,E=data.upperEnvelope,rooms=snapshot.storeys.FIRST.rooms,walls=data.upperWalls
 if(L.first!==3675||L.upperCeiling!==6425||E!==429.5||walls.some(w=>w.band[1]-w.band[0]!==194))throw Error('Expected explicit 194 RC3675 shifted layout')
 const shell:Rect=[E,E,model.shell-2*E,model.shell-2*E]
 const fullWalls=walls.map(w=>wallRect(w)),outside:Rect[]=[[0,0,model.shell,E],[0,model.shell-E,model.shell,E],[0,E,E,model.shell-2*E],[model.shell-E,E,E,model.shell-2*E]]
 const excludes=[...fullWalls,...outside]
 const roomBoxes=(id:string):Rect[]=>{
  const r=rooms.find(r=>r.id==='FIRST/U-'+id);if(!r)throw Error('Missing room '+id)
  return r.boxes.map(b=>[b.x,b.y,b.width,b.depth])
 }
 const roomCoverage=(plan:Rect,room:string)=>intersectionArea(plan,roomBoxes(room),excludes)
 const roomAreas=Object.fromEntries(rooms.map(r=>[r.id.slice(8),intersectionArea(shell,roomBoxes(r.id.slice(8)),excludes)]))
 const authored:Record<string,{room:string;plan:Rect|null;reason:string}>={
 'bed2':{room:'BED2',plan:[1100,1054.5,2055,950],reason:'Rotate actual single frame; long-side strips625/648.5; foot/door motion held.'},
 'bed2-wardrobe':{room:'BED2',plan:[4043,1067.5,660,900],reason:'Retain movable furniture; recheck parked paths.'},
 'bed3':{room:'BED3',plan:[9300,1054.5,2055,950],reason:'Rotate actual single frame clear of new north wall; east short-end and window operation held.'},
 'bed3-wardrobe':{room:'BED3',plan:[7297,1047.5,660,1500],reason:'Retain movable furniture; recheck parked paths.'},
 'bed4':{room:'BED4',plan:[2700,10000,2000,1500],reason:'Relocate bed north of entry to preserve west pod approach and south long-side strip; north-side access remains held.'},
 'bed4-head':{room:'BED4',plan:[4700,10000,90,1500],reason:'Translate with actual retained headboard.'},
 'bed4-island-wardrobe':{room:'BED4',plan:[500,9800,660,1500],reason:'Rotate actual wardrobe; its handling/turn held.'},
 'principal':{room:'PRINCIPAL',plan:[6750,9400,1600,2090],reason:'Shift clear of changed wall/cap and retained north emitter; foot/side circulation held.'},
 'principal-wardrobe':{room:'PRINCIPAL',plan:[9700,8450,660,1500],reason:'Fixed plan reservation outside corridor; door and exchange handling held.'},
 'rear-shower1000':{room:'ENS3',plan:[9622,2847,1000,1000],reason:'Transfer 1000 shower territory to small ensuite; only 6mm north reserve, waterproof assembly held.'},
 'rear-WC':{room:'ENS3',plan:[10700,3490,560,355],reason:'Transfer retained WC; fitted reach and soil route held.'},
 'rear-basin':{room:'ENS3',plan:[11280,2880,290,470],reason:'Rotate retained basin; use and release held.'},
 'rear-cabinet':{room:'ENS3',plan:null,reason:'Old cabinet cannot transfer as fitted; explicit unlocated 300×750 service reservation.'},
 'rear-west-low-box':{room:'BED4',plan:null,reason:'Old bath branch box no longer matches room; explicit unlocated 150×862.5 service territory.'},
 'principal-shower900':{room:'ENSP',plan:[9597,6597,900,900],reason:'Translate clear of wet spine; new waterproof/fire interface held.'},
 'principal-WC':{room:'ENSP',plan:[10980,7425.661929787798,340,640],reason:'Retained rectangle; waste route and handles held.'},
 'principal-basin':{room:'ENSP',plan:[9597,7593.75,290,470],reason:'Translate basin clear of wet spine.'},
 'family-bath1700':{room:'BATH',plan:[9630,4050,1700,700],reason:'Translate above shifted ensuite north wall; mounting and drain held.'},
 'family-WC':{room:'BATH',plan:[10370,6060,640,340],reason:'Move WC to north face clear of independent emitter service stance; use and waste held.'},
 'family-basin':{room:'BATH',plan:[10500,4800,290,470],reason:'Move basin south of service stance; new pipe/operation held.'},
 'family-service-cabinet':{room:'BATH',plan:[9597,4750,750,600],reason:'Rotate cabinet below door approach; fittings, opening and access held.'},
 'principal-local-soil-column':{room:'ENSP',plan:[11342.5,7950,180,180],reason:'Retain plan only, changed wet room connection held.'},
 'family-local-soil-column':{room:'BATH',plan:[11297.5,6135,270,265],reason:'Retain plan only, changed wet room connection held.'},
 'service-emitter-protected-F':{room:'BATH',plan:null,reason:'Existing protected emitter no longer serves changed territory; reauthor duty/route before reinstatement.'},
 'supplement-protected-upper-fan':{room:'BATH',plan:null,reason:'Existing auxiliary fan not shown to serve changed room; not silently retained.'},
 'supplement-rear-bedroom-panel':{room:'BED4',plan:null,reason:'Existing auxiliary panel outside changed bedroom; not silently retained.'},
 'service-emitter-principal-S-high':{room:'ENSP',plan:[10975,6600,550,200],reason:'Separate high emitter; lift to local2725 leaves25 at ceiling only, receiver/user route held.'}
 }
 const furniture=Object.entries(authored).map(([id,a])=>{
  const original=model.upperFurniture[id] as Rect;if(!original)throw Error('Unbound furniture '+id)
  if(a.plan&&((a.plan[2]!==original[2]||a.plan[3]!==original[3])&&(a.plan[2]!==original[3]||a.plan[3]!==original[2])))throw Error('Changed body size '+id)
  const missing=a.plan?rnd(a.plan[2]*a.plan[3]-roomCoverage(a.plan,a.room)):null
  return {id,...a,original,roomOutsideMM2:missing,status:a.plan&&missing===0?'PLACED_GEOMETRY_ONLY':'UNRESOLVED'}
 })
 const matched:Record<string,{room:string,opening:string,normal:[number,number],independent:Rect,independentNormal:[number,number]}>={
 'bed2-S':{room:'BED2',opening:'south-window-1',normal:[0,1],independent:[429.5,454.5,200,1050],independentNormal:[1,0]},
 'bed3-S':{room:'BED3',opening:'south-window-3',normal:[0,1],independent:[11370.5,454.5,200,1050],independentNormal:[-1,0]},
 'bed4-N':{room:'BED4',opening:'north-window-1',normal:[0,-1],independent:[4850,11370.5,1050,200],independentNormal:[0,-1]},
 'principal-N':{room:'PRINCIPAL',opening:'north-window-4',normal:[0,-1],independent:[6300,9302,1350,200],independentNormal:[0,1]},
 'rear-W':{room:'BED4',opening:'west-window-3',normal:[1,0],independent:[429.5,8450,200,650],independentNormal:[1,0]},
 'family-E':{room:'BATH',opening:'east-window-1',normal:[-1,0],independent:[11370.5,5275,200,650],independentNormal:[-1,0]}
 }
 const screen=(plan:Rect,normal:[number,number],room:string,id:string,requiredFrontPull:number)=>{
  const rest=move(plan,normal[0]*requiredFrontPull,normal[1]*requiredFrontPull),sweep=hull(plan,rest)
  const blockers=furniture.filter(f=>f.plan&&overlap(sweep,f.plan)>0).map(f=>({id:f.id,area:overlap(sweep,f.plan!)}))
  const margin=Math.min(...furniture.filter(f=>f.plan&&f.room===room).map(f=>distance(sweep,f.plan!)))
  const roomOutsideMM2=rnd(sweep[2]*sweep[3]-roomCoverage(sweep,room))
  const threshold=walls.flatMap(w=>w.holes.map(h=>({wall:w.id,area:overlap(sweep,wallRect(w,h[0],h[1]))}))).filter(x=>x.area>0)
  return {plan,rest,sweep,normal,roomOutsideMM2,blockers,minimumFurnitureGap:margin,threshold,rectangleFits:roomOutsideMM2===0&&blockers.length===0&&threshold.length===0,routeAdmission:false,id}
 }
 const emitters=model.architecturalServices.emitters.filter((e:any)=>matched[e.id]).map((e:any)=>{
  const m=matched[e.id],a=data.apertures.find(a=>a.id==='FIRST-'+m.opening)!
  const original=e.completePlanWithValvesAndBrackets as Rect
  const lift=e.renewal.requiredLift??50,pull=e.renewal.requiredFrontPull??200,post=e.renewal.cillReserveAfterLift??50,cill=e.renewal.maximumCompleteCillThickness??50
  const neededSill=L.first+e.topLocal+lift+post+cill
  const raised=screen(original,m.normal,m.room,e.id,pull)
  const independent=screen(m.independent,m.independentNormal,m.room,e.id,pull)
  const independentHost=e.id==='principal-N'?'internal-corridor':e.id==='bed2-S'||e.id==='rear-W'?'outer-west':e.id==='bed3-S'||e.id==='family-E'?'outer-east':'outer-north'
  const along=(r:Rect)=>independentHost.endsWith('north')||independentHost==='internal-corridor'?[r[0],r[0]+r[2]]:[r[1],r[1]+r[3]]
  const q=along(m.independent),rawWindowGaps=data.apertures.filter(a=>a.level==='FIRST'&&a.host===independentHost).map(a=>({id:a.id,gap:rnd(Math.max(a.u-a.width/2-q[1],q[0]-(a.u+a.width/2)))}))
  const useIndependent=e.id==='rear-W'||e.id==='family-E'||e.id==='bed4-N'
  const selected=useIndependent?independent:raised
  const selectedSill=useIndependent?a.sill:neededSill
  return {id:e.id,room:m.room,priorRoom:e.room,aperture:a.id,original,plan:selected.plan,rest:selected.rest,sweep:selected.sweep,originalSill:a.sill,raisedSill:neededSill,selectedSill,selectedWindow:!useIndependent,bodyHeight:e.bodyHeight,bodyZ:[L.first+e.bottomLocal,L.first+e.topLocal],lift,pull,cill,post,oldRenewalGap:a.sill-neededSill,raisedRenewalGap:0,raised,independent:{...independent,rawWindowGaps},selected,oldPressurePairBranchPlan:e.pressurePairBranchPlan,holds:['No changed thermal duty, supported valves, carriage, anchor or full fitted actor/capture/reinstatement path admitted','Pressure branches must be reauthored for new partition/service territory; old branch lines are evidence only']}
 })
 if(emitters.length!==6)throw Error('Expected six source emitters')
 const arrival:Record<string,P>={BED2:[3900,2328],BED3:[8700,2328],BED4:[3750,9627],PRINCIPAL:[8700,9627],BATH:[9922,5900]}
 const actorScreens=emitters.map((e:any)=>{
  const obstacles=[...excludes,...furniture.filter(f=>f.plan).map(f=>f.plan!),...emitters.filter((s:any)=>s.id!==e.id).map((s:any)=>s.plan)]
  const installed=actorPaths(arrival[e.room],roomBoxes(e.room),[...obstacles,e.plan],e.plan,e.selected.normal)
  const loaded=actorPaths(arrival[e.room],roomBoxes(e.room),[...obstacles,e.sweep],e.sweep,e.selected.normal)
  return {id:e.id,installed,loaded,holds:'650x650 conservative body gauge (600 +25 each), actual square-swept paths from inside threshold only. No fitted door passage, precise valve or control, carrier or complete renewal credited.'}
 })

 const furnitureCollisions=furniture.flatMap((a,i)=>!a.plan?[]:furniture.slice(i+1).filter(b=>b.plan&&overlap(a.plan!,b.plan)>0).map(b=>({a:a.id,b:b.id,area:overlap(a.plan!,b.plan!)})))
 const selectedEmitterCollisions=emitters.flatMap((a:any,i:number)=>emitters.slice(i+1).filter((b:any)=>overlap(a.plan,b.plan)>0).map((b:any)=>({a:a.id,b:b.id,area:overlap(a.plan,b.plan)})))
 const north=model.archOpeningRegister.FIRST.find((a:any)=>a.id==='north-window-0').selectedPurge
 const raw=data.apertures.find(a=>a.id==='FIRST-north-window-0')!,rise=raw.head-raw.spring!,radius=((raw.width/2)**2+rise**2)/(2*rise),finished=raw.head-radius+Math.sqrt((radius-model.internalArchControls.actualRadialFinish)**2-north.hingeHalfSpacingMM**2)
 const oldLocal=north.operatingTierLocalZ as [number,number],moving=[oldLocal[0]-50,oldLocal[1]-50],top=L.first+moving[1]
 const body=north.body as [number,number],bodyEnvelope:Rect=[body[0]-north.bodyRadiusMM,body[1]-north.bodyRadiusMM,north.bodyRadiusMM*2,north.bodyRadiusMM*2]
 const gripReach=north.leaves.flatMap((leaf:any)=>leaf.gripPath.map((p:number[])=>rnd(Math.hypot(p[0]-north.shoulder[0],p[1]-north.shoulder[1],p[2]-50-north.shoulder[2]))))
 const bed4Area=roomAreas.BED4/1e6,requiredArea=bed4Area/20
 const northPurge={room:'BED4',sourceArea:north.roomAreaM2,roomArea:bed4Area,sourceOpeningArea:north.nominalOpeningAreaM2,requiredArea:rnd(requiredArea),areaReserve:rnd(north.nominalOpeningAreaM2-requiredArea),bodyEnvelope,bodyToFurniture:furniture.filter(f=>f.plan&&f.room==='BED4').map(f=>({id:f.id,rectGap:distance(bodyEnvelope,f.plan!)})),oldLocal,moving,globalTop:top,finishedIntrados:rnd(finished),archReserve:rnd(finished-top),minimumFixedLowerGlassGap:moving[0]-north.fixedLowerGlassToLocalZ,gripReachSampleMaximum:Math.max(...gripReach),angle:north.openingAngleMinimumDegrees,holds:['Single prior 0.70m² purge comparator insufficient if negative room-area reserve; another independently verified opening or ventilation strategy required','Lower leaf plane requires reauthoring hinge/stay, weather, fixed glazing joint, whole swept arm and guard; angle/area only reference, no operation admission']}
 const sw=model.stairGuard,old=model.lowCillWindowGuard,landing=L.first/2,rawSill=1875,stair={arrival:[...sw.treadGeometry.upperArrivalNose.slice(0,1),L.first],arrivalX:sw.upperFlightX,arrivalY:sw.treadGeometry.upperArrivalNose[0],aperture:sw.finishedAperture,landing,rise:L.first/sw.treadGeometry.risers,rawSill,retainedHead:old.opening.head,margin:rnd(rawSill-landing),reserveAbove25:rnd(rawSill-landing-25),guard:{...old.guard,bottom:rawSill+old.guard.rawProfileInset,oldBottom:old.guard.bottom,basePlateTrialZ:landing,basePlateToSill:rawSill-landing,headroomOverLanding:old.guard.outerCrown-landing,oldSupport:old.supportEnquiry,releaseHeadsTrial:old.supportEnquiry.frontReleaseHeadZ.map((z:number)=>z+landing-old.supportEnquiry.retainedPlateAtZ),frameGap:old.frameGap,handrail:old.handrail,holds:['Existing RC sill receiver/plate at +1725 not transferable to +1837.5 landing; reauthor actual sill beam and capture anchors','Full curved grille to unchanged arch crown, new bottom1935; no truncated guard or safety glazing credit','Actual 3D stair bearing, continuous head clearance/handrail/guard support, release and temporary barrier held']}}
 return {status:'GEOMETRIC DEVELOPMENT ONLY; COMPLETE FITTED ROOM, DUTY, RENEWAL, WINDOW AND STAIR ADMISSION WITHHELD',roomAreas,furniture,furnitureCollisions,selectedEmitterCollisions,emitters,actorScreens,northPurge,stair,extraSources:[],holds:['Three raised sill comparisons selected; rear-W relocated to west pod, family-E to east pier, Bed4-N to north pier; old sills retained for these three. Six raised-sill versus independent comparisons all remain visible.','No complete furniture/door/600-body, wet fixtures or six renewal routes proved. Unlocated source pieces retained explicitly as unresolved reservations.','Room reauthoring withdraws old fixed service duties/renewals, no new equipment or classified wall installed.']}
}
