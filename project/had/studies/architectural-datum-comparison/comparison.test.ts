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
 assert.equal(c.snapshot.storeys.FIRST.elevationMm,3675)
 assert.equal(c.snapshot.assemblies.find(a=>a.role==='intermediate-floor')?.depthMm,575)
 assert.equal(c.data.levels.upperCeiling-c.data.levels.first,2750)
 assert.equal(c.data.reserve,575); assert.equal(c.data.margin,125)
 assert.notEqual(c.compiled.source.planDigest,prepareCurrentDesignCompile(createNorthCorridorCandidate()).source.planDigest)
 assert.equal(c.compiled.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 assert.ok(!c.snapshot.storeys.FIRST.rooms.some(r=>r.id.includes('WIC')))
})
test('25 exact unchanged nominal upper apertures; occupied ledger and loggia explicit',()=>{
 assert.deepEqual(c.data.nominalUpper,exteriorApertures().filter(a=>a.level==='FIRST'))
 assert.ok(c.data.apertures.filter(a=>a.level==='FIRST').every(a=>a.head===6300 && a.spring===6000))
 assert.equal(c.data.apertures.filter(a=>a.level==='FIRST').length,25)
 assert.equal(c.data.occupiedUpperDifferences.length,14)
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
 assert.ok(Math.abs(c.data.roofComparisons[0].ridge-8090.903773579372)<1e-8)
 assert.ok(Math.abs(c.data.roofComparisons[0].wallLineClear-122.53867597548)<1e-7)
 assert.ok(Math.abs(c.data.roofComparisons.at(-1)!.rawHeadToRoof+52.46132402452)<1e-7)
 assert.ok(Math.abs(c.data.roofComparisons.at(-1)!.ringCrownMargin+267.46132402452)<1e-7)
})
test('detached source-defined reserve, unknown receiver',()=>{
 assert.deepEqual(c.data.pavilion.pavilion.body,[14500,0,3450,2100])
 assert.equal(c.data.walkwayBands.pathLength,22825)
 assert.deepEqual(c.data.walkwayBands.outerBands,[[5250,-6250,1500,5500],[5250,-6250,14275,1500],[18025,-6250,1500,7550]])
 assert.equal(c.data.pavilion.walkway.actualRoofReceiver,null)
})
test('173 exact native upper primitives; all nine sheets one digest; no invented assembly',()=>{
 const sheets=family(c),native=c.compiled.plans.FIRST,mar=(native.widthMm-120)/2
 const expected=native.primitives.map(p=>translateDrawingPrimitive(p,240-mar,60-mar))
 for(const p of expected)assert.ok(sheets[0].scene.primitives.some(q=>JSON.stringify(q)===JSON.stringify(p)),p.id)
 assert.equal(expected.length,173); assert.equal(sheets.length,9)
 for(const s of sheets){assert.equal(s.scene.sourceId,c.digest);assert.ok(!s.svg().includes('NaN'))}
 assert.equal(sheets[1].scene.primitives.filter(p=>p.id.startsWith('floor-reserve-')).length,2)
 assert.ok(!sheets[1].scene.primitives.some(p=>/joist|storage-deck|roof-ceiling-member|loft-stair/.test(p.id)))
 assert.equal(sheets[2].scene.primitives.filter(p=>p.id.endsWith('-raw-outline')).length,19)
 const garden=sheets[2].scene.primitives.find(p=>p.id==='GROUND-north-window-4-raw-outline')
 assert.ok(garden?.kind==='path'&&garden.rings[0].every(p=>p.x<280),'Garden elevation reversed into viewer-relative orientation')
})

test('occupied register matches all native FIRST openings and retained roof, no hidden structural admission',()=>{
 for(const a of c.data.apertures.filter(a=>a.level==='FIRST')){
  const o=c.snapshot.storeys.FIRST.openings.find(o=>o.id==='FIRST/'+a.id.slice(6))
  assert.equal(o?.centreMm,a.u);assert.equal(o?.widthMm,a.width);assert.equal(o?.hostWallId,'FIRST/'+a.host)
 }
 assert.equal(c.data.groundEnvelope,c.data.upperEnvelope)
 assert.equal(c.data.upperEnvelope,429.5)
 const n=c.data.coordination
 assert.ok(Math.abs(n.cases[0].section!.ordinaryMarginMm+194.6)<1e-8)
 assert.equal(n.cases[0].section!.archClearanceMm,-100)
 assert.ok(Math.abs(n.cases.find(x=>x.first===3770)!.section!.ordinaryMarginMm-.4)<1e-8)
 assert.equal(n.rcSensitivity.minimumFfl,3650)
 assert.equal(c.data.development.stair.sillDeficit,112.5)
 assert.ok(Math.abs(n.mat.axisMax-2800.9)<1e-8)
 assert.deepEqual(n.mat.crossingIds,['entrance-west','entrance-east'])
 assert.ok(n.cases.at(-1)?.refusal?.includes('Unsupported complete minor-segment'))
})

test('actual RC guard refuses changed floor and source support remains incomplete',()=>{
 const d=c.data.development
 assert.equal(d.guard.baselineGuard,'passed')
 assert.equal(d.rc.bottom,3395);assert.equal(d.rc.top,3595);assert.equal(d.rc.soffit,3115)
 assert.equal(d.rc.ringGap,50);assert.equal(d.rc.settingReserve,25)
 assert.equal(d.rc.oldPortalComplete,0);assert.equal(d.rc.oldPortalUnresolved,28)
 assert.match(d.guard.trials.find(x=>x.first===3675)!.refusal,/explicit geometry reauthoring/)
 assert.equal(d.roof.purlinGap,57.45);assert.ok(Math.abs(d.rc.comparison3770RoofGap+37.55)<1e-8)
 assert.equal(d.roof.wallStackGap,-53.461)
})
test('actual MAT crossings, six radiator and two platform controls remain adverse',()=>{
 const d=c.data.development
 assert.equal(d.mat.crossings.length,4);assert.equal(d.mat.crossings.filter(x=>x.solid).length,3)
 assert.equal(d.mat.upperConflict,100);assert.equal(d.mat.loweredAxis,6270)
 assert.equal(d.radiator.length,6);assert.ok(d.radiator.every((r:any)=>r.installedGap===-125&&r.liftGap===-175&&r.renewalGap===-225))
 assert.equal(d.parkedClashes.length,2)
 assert.equal(d.renewals.find(x=>x.first===3675&&x.deck===900)!.bodyGap,-121.85)
 assert.ok(d.renewals.find(x=>x.deck===753)!.bodyGap>=25&&d.renewals.find(x=>x.deck===754)!.bodyGap<25)
 assert.equal(d.windowOperation.north.conflict,19.078);assert.equal(d.windowOperation.principal.neededLeaf,4425)
 assert.equal(d.walkway.frontShellGap,750);assert.equal(d.walkway.endOuterGap,75)
})
