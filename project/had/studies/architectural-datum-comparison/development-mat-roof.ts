import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import {ringRoofHeightAtDistance, type RingRoofSource} from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import type {Wall} from './source.js'

/** Read native duty, section and closure evidence. No source product selection,
 * class, pipe bend, seat, seal or load capacity is inferred from a box fit. */
export const matRoofSources=[
 'project/mat/studies/whole-house-service-baseline.json',
 'project/mat/studies/interiors-whole-house-assembly.json',
 'project/mat/studies/ordinary-eave-joined.json',
 'project/mat/studies/loggia-roof-edge.json',
 'project/str/studies/open-loggia-support.json',
 'project/str/studies/floor-portal-ring-access.json'
]
const load=(p:string)=>{const raw=readFileSync(new URL('../../../../'+p,import.meta.url));return {json:JSON.parse(raw.toString()),sha:createHash('sha256').update(raw).digest('hex')}}
type XY=[number,number]
type Packet=[number,number]
type Trial={id:string;duties:string[];path:XY[];packet:Packet;scope:string}
type RoomAssignments={furniture:readonly {id:string;room:string;plan:readonly number[]|null}[];emitters:readonly {id:string;room:string;plan:readonly number[]}[]}
const mm=(v:number)=>Math.round(v*1000)/1000
const intervalOverlap=(a:number[],b:number[])=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))
const length=(p:XY[])=>p.slice(1).reduce((n,b,i)=>n+Math.abs(p[i][0]-b[0])+Math.abs(p[i][1]-b[1]),0)

