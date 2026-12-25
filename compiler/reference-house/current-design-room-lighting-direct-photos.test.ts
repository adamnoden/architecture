import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileOccupiedLightingGeometry} from './current-design/assemblies/room-lighting-occupied.js'
import {compareDirectLightingPhotos,directLampCase} from '../../project/ias/studies/room-lighting-direct-photometry.js'
const read=(name:string)=>JSON.parse(readFileSync(new URL('../../project/ias/studies/'+name,import.meta.url),'utf8'))
// The exact preceding source-derived geometry is a fixed regression fixture;
// the follow-up producer independently rereads actual occupied source.
const prior=read('room-lighting-system.results.json').occupied
const basis={schema:'ias-occupied-room-lighting-geometry/1',source:prior.source,rooms:prior.geometry,obstructions:prior.rooms.map((r:{roomId:string;obstructions:unknown})=>({roomId:r.roomId,obstructions:r.obstructions}))} as Parameters<typeof compileOccupiedLightingGeometry>[0]
const input=read('room-lighting-occupied-candidate.json'),config=read('room-lighting-photometry-inputs.json')
test('moving the complete outlet rewrites both endpoints without modifying the source, and stale lead is rejected',()=>{
 const b=compileOccupiedLightingGeometry(basis,input),r=compareDirectLightingPhotos(basis,input,config,[1150,3099.5,600],[-10,0],[0,-15])
 assert.deepEqual(r.baseline.occupied.station?.centreMm,[800,3075.5,600])
 assert.deepEqual(r.direct.occupied.station?.centreMm,[1150,3099.5,600])
 assert.deepEqual(r.direct.occupied.lamp?.leadRouteMm[0],[1150,3099.5,600])
 assert.equal(r.direct.occupied.lamp?.state,'route-screen-only')
 assert.deepEqual(r.trial.occupied.lamp?.connectionMm,[584.5,2800.5,0])
 assert.equal(r.staleLead.occupied.lamp?.state,'blocked')
 assert.ok(r.staleLead.occupied.lamp?.issues.includes('ROUTE_STATION_ENDPOINT_STALE'))
 assert.deepEqual(compileOccupiedLightingGeometry(basis,input),b)
 assert.equal(r.physicalAcceptance,false)
 assert.equal(r.operationalSourceVerified,false)
})
test('direct task samples retain unchanged desk/kitchen optics; shifted chair changes observer and source identity only',()=>{
 const r=compareDirectLightingPhotos(basis,input,config,[1150,3099.5,600],[-10,0],[0,-15])
 assert.equal(r.kitchenUnchanged,true)
 assert.notEqual(r.baseline.photometry.dependencyDigest,r.trial.photometry.dependencyDigest)
 const desk=(v:typeof r.baseline.photometry)=>v.checks.find(c=>c.taskId==='study/desk-reading')!
 assert.deepEqual(desk(r.baseline.photometry).scenarios,desk(r.trial.photometry).scenarios)
 assert.notDeepEqual(desk(r.baseline.photometry).glareSightlines,desk(r.trial.photometry).glareSightlines)
 assert.equal(r.chair.after[1],r.chair.before[1]-15)
 const b=compileOccupiedLightingGeometry(basis,input)
 assert.throws(()=>directLampCase(input,b,[1150,3099.5,700],[0,0]),/PREDECESSOR_MISMATCH/)
 const bad=structuredClone(input); bad.rooms[0].lamps.find((v:{id:string})=>v.id==='study/floor-arrival').leadRouteMm[0][0]+=1
 assert.throws(()=>directLampCase(bad,b,[1150,3099.5,600],[0,0]),/PREDECESSOR_ENDPOINT_MISMATCH/)
})
