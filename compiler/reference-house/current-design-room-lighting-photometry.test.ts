import {test} from 'node:test'
import assert from 'node:assert/strict'
import {admitRoomPhotometryInput,compareRoomLightingPhotometry,directHorizontalLux,segmentOccluded,type RoomPhotometryInput} from './current-design/assemblies/room-lighting-photometry.js'
import {deriveRoomLightingGeometry,type RoomLightingGeometry,type RoomLightingCase} from './current-design/assemblies/room-lighting.js'
import type {compileOccupiedLightingGeometry} from './current-design/assemblies/room-lighting-occupied.js'

// Pure synthetic analytic fixture, not an as-built room or detached occupied authority.
const geometry:RoomLightingGeometry={
  roomId:'GROUND/PHOTOMETRY-TEST',domain:'occupied-room-bands',boxes:[[0,0,3000,3000]],clearHeightMm:3200,
  hosts:[{hostId:'GROUND/test-west',host:{from:[-62.5,3000],to:[-62.5,0],reference:'centreline',assemblyId:'assembly/RH-PART-DRY-01'},requiredInsetMm:62.5}],openings:[]
}
const room:RoomLightingCase['rooms'][number]={
  roomId:geometry.roomId,stations:[{id:'outlet',hostWallId:'GROUND/test-west',alongMm:500,faceInsetMm:62.5,zMm:500,accessWidthMm:200,accessDepthMm:100}],
  lamps:[{id:'lamp',kind:'portable',positionMm:[1000,1000,2000],connectionMm:[1000,1000,0],stationId:'outlet',leadRouteMm:[[0,500,500],[0,500,0],[1000,500,0],[1000,1000,0]],maxLeadMm:3000}],
  tasks:[{id:'read',positionMm:[1000,1000,1000],preferredLampIds:['lamp'],maxDistanceMm:4000}],
  obstructions:[{id:'desk',boxMm:[800,800,1200,1200]},{id:'chair',boxMm:[800,1400,1200,1800]}]
}
const config:RoomPhotometryInput={schema:'ias-room-photometry-input/1',units:'mm-cd-lux',rooms:[{roomId:geometry.roomId,
  sources:[{lampId:'lamp',peakCd:600,exponent:1,aim:{kind:'down'}}],
  checks:[{taskId:'read',supportId:'desk',offsetsXMm:[-100,0,100],offsetsYMm:[-100,0,100],averageTargetLux:500,minimumTargetLux:200,
    observer:{anchor:{kind:'furniture',id:'chair'},offsetMm:[0,0,1200]},
    scenarios:[{id:'clear-full',scales:[],occluders:[]},{id:'off',scales:[{lampId:'lamp',fraction:0}],occluders:[]},{id:'shadow',scales:[],occluders:[{id:'opaque',anchor:{kind:'task',id:'read'},minMm:[-150,-150,100],maxMm:[150,150,400]}]}]}]}]}
function result(g=geometry,r=room,input=config){
  const compiled=deriveRoomLightingGeometry(g,r)
  assert.ok('roomBoxesMm' in compiled)
  const occupied={status:'comparison',source:{geometryDigest:'synthetic-test-only'},rooms:[compiled]} as unknown as ReturnType<typeof compileOccupiedLightingGeometry>
  const comparison=compareRoomLightingPhotometry(occupied,input)
  const resolved=comparison.rooms[0]
  assert.ok(resolved&&'checks' in resolved)
  return resolved
}
test('direct cosine power samples obey analytic axial, oblique and behind-hemisphere conditions',()=>{
  assert.equal(directHorizontalLux([0,0,1000],[0,0,-1],[0,0,0],100,1)?.lux,100)
  assert.ok(Math.abs(directHorizontalLux([0,0,1000],[0,0,-1],[1000,0,0],100,1)!.lux-25)<1e-12)
  assert.equal(directHorizontalLux([0,0,0],[0,0,-1],[0,0,1000],100,1)?.lux,0)
  assert.equal(directHorizontalLux([0,0,0],[0,0,-1],[0,0,0],100,1),null)
})
test('slab intersection distinguishes blocker from off-ray volume and treats contact conservatively',()=>{
  const box={minMm:[-10,-10,10] as const,maxMm:[10,10,20] as const}
  assert.equal(segmentOccluded([0,0,0],[0,0,30],box),true)
  assert.equal(segmentOccluded([10,0,0],[10,0,30],box),true)
  assert.equal(segmentOccluded([11,0,0],[11,0,30],box),false)
  assert.equal(segmentOccluded([0,0,0],[0,0,5],box),false)
})
test('task samples recompute when light is off, body occludes and point source moves',()=>{
  const base=result(),sc=base.checks[0].scenarios
  assert.equal(sc[0].state,'meets-selected-direct-hypothesis')
  assert.equal(sc[1].statistics?.averageLux,0)
  assert.equal(sc[2].statistics?.averageLux,0)
  assert.equal(sc[2].grid[0].sources[0].blockers[0],'opaque')
  const moved=result(geometry,{...room,lamps:[{...room.lamps[0],positionMm:[1000,1000,2900]}]})
  assert.equal(moved.checks[0].scenarios[0].state,'below-selected-direct-hypothesis')
  assert.notEqual(moved.dependencyDigest,base.dependencyDigest)
})
test('room boundary edits withdraw task grids, not only source hash',()=>{
  const base=result()
  const edited=result({...geometry,boxes:[[0,0,1050,3000]]})
  assert.notEqual(edited.dependencyDigest,base.dependencyDigest)
  assert.ok(edited.checks[0].issues.includes('TASK_GRID_OUTSIDE_ROOM'))
  assert.equal(edited.checks[0].scenarios[0].statistics,null)
  const clipped=result({...geometry,boxes:[[0,0,3000,900],[0,1100,3000,3000],[0,900,1050,1100],[1150,900,3000,1100]]})
  assert.ok(clipped.checks[0].issues.includes('TASK_GRID_ROOM_DISCONTINUITY'))
})
test('absent support or missing occupied authority withholds results; malformed inputs rejected',()=>{
  assert.equal(result(geometry,{...room,obstructions:[room.obstructions[1]]}).checks[0].scenarios[0].state,'withheld')
  assert.equal(compareRoomLightingPhotometry({status:'unavailable',rooms:[]},config).status,'unavailable')
  assert.throws(()=>admitRoomPhotometryInput({...config,units:'feet'}),/UNSUPPORTED_INPUT/)
  assert.throws(()=>admitRoomPhotometryInput({...config,rooms:[{...config.rooms[0],checks:[{...config.rooms[0].checks[0],offsetsXMm:[-100,0,1]}]}]}),/UNSUPPORTED_INPUT/)
})
