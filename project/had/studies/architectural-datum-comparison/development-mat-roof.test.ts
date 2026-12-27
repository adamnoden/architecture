import {test} from 'node:test'
import assert from 'node:assert/strict'
import {developmentWalls} from './development-layout.js'
import {readBoundOccupiedServices} from '../../../../compiler/reference-house/current-design/occupied-services.js'
import {readCurrentDesignResolution} from '../../../../compiler/reference-house/current-design/resolve.js'
import {developMatRoof} from './development-mat-roof.js'
const model:any=readBoundOccupiedServices(readCurrentDesignResolution()).house.model
const r=model.roofDevelopment
const roof={shell:model.shell,courtInset:model.court[0],ridgeInset:r.ridgeInset,overhang:r.overhang,eaves:r.eavesDatum,pitchDeg:r.pitch,buildDepth:r.totalVertical}
const walls=developmentWalls()
const d=developMatRoof(model,walls,roof)

test('native packet duty, complete swept plan comparison and five full boundaries',()=>{
 assert.deepEqual(d.mat.packets.heat,[243,134])
 assert.deepEqual(d.mat.packets.domestic,[315,124])
 assert.deepEqual(d.mat.packets.full,[320,260])
 assert.deepEqual(d.mat.fullDutyBoundaries.map(x=>x.margin),[290,365,327.5,290,null])
 assert.equal(d.mat.fullDutyBoundaries[4].solid,true)
 assert.ok(d.mat.routes.every(x=>!x.solidWallHits.length&&!x.enclosureHits.length))
 assert.ok(d.mat.routes.filter(x=>x.packet.join()==='243,134').every(x=>x.duties.join()==='heat'))
 assert.ok(d.mat.routes.every(x=>x.packet.join()!=='315,124')) // no separated domestic loop authorised yet
 assert.equal(d.mat.eastTurn.marginToRearSplitBand,323)
 assert.equal(d.mat.eastTurn.priorY7900Margin,73)
 assert.equal(d.mat.ground.bareRcGap,320)
})

test('all three door height trials still require reauthored heads',()=>{
 for(const c of d.mat.fullDutyBoundaries.slice(0,4)){
  assert.deepEqual(c.headComparison.map(x=>x.requiredIntrados),[6355,6289,6309])
  assert.ok(c.headComparison.every(x=>x.oldIntradosMargin!==null&&x.oldIntradosMargin<0&&!x.admission))
 }
})

test('blocked selected door falsifies complete MAT packet fit',()=>{
 const changed=walls.map(w=>w.id==='FIRST/north-corridor-wall'?{...w,holes:w.holes.filter(h=>h[0]>5000)}:w)
 const bad=developMatRoof(model,changed,roof)
 assert.ok(bad.mat.routes.find(x=>x.id==='upper-front-west')!.solidWallHits.length>0)
 assert.equal(bad.mat.fullDutyBoundaries[1].solid,true)
})

test('seven physical roof footprints, field overlap, independent return and tool conflict',()=>{
 assert.equal(d.roof.domains.length,7)
 assert.ok(d.roof.domains.every((x:any)=>x.minQ===429.5&&x.grossSlopeReserve===146.818&&!x.actualSeatsAccepted))
 assert.equal(d.roof.collector.webConflict,49)
 assert.equal(d.roof.collector.planConflict,33)
 assert.deepEqual(d.roof.return.z,[6425,6540])
 assert.equal(d.roof.return.height,115)
 assert.equal(d.roof.return.fieldStartsRoomSide,489.5)
 assert.equal(d.roof.AVCL.tool.toolToFieldOverlapZ,29)
 assert.equal(d.roof.AVCL.tool.requiredPass,56)
 assert.equal(d.roof.newCorridor.actualSeatsAccepted,false)
 const incomplete=structuredClone(model)
 incomplete.protectedRoofClosureDomains.rectangles.pop()
 assert.throws(()=>developMatRoof(incomplete,walls,roof),/geometry mismatch/)
})

test('coordinated actual relocated wet and emitter source leaves no inherited wet terminal in Bed4',async()=>{
 const {developmentBasis}=await import('./development-basis.js')
 const {developRooms}=await import('./development-rooms.js')
 const b=developmentBasis(),c={...b.c,data:{...b.c.data,upperWalls:b.upperWalls,development:b.development}}
 const rooms=developRooms(b.model,c),joined=developMatRoof(b.model,b.upperWalls,c.data.roof,rooms)
 assert.equal(joined.mat.movedWet,true)
 assert.equal(joined.mat.fixtureMoves.length,3)
 assert.ok(joined.mat.fixtureMoves.every((x:any)=>x.newRoom==='ENS3'&&!x.newRouteAccepted))
 assert.ok(joined.mat.retiredWestWetPath)
 assert.equal(joined.mat.heatStops.length,2)
 assert.ok(joined.mat.routes.filter(r=>r.id.includes('independent-heat')).every(r=>r.duties.join()==='heat'&&r.packet.join()==='243,134'&&!r.solidWallHits.length&&!r.enclosureHits.length))
 assert.equal(joined.mat.fullDutyBoundaries.length,5)
})
