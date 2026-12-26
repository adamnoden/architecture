import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {readWetSouthEntrySources,compareWetSouthEntry,wetSouthEntrySettings} from './wet-south-entry.mjs'
const source=readWetSouthEntrySources(), q=compareWetSouthEntry(source)
const near=(a,b,tolerance=1e-5)=>assert(Math.abs(a-b)<=tolerance,`${a} != ${b}`)
const ports=r=>r.routePorts.map(({xMm,zMm})=>[xMm,zMm])

test('exact selected south opening and existing distinct house cold sources retained',()=>{
 assert.equal(Object.keys(q.source).length,15)
 assert.equal(q.source.corner.blob,'2a3f6ccb0f869c0ab860ba7846bbdbe2613ee640')
 assert.deepEqual(q.actualWindow.clear,[9400,10400]);assert.equal(q.actualWindow.priorCentre,10200);assert.equal(q.actualWindow.new,9900)
 assert.deepEqual([q.actualWindow.sill,q.actualWindow.spring,q.actualWindow.head],[750,2550,2850]);assert.deepEqual(q.actualWindow.southFaceY,[-90,429.5])
 assert.deepEqual(q.existingCold.bores.map(({outer,radius})=>[outer,radius]),[[[10080,-90,450],80],[[10080,-90,190],55],[[10285,-90,570],80],[[10285,-90,290],55]])
 assert.equal(q.cornerWing.startX,10737.5);assert.equal(q.cornerWing.eastEndY,1262.5);assert.equal(q.cornerWing.new111xxPenetrationIntersectsRetainedCorner,true)
 assert.equal(q.existingCold.independentCuts,true);assert.equal(q.existingCold.physicalClosureQualified,false)
 assert.deepEqual(q.existingCold.paths.map(c=>c.coordinates),source.underSill.branches.map(c=>c.coordinates))
})

test('690 raw four-leg row cannot contain retained insulated bodies plus independent settings',()=>{
 assert.deepEqual(ports(q.selected),[[10165,2465],[10005,2465],[9795,2465],[9635,2465]])
 assert.deepEqual(ports(q.equalPitch),[[10215,2465],[10005,2465],[9795,2465],[9585,2465]])
 assert.equal(q.selected.bandWidthMm,690);assert.equal(q.equalPitch.bandWidthMm,790)
 assert.deepEqual(q.selected.rawSleevesMm,[110,110,110,110]);assert(q.selected.pipeSleeveMargins.every(p=>p.afterIndependentPipeAndSleeveSettingsMm<15&&p.afterIndependentExteriorSettingsMm<0))
 assert.deepEqual(q.minimumBand.mixedPipeSleeveDiametersMm,[144,137,154,154]);assert.deepEqual(q.minimumBand.mixedMinimumIntegerPitchMm,[176,181,189]);assert.equal(q.minimumBand.mixedBandWidthMm,745);assert.equal(q.minimumBand.fullExteriorBoreMm,204)
 assert(q.mixed.pipeSleeveMargins.every(p=>p.afterIndependentPipeAndSleeveSettingsMm===15));assert.equal(q.mixed.minimumSleevePairMm,15)
 assert.equal(q.mixed.actualOpeningAndRouteQualified,false);assert(q.selected.direct.minimumRetainedMm<0);assert(q.equalPitch.earlyRise.minimumRetainedMm<0);assert(q.westEqual.direct.minimumRetainedMm<0)
 near(q.westEqual.minimumOpeningReserveMm,15)
})

test('lower 2x2 panel fits rough envelope but real occupied rooms defeat direct and relocated finite routes',()=>{
 const r=q.twoByTwo
 assert.deepEqual(ports(r),[[9780,1970],[9780,1750],[9560,1970],[9560,1750]])
 assert.equal(r.panelWidthMm,690);assert.equal(r.rectangularPanel.localConvexEnvelopeComparisonMeets15,true)
 near(r.direct.minimumRetainedMm,205.997144);near(r.direct.minimumBoxMm,-47);near(r.earlyRise.minimumBoxMm,-52.025701)
 const [utility,plant]=r.partitionDirected.partitions
 assert.deepEqual(utility.rawX,[10250,11150]);assert.deepEqual(utility.finishedWallY,[2453,2647]);assert.deepEqual(plant.rawX,[9650,10925]);assert.deepEqual(plant.finishedWallY,[3603,3797])
 assert.equal(plant.actualArch.actualRadialFinish,source.selectedHouse.model.internalArchControls.actualRadialFinish)
 assert(plant.crosses.every(c=>c.finishedPlantArchMarginMm>=15));assert(utility.crosses.every(c=>c.rawJambMarginMm>=15))
 near(r.partitionDirected.minimumRetainedMm,-94.028556);assert.equal(r.partitionDirected.actualFittedTrunkConnection,null)
})

