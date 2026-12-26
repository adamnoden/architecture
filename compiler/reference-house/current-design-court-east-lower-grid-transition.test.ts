import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {compileTransition,compileLowerTransitionStudy,trial} from '../../project/str/studies/court-east-lower-grid-transition.mjs'
const read=(n:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+n,import.meta.url),'utf8'))
const grid=read('current-house-grid.json'),restraint=read('court-east-restraint-replay.json'),layout=read('court-east-anchor-cage-layout.json')
const r=compileLowerTransitionStudy(grid,restraint,layout)
const near=(a:number,b:number,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`)
test('continuous H20 fits the physical common cap to both real arms without raising low deck tie',()=>{
 const s=r.selected
 const crossing=(id:string)=>{const v=s.independentCrossingReserve.find(v=>v.id===id);assert.ok(v);return v}
 assert.equal(s.concreteEnvelopeFits,true)
 assert.equal(s.authoredTrialStockClear,true)
 near(s.coverReserveMm.west,20);near(s.coverReserveMm.commonCaps,60);near(s.coverReserveMm.east,1.9954877620821208)
 near(s.westAndEastStraightBeyondCapsMm[0],750);near(s.westAndEastStraightBeyondCapsMm[1],750)
 near(s.minimum.residualMm,1.999998999999999);assert.equal(s.minimum.id,'P37-H12-vertical-west')
 near(crossing('P37-H8-link-4').residualMm,2.0699282186511034)
 assert.ok(s.route.slope<1/6)
 assert.equal(s.assemblyTrial.preclosureCoJigRequired,true)
 assert.equal(s.assemblyTrial.noThreadingBentBarThroughClosedHoops,true)
 assert.ok(s.assemblyTrial.clearanceAgainstHistoricalP30VerticalSweep.every(v=>v.residualMm>0))
 assert.equal(s.assemblyTrial.completeActualAssemblyAndClosureQualified,false)
 assert.equal(s.fullActualCageAndDevelopmentAccepted,false)
 assert.equal(s.structuralAdequacyAccepted,false)
 assert.deepEqual(crossing('rod-stub').requiredRelativeSetoutXYZMm,[20,20,20])
 assert.deepEqual(crossing('P30-historical-H22-0').requiredRelativeSetoutXYZMm,[20,20,20])
 assert.deepEqual(crossing('P37-H8-link-4').requiredRelativeSetoutXYZMm,[1,1,1])
})
test('independent setting and an earlier elevation both fail; edited geometry recomputes instead of keeping positive route',()=>{
 assert.equal(r.adverse.independentSamePath.authoredTrialStockClear,false)
 near(r.adverse.independentSamePath.minimum.residualMm,-16)
 assert.equal(r.adverse.earlierIndependentElevation.authoredTrialStockClear,false)
 near(r.adverse.earlierIndependentElevation.minimum.residualMm,-14.090690170830698)
 const c={...trial,zWest:-627}
 const moved=compileTransition(grid,restraint,layout,c)
 assert.equal(moved.authoredTrialStockClear,false)
 assert.ok(moved.minimum.residualMm<0)
 assert.equal(moved.minimum.id,'P37-H8-link-4')
 const saved=read('court-east-lower-grid-transition-replay.json')
 assert.deepEqual(saved,JSON.parse(JSON.stringify(r)))
})

test('opposing independent forms fail retained arm; local 10mm haunch is bounded alternative and oblique dogleg fails cage',()=>{
 const a=r.adverse.independentForms;assert.equal(a.concreteEnvelopeFits,false);near(a.coverReserveMm.east,-8.00451223791788)
 assert.equal(r.adverse.obliqueIndependentCover.authoredTrialStockClear,false);assert.ok(r.adverse.obliqueIndependentCover.minimum.residualMm<0)
 const p=r.proposedLocalRearForm;assert.equal(p.adopted,false);assert.ok(p.comparison.concreteEnvelopeFits);assert.ok(p.comparison.authoredTrialStockClear)
 assert.deepEqual(p.comparison.localRearFormComparison,[8300,7980,-640,9200,8125,-180]);near(p.comparison.coverReserveMm.east,1.9954877620821208)
 near(p.dryStock.entireAddedGridStockM3,.003206);near(p.dryStock.addedGridStockBelowSlabM3,.002246);assert.equal(p.dryStock.actualServicesAndHeaveLocalClearancesQualified,false)
})

test('source cage inventory and group tolerance cannot be silently weakened; bottom-only haunch needs full X envelope',()=>{
 const increased=structuredClone(layout)
 increased.groups.find((g:{id:string})=>g.id==='P37-cage').settingXYZMm[2]=11
 assert.throws(()=>compileTransition(grid,restraint,increased),/understates actual P37 cage group/)
 const deleted=structuredClone(layout)
 deleted.bars=deleted.bars.filter((b:{id:string})=>b.id!=='P37-H12-vertical-west')
 assert.throws(()=>compileTransition(grid,restraint,deleted),/selected cage topology/)
 const short=compileTransition(grid,restraint,layout,{...trial,formSettingMm:0,localRearBottomAdditionMm:10,localRearX0:8369,localRearX1:9160})
 assert.equal(short.concreteEnvelopeFits,false)
})
