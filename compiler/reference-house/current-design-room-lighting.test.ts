import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readGeorgianDesignSnapshot} from './current-design/georgian-source.js'
import {resolveCurrentDesign} from './current-design/resolve.js'
import {applyDesignEdit,beginDesignEdit,editBase} from './current-design/edit.js'
import {admitDesignSnapshot} from './current-design/snapshot.js'
import {admitRoomLightingCase,compileRoomLighting,compareRoomLightingResults,deriveRoomLighting} from './current-design/assemblies/room-lighting.js'
const baseline=readGeorgianDesignSnapshot()
const input=()=>JSON.parse(readFileSync(new URL('../../project/ias/studies/room-lighting-candidate.json',import.meta.url),'utf8'))
const room=(r:ReturnType<typeof deriveRoomLighting>,id:string)=>{
  const x=r.rooms.find(r=>r.roomId===id);assert.ok(x&&x.status!=='unavailable');return x
}
const study='GROUND/G-STUDY',kitchen='GROUND/G-KITCHEN'

test('nominal rooms derive source aperture widths, task distances and explicit route and access dimensions',()=>{
  const r=deriveRoomLighting(baseline,input()),s=room(r,study),k=room(r,kitchen)
  assert.ok(s.areaM2>0&&k.areaM2>0)
  assert.ok(s.openings.length>=3)
  assert.equal(s.stations.find(x=>x.id==='study/desk-outlet')?.centreMm?.[0],452.5)
  assert.ok(s.lamps.every(l=>l.actualLeadMm>0))
  assert.ok(s.tasks.every(t=>t.distances.every(d=>d.operationalSourceVerified===false)))
  assert.ok(k.lamps.filter(l=>l.kind==='fixed-task').every(l=>l.feedQualification.includes('not qualified')))
})
test('ordinary authored window and door edits recalculate room-specific outputs and withdraw findings',()=>{
  const candidate=input(),prior=deriveRoomLighting(baseline,candidate)
  const start=beginDesignEdit(baseline,'lighting-tests','SPECIMEN-LIGHTING-WINDOW')
  const w=baseline.storeys.GROUND.openings.find(o=>o.id==='GROUND/south-window-0')!
  const changed=applyDesignEdit(start,{schema:'current-design-edit/1',units:'mm',base:editBase(start),operations:[{kind:'resize-opening',level:'GROUND',openingId:w.id,hostWallId:w.hostWallId,widthMm:w.widthMm+20}]},[])
  assert.equal(changed.status,'applied');if(changed.status!=='applied')return
  const result=compileRoomLighting(resolveCurrentDesign(changed.state.design),candidate)
  assert.equal(room(result,study).daylight.windowContactWidthMm,room(prior,study).daylight.windowContactWidthMm+20)
  assert.equal(result.occupiedEvidence.selectedBindingDigests,null)
  assert.deepEqual(room(result,kitchen),room(prior,kitchen))
  assert.deepEqual(compareRoomLightingResults(prior,result).map(x=>x.state),['withdrawn-for-changed-or-unavailable-inputs','unchanged-comparison-inputs'])
  const d=baseline.storeys.GROUND.openings.find(o=>o.id==='GROUND/study-door')!
  const moved=applyDesignEdit(start,{schema:'current-design-edit/1',units:'mm',base:editBase(start),operations:[{kind:'move-opening',level:'GROUND',openingId:d.id,hostWallId:d.hostWallId,centreMm:2350}]},[])
  assert.equal(moved.status,'applied');if(moved.status!=='applied')return
  const newRoom=room(deriveRoomLighting(moved.state.design,candidate),study)
  assert.notDeepEqual(newRoom.openings.find(o=>o.id===d.id)?.doorApproachBoxesMm,room(prior,study).openings.find(o=>o.id===d.id)?.doorApproachBoxesMm)
  assert.ok(newRoom.stations.find(s=>s.id==='study/arrival-switch')?.issues.includes('APERTURE_PLAN_OVERLAP'))
})
test('room and station changes affect geometry, not merely identity; invalid and missing inputs fail closed',()=>{
  const c=input(),prior=deriveRoomLighting(baseline,c),s=baseline.storeys.GROUND
  const narrowed=admitDesignSnapshot({...baseline,source:{kind:'contrast-specimen',id:'SPECIMEN-LIGHTING-ROOM',state:'candidate'},storeys:{...baseline.storeys,GROUND:{...s,rooms:s.rooms.map(r=>r.id===study?{...r,boxes:r.boxes.map((b,i)=>i===1?{...b,depth:b.depth-300}:b)}:r)}}})
  const next=deriveRoomLighting(narrowed,c)
  assert.ok(room(next,study).areaM2<room(prior,study).areaM2)
  assert.ok(room(next,study).stations.some(s=>s.state==='blocked'))
  assert.deepEqual(room(next,kitchen),room(prior,kitchen))
  const lampFailed=input()
  lampFailed.rooms[0].lamps=lampFailed.rooms[0].lamps.filter((l:{id:string})=>l.id!=='study/desk-task')
  assert.ok(room(deriveRoomLighting(baseline,lampFailed),study).tasks.find(t=>t.id==='study/desk-reading')?.issues.includes('TASK_LAMP_REFERENCE_MISSING'))
  const entersWall=input()
  entersWall.rooms[0].lamps[0].leadRouteMm.splice(1,0,[50,800,600])
  assert.ok(room(deriveRoomLighting(baseline,entersWall),study).lamps[0].issues.includes('ROUTE_ENTERS_NOMINAL_WALL_RESERVATION'))
  c.rooms[0].stations[0].alongMm+=300
  const station=deriveRoomLighting(baseline,c)
  assert.ok(room(station,study).lamps[0].issues.includes('ROUTE_STATION_ENDPOINT_STALE'))
  assert.deepEqual(room(station,kitchen),room(prior,kitchen))
  c.rooms[0].stations[0].hostWallId='GROUND/unknown-wall'
  assert.equal(room(deriveRoomLighting(baseline,c),study).stations[0].issues[0],'HOST_MISSING')
  c.rooms[0].stations[0].faceInsetMm=NaN
  assert.throws(()=>admitRoomLightingCase(c),/UNSUPPORTED_INPUT/)
})

