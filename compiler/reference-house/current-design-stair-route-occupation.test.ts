import assert from 'node:assert/strict'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { readStairRouteDocument, compileEngineeringDocument } from './current-design/engineering-document.js'
import { admitStairRouteCase, compileStairRoute, type StairRouteGeometry } from './current-design/stair-route.js'
import { createNominalStairOccupationDefaults } from './current-design/assemblies/stair-route-occupation.js'

const documentPromise = readStairRouteDocument(readGeorgianDesignSnapshot())
async function preferred() {
  const document = await documentPromise
  const c = structuredClone(document.stages.stairRoute.case) as any
  c.id = 'HAD-STAIR-NOMINAL-NORTH-200-01'
  c.stair.originXYMm[1] += 200
  c.stair.landingDepthMm -= 200
  const s = c.stair
  c.aperture.rectanglesXYWHMm = [[...s.originXYMm, 2*s.flightWidthMm+s.wellGapMm, (s.risers/2-1)*s.goingMm+s.landingDepthMm]]
  c.openings.find((o:any)=>o.id==='GROUND/grand-court-entry-south').swing='right'
  c.occupation=createNominalStairOccupationDefaults(c,c.occupation.furniture)
  c.occupation.doorStates.find((s:any)=>s.openingId==='GROUND/grand-court-entry-south').state='open'
  return c as StairRouteGeometry
}
const replay = (v:StairRouteGeometry) => compileStairRoute(JSON.parse(JSON.stringify(v)))

test('600 and 650 mm people retain connected floor and U-turn witnesses; 1100 mm identifies real earlier obstacles',async()=>{
  const v=await preferred(),base=replay(v)
  for(const diameter of [600,650]){
    const c=structuredClone(v) as any;c.occupation.personDiameterMm=diameter
    const r=replay(c)
    assert.ok(r.occupation.routes.every(q=>q.body.pass))
    assert.equal(r.occupation.bodyTurn.pass,true)
    assert.deepEqual(r.occupation.payloadTurn,base.occupation.payloadTurn)
  }
  const c=structuredClone(v) as any;c.occupation.personDiameterMm=1100
  const r=replay(c)
  assert.equal(r.occupation.bodyTurn.pass,false)
  const front=r.occupation.routes.find(q=>q.id==='front-to-stair-bottom')!
  assert.equal(front.body.pass,false)
  assert.match(front.body.firstObstruction!.objectId,/cloak-door\/open\/leaf/)
  const rear=r.occupation.routes.find(q=>q.id==='top-to-bed4-door')!
  assert.match(rear.body.firstObstruction!.objectId,/court-south/)
})

test('door obstruction chronology derives from directed source host and geometric first contact, independent of array order',async()=>{
  const v=await preferred(),c=structuredClone(v) as any
  const q=c.openings.find((q:any)=>q.id==='GROUND/grand-court-entry-south')
  const host=c.walls.find((w:any)=>w.id===q.hostId)
  assert.ok(host.b[0]<host.a[0],'court south source runs west; erasing direction reverses the real door swing')
  q.swing='left'
  const a=replay(c).occupation.routes.find(r=>r.id==='front-to-stair-bottom')!
  assert.equal(a.body.pass,false)
  assert.match(a.body.firstObstruction!.objectId,/grand-court-entry-south\/open\/leaf-1/)
  const route=c.occupation.routes.find((r:any)=>r.id===a.id),from=route.pointsXYMm[1],to=route.pointsXYMm[2]
  const contact=from[0]+(to[0]-from[0])*a.body.firstObstruction!.contactFraction!
  // Declared frame+gap places the west hinge at4827.5;44 leaf and R300 body first touch at5149.5.
  assert.equal(contact,5149.5)
  c.walls.reverse();c.openings.reverse();c.occupation.furniture.reverse();c.occupation.doorStates.reverse()
  const b=replay(c).occupation.routes.find(r=>r.id===a.id)!
  assert.deepEqual(b.body.firstObstruction,a.body.firstObstruction)
  const closed=structuredClone(c) as any;closed.occupation.doorStates.find((s:any)=>s.openingId===q.id).state='closed'
  assert.equal(replay(closed).occupation.routes.find(r=>r.id===a.id)!.body.pass,true)
  const outward=structuredClone(c) as any;outward.openings.find((o:any)=>o.id===q.id).swing='right'
  assert.equal(replay(outward).occupation.routes.find(r=>r.id===a.id)!.body.pass,true)
})

test('payload width, height and door movement have distinct source-driven failure boundaries',async()=>{
  const v=await preferred(),a=replay(v)
  const medium=structuredClone(v) as any;medium.occupation.payloadXYZMm=[750,600,2400]
  const b=replay(medium)
  assert.ok(b.occupation.routes.every(r=>r.payloadPlan.pass));assert.equal(b.occupation.payloadTurn.pass,true)
  assert.equal(b.headroom.requiredCarryHeightMm,2700);assert.equal(b.headroom.carryingHeightOnlyScreen,true)
  const wide=structuredClone(v) as any;wide.occupation.payloadXYZMm=[1100,550,2000]
  assert.equal(replay(wide).occupation.payloadTurn.pass,false)
  const tall=structuredClone(v) as any;tall.occupation.payloadXYZMm=[700,550,3000]
  const t=replay(tall)
  assert.deepEqual(t.occupation,a.occupation)
  assert.equal(t.headroom.carryingHeightOnlyScreen,false);assert.equal(t.headroom.requiredCarryHeightMm,3300)
  const moved=structuredClone(v) as any;moved.openings.find((o:any)=>o.id==='FIRST/bed4-door').centreMm+=400
  const m=replay(moved)
  assert.equal(m.occupation.routes.find(r=>r.id==='top-to-bed4-door')!.body.firstObstruction!.objectId,'FIRST/bed4-door/jamb-low')
  assert.deepEqual(m.occupation.routes.filter(r=>r.id!=='top-to-bed4-door'),a.occupation.routes.filter(r=>r.id!=='top-to-bed4-door'))
})

test('missing/NaN/duplicate hypotheses reject and a stale approach endpoint is exposed through ordinary saved-document compile',async()=>{
  const v=await preferred()
  for(const mutate of [
    (c:any)=>delete c.occupation,
    (c:any)=>delete c.occupation.routes[0].stairConnection,
    (c:any)=>c.occupation.personDiameterMm=NaN,
    (c:any)=>c.occupation.doorStates.pop(),
    (c:any)=>c.occupation.doorStates.push({...c.occupation.doorStates[0]}),
  ]){const c=structuredClone(v);mutate(c);assert.throws(()=>admitStairRouteCase(c),/occupation|door states|routes/i)}
  const stale=structuredClone(v) as any
  stale.occupation.routes.find((r:any)=>r.id==='top-to-bed4-door').pointsXYMm[0][1]-=100
  const r=replay(stale)
  assert.ok(r.diagnostics.some(d=>d.code==='STAIR_ROUTE_ROUTE_ANCHOR_STALE'&&d.objectId==='top-to-bed4-door'))
  const document=structuredClone(await documentPromise) as any
  document.stages={stairRoute:{case:stale}}
  const bundle=await compileEngineeringDocument(JSON.parse(JSON.stringify(document)))
  assert.ok(bundle.coordinationDiagnostics.some(d=>d.code==='STAIR_ROUTE_ROUTE_ANCHOR_STALE'))
  assert.equal(bundle.engineering.stairRoute!.revisionDigest,r.revisionDigest)
  const clean=replay(v)
  assert.ok(!clean.diagnostics.some(d=>d.code==='STAIR_ROUTE_ROUTE_ANCHOR_STALE'))
})
