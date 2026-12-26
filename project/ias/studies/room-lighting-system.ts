import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readGeorgianDesignSnapshot} from '../../../compiler/reference-house/current-design/georgian-source.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {compileRoomLighting,deriveRoomLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting.js'
import {readOccupiedLightingGeometry,compileOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {drawRoomLightingPlans,drawRoomLightingService,drawTaskSections,type RoomDrawing,type Box,type XY,type XYZ} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-drawing.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
const path=(name:string)=>new URL(name,import.meta.url)
const read=(name:string):unknown=>JSON.parse(readFileSync(path(name),'utf8'))
const root=new URL('../../../',import.meta.url)
const current=resolveCurrentDesign(readGeorgianDesignSnapshot())
const nominal=compileRoomLighting(current,read('room-lighting-candidate.json'))
const studySource=readStudyLightingSection()
const occupiedCase=read('room-lighting-occupied-candidate.json')
const basis=readOccupiedLightingGeometry(current,studySource)
const occupied=compileOccupiedLightingGeometry(basis,occupiedCase)
const service=deriveStudyRoomLightingService(studySource,read('room-lighting-service-inputs.json') as ServiceChoice)
if(process.argv.includes('--write'))writeFileSync(path('room-lighting-service.results.json'),JSON.stringify(service,null,2)+'\n')
else assert.deepEqual(service,read('room-lighting-service.results.json'),'Service source replay differs from receipt')
assert.equal(service.source.occupiedBindingDigest,occupied.source.bindingDigest,'Service receipt must cite this occupied binding')
type Result=ReturnType<typeof deriveRoomLightingGeometry>
function plan(r:Result):RoomDrawing{
 if(r.status==='unavailable')throw Error(r.code)
 const openings=r.openings.flatMap(o=>o.cuts.map(c=>{
   const axis=o.axis,normal=axis===0?1:0,n=o.centerPlanMm[normal]
   const faces=r.roomBoxesMm.filter(b=>b[axis]<c.high&&b[axis+2]>c.low).map(b=>c.inward===1?b[normal]:b[normal+2]).filter(v=>c.inward*(v-n)>=0)
   if(!faces.length)throw Error('Opening has no roomward face '+o.id)
   const f=faces.sort((a,b)=>Math.abs(a-n)-Math.abs(b-n))[0]
   const a:XY=axis===0?[c.low,f]:[f,c.low],b:XY=axis===0?[c.high,f]:[f,c.high]
   return{id:o.id,kind:o.kind,a,b,widthMm:c.high-c.low}
 }))
 const study=r.roomId==='GROUND/G-STUDY'
 const accessBoxes=study?[service.localOpenRoute.newStation.usePlanMm as unknown as Box,service.localOpenRoute.newStation.operatorPlanMm as unknown as Box,service.receivers.study.planMm as unknown as Box]:r.stations.filter(s=>s.id==='kitchen/high-accessible-feed'&&s.accessBoxMm).map(s=>s.accessBoxMm!)
 return{name:study?'Study':'Kitchen / dining',bands:r.roomBoxesMm,openings,
   furniture:r.obstructions.map(o=>({id:o.id,box:o.boxMm})),lamps:r.lamps.map(l=>({id:l.id,kind:l.kind,at:l.positionMm})),
   tasks:r.tasks.map(t=>({id:t.id,at:t.positionMm})),stations:r.stations.flatMap(s=>s.centreMm?[{id:s.id,at:s.centreMm}]:[]),
   leads:r.lamps.filter(l=>l.kind==='portable').map(l=>l.leadRouteMm),accessBoxes,
   notes:study?['South and west aperture witnesses; ordinary local controls.','Low outlet access shown dashed; high feed retained and held.','Desk and arrival roles remain separate.']:['North and east aperture witnesses; no portable flex at prep.','Ceiling task comparison at table; fixed feed still unqualified.','Both working sides and hot/wet stations require a use trial.']}
}
const a=service.localOpenRoute.newStation,b=service.lowBoundary
const planDepth=(v:readonly number[])=>v[3]-v[1]
const p:XYZ=[a.outlet[0],a.outlet[1],a.outlet[2]]
const serviceSvg=drawRoomLightingService({
 name:'Study low outlet and low straight boundary',outlet:p,plugHeightMm:a.plugZRangeMm[1]-a.plugZRangeMm[0],
 plugDepthMm:planDepth(a.withdrawnPlanMm),installedDepthMm:planDepth(a.installedPlanMm),withdrawalMm:a.normalDepthMm-planDepth(a.withdrawnPlanMm),operatingDepthMm:a.useDepthMm,
 faceDepthMm:service.localOpenRoute.directNormalFinishOffsetMm,highLighting:[b.previousAxisXZMm[0],b.finishFacesYMm[0],b.previousAxisXZMm[1]],
 highSocket:[b.retainedAdjacentAxisXZMm[0],b.finishFacesYMm[0],b.retainedAdjacentAxisXZMm[1]],status:a.status,reachReserveMm:a.reachReserveMm,low:b,
 stages:[{title:a.supportedSequence[0].phase,note:'Lamp on its base; disconnect at exposed outlet.'},{title:a.supportedSequence[1].phase,note:'Grip plug; draw roomward without disturbing lining.'},{title:a.supportedSequence[2].phase,note:'Keep appliance upright; gather and separately support flex.'},{title:a.supportedSequence[3].phase,note:'Replace source in place or move a tested complete appliance.'},{title:a.supportedSequence[4].phase,note:'Seat replacement, restore cord route and ordinary controls.'}]
},a.applicabilityDigest)
const inputs=['project/ias/studies/room-lighting-candidate.json','project/ias/studies/room-lighting-occupied-candidate.json','project/ias/studies/room-lighting-service-inputs.json','project/ias/studies/room-lighting-service.results.json','compiler/reference-house/current-design/assemblies/room-lighting.ts','compiler/reference-house/current-design/assemblies/room-lighting-occupied.ts','compiler/reference-house/current-design/assemblies/room-lighting-service.ts','compiler/reference-house/current-design/assemblies/room-lighting-drawing.ts','project/ias/studies/room-lighting-service.ts','project/ias/studies/room-lighting-system.ts']
const sourceHashes=Object.fromEntries(inputs.map(f=>[f,createHash('sha256').update(readFileSync(new URL(f,root))).digest('hex')]))
const identity=createHash('sha256').update(JSON.stringify({sourceHashes,occupied,nominal})).digest('hex')
const getRoom=(rows:typeof occupied.rooms,id:string)=>{const r=rows.find(x=>x.roomId===id);if(!r||r.status==='unavailable')throw Error('Missing replay room '+id);return r}
const ref=getRoom(occupied.rooms,'GROUND/G-STUDY')
const editBase={schema:'ias-occupied-room-lighting-edit/1' as const,sourceGeometryDigest:basis.source.geometryDigest}
const windowEdit=compileOccupiedLightingGeometry(basis,occupiedCase,{...editBase,edits:[{kind:'resize-opening',openingId:'GROUND/south-window-0',valueMm:1020}]})
const doorEdit=compileOccupiedLightingGeometry(basis,occupiedCase,{...editBase,edits:[{kind:'move-opening',openingId:'GROUND/study-door',valueMm:1200}]})
assert.deepEqual(getRoom(occupied.rooms,'GROUND/G-KITCHEN'),getRoom(windowEdit.rooms,'GROUND/G-KITCHEN'))
assert.equal(getRoom(windowEdit.rooms,'GROUND/G-STUDY').daylight.windowContactWidthMm,ref.daylight.windowContactWidthMm+20)
assert.ok(getRoom(doorEdit.rooms,'GROUND/G-STUDY').stations.find(s=>s.id==='study/arrival-outlet')?.issues.includes('APERTURE_PLAN_OVERLAP'))
const editWitness={window:{beforeMm:ref.daylight.windowContactWidthMm,afterMm:getRoom(windowEdit.rooms,'GROUND/G-STUDY').daylight.windowContactWidthMm,changed:windowEdit.changed},door:{changed:doorEdit.changed,arrivalStation:getRoom(doorEdit.rooms,'GROUND/G-STUDY').stations.find(s=>s.id==='study/arrival-outlet')}}
const result={schema:'ias-room-lighting-system-result/1',identity,scope:'candidate only; nominal and occupied results independent',sourceHashes,nominal,occupied,editWitness,serviceReceipt:a.applicabilityDigest,retainedOutletReceipt:service.appliance.applicabilityDigest,lowBoundaryReceipt:b.applicabilityDigest}
const taskSections=occupied.rooms.map(r=>{
 if(r.status==='unavailable')throw new Error(r.code)
 const study=r.roomId==='GROUND/G-STUDY'
 const task=r.tasks.find(t=>t.id===(study?'study/desk-reading':'kitchen/central-prep'))
 const lamp=r.lamps.find(l=>l.id===(study?'study/desk-task':'kitchen/table-task'))
 const support=r.obstructions.find(o=>o.id===(study?'study-desk':'dining-table1200x800'))
 if(!task||!lamp||!support)throw Error('Missing task/support source for '+r.roomId)
 return{name:study?'01   Desk task':'02   Central kitchen prep',lamp:lamp.positionMm,connection:lamp.connectionMm,task:task.positionMm,clearHeightMm:r.clearHeightMm,supportBox:support.boxMm,note:study?'Shield source from seated eye and reflective screen.':'Keep fixed task source independent; no portable cord across table.'}
})
const outputs={
 'room-lighting-system.results.json':JSON.stringify(result,null,2)+'\n',
 'room-lighting-system-plan.svg':drawRoomLightingPlans(occupied.rooms.map(plan),identity),
 'room-lighting-system-service.svg':serviceSvg,
 'room-lighting-system-tasks.svg':drawTaskSections(taskSections,identity)
}
for(const [name,value] of Object.entries(outputs)){
 if(process.argv.includes('--write'))writeFileSync(path(name),value)
 else assert.equal(readFileSync(path(name),'utf8'),value,'Stale lighting system output '+name)
}