export function developMatRoof(model:any,walls:Wall[],roof:RingRoofSource,rooms?:RoomAssignments){
 const source=matRoofSources.map(load)
 const [mat,interiors,eave,edge,support,tool]=source.map(x=>x.json)
 const sourceIdentities=Object.fromEntries(matRoofSources.map((p,i)=>[p,source[i].sha]))
 const first=3675,ceiling=first+2750
 const insulation=mat.pipeInsulation,OD=insulation.pipeBodiesAndInsulatedOD
 const space=25
 // Native section centres preserve ≥25 edge/inter-pipe reserve. Separate rows
 // only for actual distinct duty sets; not an arbitrary thinning of common lines.
 const heat:Packet=[2*OD.heat32+3*space,OD.heat32+2*space]
 const domestic:Packet=[OD.hot22+OD.cold22+OD.return15+4*space,Math.max(OD.hot22,OD.cold22,OD.return15)+2*space]
 const native=(id:string)=>mat.trunks.find((x:any)=>x.id===id)
 const full=native('upper-front-west').ordinaryBand as Packet
 if(heat.join()!=='243,134'||domestic.join()!=='315,124'||full.join()!=='320,260')throw Error('Native MAT section mismatch')
 const nativeRearFixtures=mat.fixtures.filter((f:any)=>f.level===1&&f.id.startsWith('rear-'))
 const fixtureMoves=nativeRearFixtures.map((f:any)=>{
  const id=f.id==='rear-shower'?'rear-shower1000':f.id
  const assigned=rooms?.furniture.find(f=>f.id===id)
  return {id:f.id,nativeDuties:f.duties,nativeBranchPlan:f.waterBranchPlan,newRoom:assigned?.room??null,newPlan:assigned?.plan??null,newRouteAccepted:false}
 })
 const movedWet=rooms!==undefined&&fixtureMoves.length===3&&fixtureMoves.every((f:any)=>f.newRoom==='ENS3'&&f.newPlan!==null)
 if(rooms&&!movedWet)throw Error('Actual rear wet fixture relocation changed; MAT topology needs review')
 const nativeRearEmitters=rooms?.emitters.filter(e=>['bed4-N','rear-W'].includes(e.id))??[]
 const heatStops=nativeRearEmitters.map(e=>{
  const [x,y,w,h]=e.plan,centre:[number,number]=[x+w/2,y+h/2]
  // Terminate the high-level heat packet before the actual emitter/valve
  // territory; local drop and smaller fitted connections remain held.
  const stop:XY=e.id==='rear-W'?[850,centre[1]]:[centre[0],11200]
  return {id:e.id,newRoom:e.room,newPlan:e.plan,centre,highLevelStop:stop}
 })
 const rows:Trial[]=[
  {id:'upper-front-west',duties:native('upper-front-west').duties,packet:full,path:[[9800,5000],[9800,5900],[8500,5900],[8500,3500],[3500,3500],[3500,8500],[3750,8500],[3750,10800]],scope:'Full-duty conservative throat comparison at Bed4. Relocated wet duty cannot transfer to this old branch; revised duty and hydraulic partition held'},
  ...(movedWet?heatStops.map(s=>({id:'upper-'+s.id+'-independent-heat',duties:['heat'],packet:heat,
    path:(s.id==='rear-W'?[[3750,10800],[1800,10800],[1800,s.highLevelStop[1]],s.highLevelStop]:[[3750,10800],[s.highLevelStop[0],10800],s.highLevelStop]) as XY[],
    scope:'Reauthored separated heat-only route to finite pre-terminal stop; valve/pipe drop/thermal duty and physical supports held'})):
    [{id:'upper-bed4-only-heat',duties:native('upper-bed4').duties,packet:heat,path:[[3750,10800],[4500,10800],[4500,9500]] as XY[],scope:'Historical heat-only native duty screen; final emitter tie and finite turn/support held'},
    {id:'upper-west-retained-continuation',duties:native('upper-front-west').duties,packet:full,path:[[3750,10800],[1800,10800],[1800,10000]] as XY[],scope:'Unrelocated control only, no domestic-only credit on a shared path'}]),
  {id:'upper-bed2',duties:native('upper-bed2').duties,packet:heat,path:native('upper-bed2').path,scope:'Native heat-only branch; shifted wall is crossed at same centre'},
  {id:'upper-bed3',duties:native('upper-bed3').duties,packet:heat,path:native('upper-bed3').path,scope:'Native heat-only branch; shifted wall is crossed at same centre'},
  {id:'upper-rear-east',duties:native('upper-rear-east').duties,packet:full,path:[[8500,5900],[8610,5900],[8610,9600],[10900,9600],[10900,7650],[11200,7650],[11200,7200]],scope:'Full duty retained to actual principal-ensuite junction; finite bends/renewal and seals held'},
  {id:'upper-family-wet',duties:native('upper-family-wet').duties,packet:full,path:native('upper-family-wet').path,scope:'Retained combined heat/cold/hot; no narrower arbitrary packing'},
  {id:'upper-principal-wet',duties:native('upper-principal-wet').duties,packet:full,path:native('upper-principal-wet').path,scope:'Retained combined heat/cold/hot/return; actual branch endpoints held'},
 ]
 // Full rectangular swept packet (including square turn reservation, not
 // proof of finite bends) intersect against all shifted solid wall intervals.
 const solidIntervals=(w:Wall)=>{const pts=[...new Set([w.lo,w.hi,...w.holes.flat().filter(n=>n>=w.lo&&n<=w.hi)])].sort((a,b)=>a-b);return pts.slice(1).flatMap((b,i)=>w.holes.some(h=>pts[i]>=h[0]&&b<=h[1])?[]:[[pts[i],b]])}
 const hit=(box:number[],w:Wall)=>{const j=w.axis==='x'?0:1,k=1-j,across=intervalOverlap([box[k],box[k]+box[k+2]],[...w.band]);if(!across)return [];return solidIntervals(w).flatMap(s=>{const along=intervalOverlap([box[j],box[j]+box[j+2]],s);return along>0?[{wall:w.id,along:mm(along),across:mm(across)}]:[]})}
 const rough=(wall:Wall,coordinate:number,width:number)=>wall.holes.find(h=>coordinate-width/2>=h[0]&&coordinate+width/2<=h[1])??null
 const oldDoor=mat.pipeCrossovers.find((x:any)=>x.id==='FAMILY-BATH')
 const trim=oldDoor.trimAllowance,panel=oldDoor.panelThickness,gapDoor=oldDoor.clearAboveAssemblyAndTrim,throatAbove=oldDoor.requiredIntradosMinimum-oldDoor.bandZ[1]
 const arch=model.internalArchControls,oldArchTop= model.sections.firstFFL+arch.head,finish=arch.actualRadialFinish,rise=arch.rise
 const headTrials=(packet:Packet,opening:readonly number[]|null,centre:number)=>{
  const height=packet[1],riseArch=rise
  const width=opening?opening[1]-opening[0]:0
  const radius=width>0?((width/2)**2+riseArch**2)/(2*riseArch):0
  const maxOff=opening?Math.abs(centre-(opening[0]+opening[1])/2)+packet[0]/2:0
  const shapeLoss=opening&&radius-finish>maxOff?radius-Math.sqrt((radius-finish)**2-maxOff**2):null
  return [oldDoor.completeDoorAssemblyMaximum,2184,2204].map(door=>{
   const requiredIntrados=first+door+trim+gapDoor+panel+height+throatAbove
   const under=first+door+trim+gapDoor
   const bandZ=[under+panel,under+panel+height]
   const crown=shapeLoss===null?null:requiredIntrados+shapeLoss
   return {doorCompleteLocal:door,finishedUnderside:under,bandZ,requiredIntrados,rectangularHeadMarginToCeiling:ceiling-requiredIntrados,
    fixedOldSegmentalHead:oldArchTop,oldFinishedIntrados:shapeLoss===null?null:mm(oldArchTop-shapeLoss),
    oldIntradosMargin:shapeLoss===null?null:mm(oldArchTop-shapeLoss-requiredIntrados),
    oldMaxCompleteDoor:shapeLoss===null?null:mm(oldArchTop-shapeLoss-first-trim-gapDoor-panel-height-throatAbove),requiredSegmentalRawCrown:crown===null?null:mm(crown),raiseAgainstOldCrown:crown===null?null:mm(crown-oldArchTop),
    impliedRingCrown:crown===null?null:mm(crown+arch.radialRing),ringAboveCeiling:crown===null?null:mm(crown+arch.radialRing-ceiling),
    admission:false}
  })
 }
 const routes=rows.map(row=>{
  const crossings=row.path.flatMap((a,i)=>{
   const b=row.path[i+1];if(!b)return []
   if(a[0]!==b[0]&&a[1]!==b[1])throw Error('MAT nonrectilinear route')
   return walls.flatMap(w=>{
    const j=w.axis==='x'?0:1,k=1-j,at=(w.band[0]+w.band[1])/2
    if(a[j]!==b[j]||at<=Math.min(a[k],b[k])||at>=Math.max(a[k],b[k])||a[j]<w.lo||a[j]>w.hi)return []
    const coordinate=a[j],hole=rough(w,coordinate,row.packet[0]),xy=(j===0?[coordinate,at]:[at,coordinate]) as XY
    return [{id:row.id+'@'+w.id,wall:w.id,xy,band:w.band,clearRough:hole,rough:hole,
     packet:row.packet,margin:hole?Math.min(coordinate-row.packet[0]/2-hole[0],hole[1]-coordinate-row.packet[0]/2):null,
     solid:hole===null,headComparison:headTrials(row.packet,hole,coordinate),holds:['Actual classified head/upper closure and throat on BOTH faces','Support/pipe clearance and replacement route','No independent ring cut or unearned firestopping']}]
   })
  })
  const axisZ=ceiling-space-row.packet[1]/2
  const turns=row.path.slice(1,-1).flatMap((b,i)=>{const a=row.path[i],c=row.path[i+2];if(a[0]===c[0]||a[1]===c[1])return [];return [{xy:b,staticBandBox:[b[0]-row.packet[0]/2,b[1]-row.packet[0]/2,row.packet[0],row.packet[0]],fit:'RECTILINEAR PACKET BEND SWEEP NOT EARNED'}]})
  const sweep=row.path.slice(1).map((b,i)=>{const a=row.path[i],half=row.packet[0]/2
   return [Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,Math.abs(b[0]-a[0])+2*half,Math.abs(b[1]-a[1])+2*half]})
  const solidWallHits=sweep.flatMap((box,i)=>walls.flatMap(w=>hit(box,w)).map(h=>({...h,segment:i,box})))
  // Actual 429.5 enclosure around square courtyard and outer shell.
  const e=model.envelope,ct=roof.courtInset,ci=roof.shell-ct
  const enclosureHits=sweep.flatMap((box,i)=>{
   const [x,y,w,h]=box
   const exteriorGap=Math.min(x-e,y-e,roof.shell-e-(x+w),roof.shell-e-(y+h))
   const ix=intervalOverlap([x,x+w],[ct-e,ci+e]),iy=intervalOverlap([y,y+h],[ct-e,ci+e])
   return [...(exteriorGap<0?[{segment:i,wall:'outer-envelope',deficit:-exteriorGap}]:[]),...(ix>0&&iy>0?[{segment:i,wall:'court-envelope',overlap:[ix,iy]}]:[])]
  })
  return {...row,sweep,solidWallHits,enclosureHits,lengthMM:length(row.path),axisZ,ordinaryZ:[axisZ-row.packet[1]/2,axisZ+row.packet[1]/2],crossings,turns}
 })
 const fullDutyBoundaries=routes.flatMap(r=>r.packet.join()===full.join()?r.crossings:[])
 // Small front ensuite is a new room in selected plan, absent from native
 // fixture schedule. The north boundary is solid; show a potential territory
 // enquiry, not an authored pipe through the wall.
 const small=walls.find(w=>w.id==='FIRST/small-ensuite-north')
 if(!small)throw Error('Missing small ensuite wall')
 const smallXY:XY=[10900,(small.band[0]+small.band[1])/2]
 const smallRough=rough(small,smallXY[0],full[0])
 const smallBoundary={id:'small-ensuite-duty-enquiry',wall:small.id,xy:smallXY,band:small.band,clearRough:smallRough,rough:smallRough,packet:full,margin:null,solid:!smallRough,headComparison:headTrials(full,smallRough,smallXY[0]),holds:[movedWet?'Moved source rear WC, basin and shower retain actual cold/hot/soil/waste duties; domestic return and heat duty unqualified. No selected distribution path, port, stop or receiving support; conservative full-duty territory only.':'New small ensuite lacks assigned native fixture endpoints; full-duty territory inquiry only.']}
 const fullFive=[...fullDutyBoundaries,smallBoundary]
 if(fullFive.length!==5)throw Error('Expected four route crossings plus a new small-ensuite duty boundary; found '+fullFive.length)
 const eastTurn=routes.find(r=>r.id==='upper-rear-east')!.path.find(p=>p[0]===10900&&p[1]===7650)!
 const eastWall=walls.find(w=>w.id==='FIRST/rear-split-east')!
 const northBandGap=Math.min(...eastWall.band)-eastTurn[1]-full[0]/2
 const ground=native('ground-front-west')
 const groundTop=ground.axisZ+ground.ordinaryBand[1]/2
 const groundRC=first-(model.sections.firstFFL-model.sections.firstFloorRC.bottom)
 const ordinaryEnd=roof.shell-model.envelope
 const matResult={status:'Continuous plan centreline comparisons only; no service/fire/renewal admission',routes,fullDutyBoundaries:fullFive,
  packets:{heat,domestic,full,sourceOD:OD,edgeAndInterpipeReserve:space},fixtureMoves,heatStops,movedWet,retiredWestWetPath:movedWet?{path:native('upper-front-west').path.slice(-3),reason:'Rear fixture bodies moved into ENS3; native west domestic loop must be retired/rebalanced, no continued water duty in Bed4'}:null,
  headComparison:{nativeDoorAssembly:oldDoor.completeDoorAssemblyMaximum,trim,panel,gapDoor,throatAbove,oldArchTop,archRise:rise,radialFinish:finish,
   meaning:'Native throat height translated to each actual rough width and pipe axis; reduced 2184/2204 are trials not selected doors. A rectangular throat is only an independent classified head enquiry, not an existing masonry opening.'},
  eastTurn:{xy:eastTurn,marginToRearSplitBand:northBandGap,priorY7900Margin:northBandGap-250,marginToEastFinish:ordinaryEnd-11200-full[0]/2,finiteBendsHeld:true},
  ground:{top:groundTop,bareRcGap:groundRC-groundTop,finishedCeilingGap:3100-groundTop,lowCrossoverSource:mat.pipeCrossovers.filter((x:any)=>x.level===0)},
  holds:['Five full-duty boundaries are not all existing head openings; last small ensuite remains unserved','Neither full-duty trunk nor fireclosure is selected from apparent plan clearance','New ENS3 receives actual rear fixture duties; domestic route/return, soil/waste and full connection not proven; old west terminal invalid','Do not reduce combined heat/domestic pack at shared trunk; no validated support, joints, elbows, materials, hydraulic duty, fire/acoustic/air boundary, classified doorset or complete handling path']}
 const perimeter=interiors.protectedCeilingPerimeter
 const collector=perimeter.collector
 const depth=interiors.systems.find((x:any)=>x.id==='C-U').totalDepth
 const board=perimeter.ceiling.boardTop-perimeter.ceiling.underside,web=perimeter.ceiling.webTop-perimeter.ceiling.boardTop
 const stackTop=ceiling+depth,webTop=ceiling+board+web
 const qStart=perimeter.ordinaryFinishedFace,qEnd=perimeter.actualFinishedBeamFace
 const court=roof.courtInset
 const domains=model.protectedRoofClosureDomains.rectangles.map(([id,box]:[string,number[]])=>{
  const [x,y,w,h]=box
  const ds=[Math.min(x,y,roof.shell-x,roof.shell-y),Math.min(x+w,y,roof.shell-x-w,roof.shell-y),Math.min(x,y+h,roof.shell-x,roof.shell-y-h),Math.min(x+w,y+h,roof.shell-x-w,roof.shell-y-h)]
  // The nearest court side may occur in the interior of a long
  // rectangular gallery; checking only corners misses that witness.
  const bestX=Math.min(Math.max(roof.shell/2,x),x+w),bestY=Math.min(Math.max(roof.shell/2,y),y+h)
  const maxD=Math.min(bestX,bestY,roof.shell-bestX,roof.shell-bestY)
  const minQ=Math.min(...ds,court-maxD)
  const qEdges=[{face:'outer-west',q:x},{face:'outer-south',q:y},{face:'outer-east',q:roof.shell-x-w},{face:'outer-north',q:roof.shell-y-h},
   {face:'court-west',q:court-(x+w),valid:y<roof.shell-court&&y+h>court&&x+w<=court},
   {face:'court-east',q:x-(roof.shell-court),valid:y<roof.shell-court&&y+h>court&&x>=roof.shell-court},
   {face:'court-south',q:court-(y+h),valid:x<roof.shell-court&&x+w>court&&y+h<=court},
   {face:'court-north',q:y-(roof.shell-court),valid:x<roof.shell-court&&x+w>court&&y>=roof.shell-court}]
  const perimeterEdges=qEdges.filter(e=>e.valid!==false&&e.q>=0&&e.q<qEnd).map(e=>({...e,needsSeparateReturn:true,collectorPlanOverlap:mm(Math.max(0,perimeter.actualRCFace-Math.max(e.q,qStart))),returnPlanWidth:mm(qEnd-Math.max(e.q,qStart))}))
  return {id,box,minQ:mm(minQ),grossSlopeReserve:mm(ringRoofHeightAtDistance(roof,minQ)-roof.buildDepth-stackTop),perimeterEdges,
   candidateShortSpan:Math.min(w,h),actualSeatsAccepted:false}
 })
 const qMin=Math.min(...domains.map((d:any)=>d.minQ))
 const gross=mm(ringRoofHeightAtDistance(roof,qMin)-roof.buildDepth-stackTop)
 const webConflict=intervalOverlap([ceiling+board,webTop],[collector.bottom,collector.top])
 const returnHeight=collector.bottom-ceiling
 const rawSupport=support.actual_roof.collector
 if(domains.length!==7||domains.some((d:any)=>d.minQ!==429.5)||qStart!==429.5||qEnd!==489.5||depth!==176||webConflict!==49||returnHeight!==115||collector.bottom!==rawSupport.bottom||collector.top!==rawSupport.top)throw Error('Native ceiling/collector geometry mismatch')
 const maxSpan=4000 // source C-U scope, independent maximum
 const west=walls.find(w=>w.id==='FIRST/north-corridor-west-return')!,east=walls.find(w=>w.id==='FIRST/north-corridor-east-cap')!,north=walls.find(w=>w.id==='FIRST/north-corridor-wall')!
 const corridorBox=[west.band[1],roof.shell-court+model.envelope,east.band[0]-west.band[1],north.band[0]-(roof.shell-court+model.envelope)]
 const sourceAir=eave.sections.clearBay.warmAirPolylineQZ
 const carrierTop=stackTop+(perimeter.endCarrierReservation.top-perimeter.ceiling.filletTop)
 const toolZ=tool.access.airReturnCrossingZmm
 const roofResult={status:'Physical closure not admitted; seven source domains checked, new corridor separately reserved',domains,newCorridor:{box:corridorBox,grossSlopeReserve:gross,candidateShortSpan:corridorBox[3],actualSeatsAccepted:false,scope:'New selected corridor is not one of the historical seven C-U occurrences; entire protected head/perimeter loops, doors and load path must rebind'},
  minQ:qMin,grossSlopeReserve:gross,stackTop,stack:{bottom:ceiling,depth,board,web,webTop,topFillet:depth-board-web,maxSpan},
  collector:{q:[perimeter.actualRCFace-collector.section.b,perimeter.actualRCFace],z:[collector.bottom,collector.top],actualFinishQ:qEnd,webConflict,planConflict:mm(perimeter.actualRCFace-qStart),rawSupport:'Source collector dimensions only; no relocated seat or load capacity'},
  return:{startQ:qStart,endQ:qEnd,height:returnHeight,z:[ceiling,collector.bottom],fieldStartsRoomSide:qEnd,fieldQExclusion:qEnd-qStart,carrierTop,airGap:perimeter.airReturn.horizontalZ-carrierTop,qualified:false,
   rule:'Uncut 176 field ends at actual finished collector q489.5; independently classified 115 return with all skins/backing/seals, not cantilevered 60 board, not trimmed mineral wool, not bond to ring'},
  AVCL:{sourcePathQZ:sourceAir,roofPostCollars:eave.plan.railCentresP.length,primaryFrame:eave.sections.primarySeat,sourceCarrierTop:perimeter.endCarrierReservation.top,
   tool:{receiverQ:tool.access.airReceiverCrossingQmm,z:toolZ,q:tool.access.roomSideToolRunQmm,requiredPass:tool.access.minimumToolPassHeightMm,toolToFieldOverlapZ:intervalOverlap(toolZ,[ceiling,stackTop]),airCrossingOverlap:true,lidTrial:tool.access.liftedReturnWithSeparateAirLid,oldElbowDropShortfall:tool.access.trialElbowAndToolRiseMm-tool.access.localUndersideDropReservationMm},
   scope:'Actual q550→6640→489.5→6513→429.5 path, seven separate post collars and full steel saddles only candidate, no assumed continuity across changed perimeter or tool slot.'},
  holds:['Non-ring seat and supporting substrate at EVERY field edge unproved; short-span geometry is not bearing/anchor admission','7 historical domains not a current selected-room closure schedule; new corridor requires its own closure and stair junction','All-around return continuity, classified perimeter, both faces of every portal, support/fire, thermal and AVCL sleeves unreleased','Tool path intersects proposed ceiling and air receiver; independently resealable air lid/complete classified removable access and pin operation absent','Ordinary outer-north clear-bay proof cannot transfer to protected C-U station; exact local collector and purlin station readback necessary']}
 return {mat:matResult,roof:roofResult,sourceIdentities,extraSources:matRoofSources}
}
