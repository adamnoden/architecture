import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {deriveCurrentHouse} from './current-house.mjs'
import {defaultAccessStudy,evaluateDetachedPavilionAccess,frontAccessFromModel,westWalkwayControl} from './detached-pavilion-access.mjs'

const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'))
const m=deriveCurrentHouse().model
const threshold=read('mat/studies/plant-threshold.json')
const mat=read('mat/studies/whole-house-service-baseline.json')
const rwt=read('rwt/studies/selected-receiving-interface.json')
const stage=m.archOpeningRegister.GROUND.find(o=>o.id==='east-window-0').serviceHead.renewal.stage
const [x0,x1,y0,y1]=threshold.dock.plan
const fixture={
  ...frontAccessFromModel(m),
  protectedPlan:{dock:[x0,y0,x1-x0,y1-y0],heatPump:mat.heat.outdoorStation.reservedClearSite,
    eastReceiver:rwt.east.receiverBounds,eastSpill:rwt.east.blockedOutletSpill.requiredContinuation,
    utilityStage:[m.shell+stage.outwardNormalMM[0],stage.alongMM[0],stage.outwardNormalMM[1]-stage.outwardNormalMM[0],stage.alongMM[1]-stage.alongMM[0]]},
  pavilion:{body:[14500,0,3450,2100],workDepth:1800,wallReservation:200,divider:100,storeBayWidth:1650},
  store:{movingWidth:950,movingHeight:2250,doorWidth:1000,doorHeight:2300,settingEach:25},
  buffer:{movingWidth:600,movingHeight:2250,doorWidth:700,doorHeight:2300,settingEach:25},
  utilityExclusions:[{id:'trial-wet-pull-and-rest',rect:[12500,-4675,600,5555]}]
}

test('source-bound east detour and straight cargo reservations with no operational promotion',()=>{
  const r=evaluateDetachedPavilionAccess(fixture)
  assert.deepEqual(r.diagnostics,[])
  assert.equal(r.walkway.pathLength,22825)
  assert.equal(r.walkway.exclusionGaps['trial-wet-pull-and-rest'],50)
  assert.equal(r.walkway.exclusionGaps.working,50)
  assert.equal(r.walkway.postMinClear,12.5)
  assert.equal(r.walkway.postOuterReserve,12.5)
  assert.equal(r.walkway.sourceRamp.slopingRun,36000)
  assert.equal(r.walkway.coveredFromThresholdProved,false)
  assert.equal(r.cargo.minimumClearWorkingDepth,1775)
  assert.equal(r.cargo.equipment.store.actorRestReserve,25)
  assert.equal(r.cargo.equipment.buffer.actorRestReserve,200)
  assert.equal(r.cargo.equipment.store.sideActorReserve,-325)
  assert.equal(r.cargo.equipment.buffer.sideActorReserve,-325)
  assert.equal(r.controlledApproach.waitToCargo.buffer,50)
  assert.equal(r.completeAccessProved,false)
  assert.equal(r.operationalPermission,false)
})

test('adverse west route and old working strip fail independently',()=>{
  const west=evaluateDetachedPavilionAccess({...fixture,walkway:westWalkwayControl})
  assert.ok(west.walkway.exclusionGaps['trial-wet-pull-and-rest']<0)
  assert.ok(west.diagnostics.includes('walkway-protected-plan-contact'))
  const oldEast=evaluateDetachedPavilionAccess({...fixture,walkway:{centres:[[6000,-1500],[6000,-5250],[18775,-5250],[18775,550]]}})
  assert.equal(oldEast.walkway.exclusionGaps['trial-wet-pull-and-rest'],-200)
  assert.ok(oldEast.diagnostics.includes('walkway-protected-plan-contact'))
  const shallow=evaluateDetachedPavilionAccess({...fixture,pavilion:{...fixture.pavilion,workDepth:1500}})
  assert.equal(shallow.cargo.equipment.store.actorRestReserve,-275)
  assert.equal(shallow.cargo.equipment.buffer.actorRestReserve,-100)
  assert.ok(shallow.diagnostics.includes('store-ahead-actor-not-clear'))
  assert.ok(shallow.diagnostics.includes('buffer-ahead-actor-not-clear'))
})

test('moving actual front door or wet rest, narrower route, near rest and side arrival reject',()=>{
  const moved=structuredClone(m)
  moved.archOpeningRegister.GROUND.find(o=>o.id==='front-door').centre+=500
  assert.ok(evaluateDetachedPavilionAccess({...fixture,...frontAccessFromModel(moved)}).diagnostics.includes('walkway-front-join'))
  const wet=[{id:'extended-trial-rest',rect:[12500,-4750,600,5630]}]
  assert.ok(evaluateDetachedPavilionAccess({...fixture,utilityExclusions:wet}).diagnostics.includes('walkway-protected-plan-contact'))
  assert.ok(evaluateDetachedPavilionAccess({...fixture,walkway:{clearWidth:1150}}).diagnostics.includes('walkway-clear-width'))
  assert.ok(evaluateDetachedPavilionAccess({...fixture,cargo:{restOffsetY:-400}}).diagnostics.includes('store-first-rest-not-clear'))
  assert.ok(evaluateDetachedPavilionAccess({...fixture,cargo:{waitingOffsetX:-250}}).diagnostics.includes('controlled-approach-contact'))
})

test('reject ownership shortcuts and fabrication of external evidence',()=>{
  for(const patch of [{utilityCarrier:true},{sharedStructure:true},{enclosed:true},{roofRunoffToExistingReceiver:true}]){
    assert.ok(evaluateDetachedPavilionAccess({...fixture,walkway:patch}).diagnostics.includes('walkway-independence'))
  }
  assert.ok(evaluateDetachedPavilionAccess({...fixture,cargo:{simultaneousExchanges:true}}).diagnostics.includes('cargo-sequence-independence'))
  assert.throws(()=>evaluateDetachedPavilionAccess({...fixture,walkway:{siteGradeZ:0}}),/external evidence/)
  assert.throws(()=>evaluateDetachedPavilionAccess({...fixture,cargo:{actualSupport:'assumed guide'}}),/external evidence/)
  assert.equal(defaultAccessStudy.walkway.actualFoundation,null)
})