test('staggered local finite rise clears retained cold/H0 working fields and all four 620 sweeps without downstream credit',()=>{
 const r=q.staggered
 assert.deepEqual(ports(r),[[9950,2500],[9820,2290],[9690,2500],[9560,2290]])
 assert.equal(r.panelWidthMm,690);near(r.minimumOpeningReserveMm,63);near(r.minimumSleevePairMm,72.981781);near(r.minimumBoreMarginMm,1566.358178)
 assert.equal(r.rectangularPanel.localConvexEnvelopeComparisonMeets15,false);near(r.rectangularPanel.minimumCornerMm,-35.506825)
 assert.equal(r.facetedPanel.localConvexEnvelopeComparisonMeets15,true);near(r.facetedPanel.minimumCornerMm,20.629251);near(r.facetedPanel.minimumSleeveEdgeMm,28)
 assert.deepEqual(r.earlyRise.routes.map(p=>p.vertices[1][1]),[567,563,572,572]);assert(r.earlyRise.routes.every(p=>p.vertices.at(-1)[1]===2300&&p.vertices.at(-1)[2]===3004))
 near(r.earlyRise.minimumRetainedMm,40.094521);near(r.earlyRise.minimumBoxMm,75.974299);near(r.earlyRise.minimumSiblingMm,25.948599);near(r.earlyRise.minimumRCUndersideMm,113.974299)
 assert.deepEqual(r.earlyRise.utilityRemoval.package,[10915,735,935,620,610,700]);assert.deepEqual(r.earlyRise.utilityRemoval.stages.map(s=>s.box),[[10915,735,550,620,610,1085],[10915,735,935,620,1370,700],[10195,1495,935,1340,610,700],[10195,1495,350,620,610,1285]])
 near(Math.min(...r.earlyRise.utilityRemoval.stages.map(s=>s.minimumNewEnvelopeMargin)),1183.9247048371262)
 assert.equal(r.earlyRise.utilityRemoval.physicalRemovalAccepted,false);assert.equal(r.earlyRise.remainingNewTurnAndPartitionRoute,null)
 assert.equal(r.actualOpeningAndRouteQualified,false);assert(q.staggered.partitionDirected.minimumRetainedMm<0);assert(q.staggered.direct.minimumBoxMm<0)
})

test('source drift, outside aperture and manufactured evidence are rejected or explicitly fail',()=>{
 const root=mkdtempSync(join(tmpdir(),'south-entry-source-'))
 try {
  const first=q.source.wet.path,absolute=join(root,first);mkdirSync(dirname(absolute),{recursive:true});writeFileSync(absolute,readFileSync(new URL('../../../'+first,import.meta.url),'utf8')+' ')
  assert.throws(()=>readWetSouthEntrySources(root),/South-entry source drift/)
 }finally{rmSync(root,{recursive:true,force:true})}
 assert.throws(()=>compareWetSouthEntry(source,{...wetSouthEntrySettings,actual:{...wetSouthEntrySettings.actual,actualRouteAndSupports:true}}),/cannot be invented/)
 // Oversize pitch can extend outside the rough aperture; positive distances
 // to finite jamb segments must not invert this signed failure into acceptance.
 const out=compareWetSouthEntry(source,{...wetSouthEntrySettings,equalPitch:350})
 assert(out.equalPitch.minimumOpeningReserveMm<0);assert.equal(out.equalPitch.rawOpeningComparisonMeets15,false)
 assert(Object.values(q.actual).every(v=>v===null));for(const key of ['completeRouteProved','physicalAcceptance','siteAcceptance','adoptedHouse'])assert.equal(q[key],false)
})
