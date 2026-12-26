import {test} from 'node:test'
import assert from 'node:assert/strict'
import {candidate,datum} from './source.js'
import {family} from './drawing.js'
import {exteriorApertures} from '../../../../compiler/reference-house/georgian/exterior-isometrics.js'
import {createNorthCorridorCandidate} from '../north-corridor/source.js'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {translateDrawingPrimitive} from '../../../../compiler/publication-drawing-v2/composition.js'
const c=candidate()
test('real storey and assembly changes; explicit candidate boundary',()=>{
 assert.equal(c.snapshot.storeys.FIRST.elevationMm,3575)
 assert.equal(c.snapshot.assemblies.find(a=>a.role==='intermediate-floor')?.depthMm,475)
 assert.equal(c.data.levels.upperCeiling-c.data.levels.first,2750)
 assert.equal(c.data.reserve,475); assert.equal(c.data.margin,25)
 assert.notEqual(c.compiled.source.planDigest,prepareCurrentDesignCompile(createNorthCorridorCandidate()).source.planDigest)
 assert.equal(c.compiled.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 assert.ok(!c.snapshot.storeys.FIRST.rooms.some(r=>r.id.includes('WIC')))
})
test('25 exact unchanged nominal upper apertures; occupied ledger and loggia explicit',()=>{
 assert.deepEqual(c.data.apertures.filter(a=>a.level==='FIRST'),exteriorApertures().filter(a=>a.level==='FIRST'))
 assert.equal(c.data.apertures.filter(a=>a.level==='FIRST').length,25)
 assert.equal(c.data.occupiedUpperDifferences.length,8)
 assert.equal(c.data.apertures.filter(a=>a.kind==='open-loggia').length,2)
 assert.ok(c.data.apertures.filter(a=>a.kind==='open-loggia').every(a=>a.width===2960))
 assert.equal(c.data.portal.finishedAxial,775)
})
test('zero-margin, negative margin and brief violations rejected',()=>{
 assert.throws(()=>candidate({...datum,first:3550,upperCeiling:6300}),/Nonpositive/)
 assert.throws(()=>candidate({...datum,first:3549,upperCeiling:6299}),/Nonpositive/)
 assert.throws(()=>candidate({...datum,upperCeiling:6324}),/Invalid owner brief/)
 assert.throws(()=>candidate({...datum,groundCeiling:3099}),/Invalid owner brief/)
 assert.throws(()=>family(candidate({...datum,first:3650,upperCeiling:6400})),/Review changed/)
})
test('roof geometrically recomputed; full drop fails',()=>{
 assert.ok(Math.abs(c.data.roofComparisons[0].ridge-7790.903773579372)<1e-8)
 assert.equal(c.data.roofComparisons[0].wallLineClear,175)
 assert.equal(c.data.roofComparisons.at(-1)?.rawHeadToRoof,-25)
 assert.equal(c.data.roofComparisons.at(-1)?.nominalHeadZoneMargin,-225)
})
test('detached source-defined reserve, unknown receiver',()=>{
 assert.deepEqual(c.data.pavilion.pavilion.body,[14500,0,3450,2100])
 assert.equal(c.data.walkwayBands.pathLength,22825)
 assert.deepEqual(c.data.walkwayBands.outerBands,[[5250,-6250,1500,5500],[5250,-6250,14275,1500],[18025,-6250,1500,7550]])
 assert.equal(c.data.pavilion.walkway.actualRoofReceiver,null)
})
test('173 exact native upper primitives; all five sheets one digest; no invented assembly',()=>{
 const sheets=family(c),native=c.compiled.plans.FIRST,mar=(native.widthMm-120)/2
 const expected=native.primitives.map(p=>translateDrawingPrimitive(p,240-mar,60-mar))
 for(const p of expected)assert.ok(sheets[0].scene.primitives.some(q=>JSON.stringify(q)===JSON.stringify(p)),p.id)
 assert.equal(expected.length,173); assert.equal(sheets.length,5)
 for(const s of sheets){assert.equal(s.scene.sourceId,c.digest);assert.ok(!s.svg().includes('NaN'))}
 assert.equal(sheets[1].scene.primitives.filter(p=>p.id.startsWith('floor-reserve-')).length,2)
 assert.ok(!sheets[1].scene.primitives.some(p=>/joist|storage-deck|roof-ceiling-member|loft-stair/.test(p.id)))
 assert.equal(sheets[2].scene.primitives.filter(p=>p.id.endsWith('-raw-outline')).length,10)
 const garden=sheets[2].scene.primitives.find(p=>p.id==='GROUND-north-window-4-raw-outline')
 assert.ok(garden?.kind==='path'&&garden.rings[0].every(p=>p.x<280),'Garden elevation reversed into viewer-relative orientation')
})