test('occupied actual room and aperture candidate edits are separately scoped; stale physical results withheld',async()=>{
  const {readOccupiedLightingGeometry,compileOccupiedLightingGeometry,compileOccupiedRoomLighting}=await import('./current-design/assemblies/room-lighting-occupied.js')
  const c=JSON.parse(readFileSync(new URL('../../project/ias/studies/room-lighting-occupied-candidate.json',import.meta.url),'utf8'))
  const basis=readOccupiedLightingGeometry(resolveCurrentDesign(baseline)),reference=compileOccupiedLightingGeometry(basis,c)
  const prior=reference.rooms.find(r=>r.roomId===study)
  assert.ok(prior&&prior.status!=='unavailable')
  assert.equal(prior.clearHeightMm,3100)
  assert.equal(prior.roomBoxesMm.length,5)
  assert.ok(prior.daylight.windowContactWidthMm>=3000)
  assert.equal(prior.stations.find(r=>r.id==='study/desk-outlet')?.centreMm?.[0],537.5)
  assert.equal(reference.occupiedPhysicalEvidence.state,'withheld')
  const change={schema:'ias-occupied-room-lighting-edit/1' as const,sourceGeometryDigest:basis.source.geometryDigest,edits:[{kind:'resize-opening' as const,openingId:'GROUND/south-window-0' as const,valueMm:1020}]}
  const next=compileOccupiedLightingGeometry(basis,c,change)
  const after=next.rooms.find(r=>r.roomId===study)
  assert.ok(after&&after.status!=='unavailable')
  assert.equal(after.daylight.windowContactWidthMm,prior.daylight.windowContactWidthMm+20)
  assert.deepEqual(reference.rooms.find(r=>r.roomId===kitchen),next.rooms.find(r=>r.roomId===kitchen))
  assert.equal(next.changed[0].state,'withdrawn-for-changed-or-unavailable-inputs')
  const movedDoor=compileOccupiedLightingGeometry(basis,c,{...change,edits:[{kind:'move-opening',openingId:'GROUND/study-door',valueMm:1200}]})
  const doorRoom=movedDoor.rooms.find(r=>r.roomId===study);assert.ok(doorRoom&&doorRoom.status!=='unavailable')
  assert.ok(doorRoom.stations.find(x=>x.id==='study/arrival-outlet')?.issues.includes('APERTURE_PLAN_OVERLAP'))
  const narrower=compileOccupiedLightingGeometry(basis,c,{...change,edits:[{kind:'replace-room-bands',roomId:study,boxes:prior.roomBoxesMm.map(b=>[b[0]+50,b[1],b[2],b[3]])}]})
  const narrow=narrower.rooms.find(r=>r.roomId===study);assert.ok(narrow&&narrow.status!=='unavailable');assert.ok(narrow.areaM2<prior.areaM2)
  assert.throws(()=>compileOccupiedLightingGeometry(basis,c,{...change,sourceGeometryDigest:'stale'}),/STALE_OR_INVALID/)
  const nominalDraft=beginDesignEdit(baseline,'lighting-draft','SPECIMEN-LIGHTING-DRAFT').design
  assert.equal(compileOccupiedRoomLighting(resolveCurrentDesign(nominalDraft),c).status,'unavailable')
})
