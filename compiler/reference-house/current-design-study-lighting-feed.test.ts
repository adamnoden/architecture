import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readStudyLightingSection} from '../../project/ias/studies/study-lighting-occupied-section.js'
import {noseSweep,studyStockFeed} from '../../project/ias/studies/study-stock-feed.js'
import {drawFeed} from '../../project/ias/studies/study-stock-feed-plate.js'

const source=readStudyLightingSection(),r=studyStockFeed(source)
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
test('occupied straight mouth keeps the continuous low-box length and stationary socket',()=>{
 assert.equal(r.continuity.renewal.newInstalledIntermediateJoints,0)
 assert.equal(r.continuity.renewal.retiredCableRecoveryRequired,false)
 assert.deepEqual(r.continuity.to,[1115,3118.5,250])
 assert.deepEqual(r.wall.socket,[1000,2965])
 assert.deepEqual(r.feed.tangent,[960,3144.5,2925])
 assert.deepEqual(r.feed.end,[960,3094.5,2875])
 assert.equal(r.feed.hallStraight,120.5)
 assert.equal(r.feed.stock,4.3)
 assert.equal(r.feed.capMouthSpare,1)
 assert.equal(r.feed.localTipSpare,0)
 assert.ok(r.continuity.installedStraightMouthReserve<0)
 const closer=studyStockFeed(source,5)
 assert.equal(closer.feed.localTipSpare,-1)
 assert.notEqual(closer.digest,r.digest)
 assert.throws(()=>studyStockFeed(source,NaN))
})
test('finite cap registration and continuous sweep differ from a point with radial allowance',()=>{
 assert.deepEqual(r.feed.cases.map(v=>v.finishReserve),[5,-5,-15])
 const first=r.feed.cases[0]
 near(first.y[0],3084.97650045)
 assert.deepEqual(first.z,[2854,2931])
 // The southern extremum occurs inside the turn. Check the forward outer corner independently.
 const angle=Math.atan2(55,20)
 near(first.y[0],3144.5-55*Math.sin(angle)-20*Math.cos(angle)-1)
 assert.equal(noseSweep(3144.5,2925,50,5,20,5,1).y[1],3150.5)
 assert.equal(noseSweep(3144.5,2925,50,5,20,6,1).y[1],3151.5)
 assert.throws(()=>noseSweep(3144.5,2925,50,5,20,21,1))
})
test('normal stack, sleeve during lift and lower front do not supply an accessible capture',()=>{
 assert.deepEqual(r.wall.parked,[891.25,3150.65,2731.5,1298.5,3161.15,2950])
 assert.equal(r.wall.lowerTop,2100)
 assert.deepEqual(r.wall.cutIfLiftOverSleeve,[18,28])
 assert.equal(r.wall.installedSocketEdge,6)
 assert.equal(r.wall.liftedSocketEdge,-4)
 near(r.wall.liftedBareSocketEdge,1.68286625)
 assert.equal(r.access.gripAtTangentSpare,-4)
 near(r.access.mouthSpare,-45.542601)
 near(r.access.extraStraightToReach,34.301181)
 assert.ok(r.access.leadingPointSpare<0&&r.access.turnEndSpare>0)
 assert.deepEqual(r.access.overlap,[145,127.5,250])
 assert.ok(r.access.platformConflict)
 assert.equal(r.minimumWholeClearanceMm,null)
 assert.equal(r.unsupportedStateCount,null)
 assert.equal(r.installationQualified,false)
})
test('guide and timber mutations cannot reuse the evidence or silently select a splice',()=>{
 const {components}=source,design=components.circuitDesign,installation=design.installation
 const changed={...source,components:{...components,circuitDesign:{...design,
  installation:{...installation,guideRadialClearanceMm:installation.guideRadialClearanceMm+1.5}}}}
 const adverse=studyStockFeed(changed)
 assert.equal(adverse.feed.capMouthSpare,-0.5)
 assert.notEqual(adverse.digest,r.digest)
 assert.throws(()=>studyStockFeed({...source,assembly:{...source.assembly,releaseDrawing:null}}))
 const circuit={...source.circuit,consumedCableRenewal:{...source.circuit.consumedCableRenewal,newInstalledIntermediateJoints:1}}
 assert.throws(()=>studyStockFeed({...source,circuit}))
})
test('native replay matches signed dimensions and drawing',()=>{
 const file=(ext:string)=>readFileSync('project/ias/studies/study-stock-feed.'+ext,'utf8')
 assert.equal(file('json'),JSON.stringify(r,null,2)+'\n')
 assert.equal(file('svg'),drawFeed(r))
})
