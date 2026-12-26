import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tsImport } from 'tsx/esm/api'
const {readWetTerminalSource}=await tsImport('./wet-terminal-source.mjs',import.meta.url)

const root=new URL('../../../',import.meta.url)
const blob=path=>{
  const bytes=readFileSync(new URL(path,root))
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
}

test('wet terminal binds the actual selected house, wider whole head, retained services and unadopted fitted-frame evidence',()=>{
  const s=readWetTerminalSource()
  assert.equal(s.occupied.id,'HAD-SERVICES-02')
  assert.equal(s.geometry.shell,12000)
  assert.deepEqual(s.geometry.opening.rawY,[3900,5300])
  assert.deepEqual(s.geometry.wallX,[11570.5,12000])
  assert.equal(s.geometry.trialWeatherFaceX,12090)
  assert.equal(s.geometry.firstRCUnderside,3170)
  assert.deepEqual(s.geometry.stageFeetPlan,[[12250,1200,100,100],[12850,1200,100,100],[12250,3120,100,100],[12850,3120,100,100]])
  assert.deepEqual(s.foulStack,[12000,5475,450,300])
  assert.deepEqual(s.framedBay.drainage.pipes.map(v=>v.doglegPlanVertices),[
    [[12090,3115],[12600,3115],[12905,2810],[13717.5,2810]],
    [[12090,3245],[12775,3245],[13055,2965],[13450,2965]],
  ])
  assert.deepEqual(s.framedBay.drainage.spill.y,[3080,3300])
  assert.equal(s.sourcePressureComparison.bound.installedSourceMaximumProved,false)
  assert.equal(s.sourcePressureComparison.bound.maximumCombinedLmin,318.548776)
  assert.deepEqual(s.wideCapture.package,[10915,735,935,620,610,700])
  assert.deepEqual(s.wideCapture.stages.map(v=>v.box),[
    [10915,735,935,620,1370,700],
    [10195,1495,935,1340,610,700],
    [10195,1495,350,620,610,1285],
  ])
  // Each stage is the swept complete raised package, not an undersized top.
  const {package:p,moves}=s.wideCapture
  for(let i=0;i<moves.length-1;i++){
    const a=moves[i],b=moves[i+1]
    assert.deepEqual(s.wideCapture.stages[i].box,[...p.slice(0,3).map((v,k)=>v+Math.min(a[k],b[k])),...p.slice(3).map((v,k)=>v+Math.abs(a[k]-b[k]))])
  }
  assert.equal(s.wideCapture.release.capturedHeadInitialTravelMM,385)
  assert.deepEqual(s.retained.boxes.find(v=>v.id==='actual-hot-H0-body').boxMm,[10803,1308,1417.5,74,147,165])
  assert.deepEqual(s.retained.paths.map(v=>v.radiusWithSupportsMm),[143.5,7.5,37,25])
  assert.deepEqual(s.retained.paths[0].pointsMm,s.retained.fan.path)
  assert.deepEqual(s.retained.paths[1].pointsMm,s.retained.fan.ceilingTrapDrainPort.path)
  assert.deepEqual(s.retained.paths[2].pointsMm,s.wideCapture.hot.backbone)
  assert.deepEqual(s.retained.paths[3].pointsMm,s.wideCapture.hot.terminal)
  assert.equal(s.fittedDoor.continuous.executedPoses,901)
  assert.deepEqual(s.fittedDoor.parkedLeafBoxMm,[12112,5150,0,1122,44,2300])
  assert.equal(s.fittedFrame.effectiveOpenWidthMm,1100)
  assert.equal(s.fittedFrame.selected,false)
  assert.equal(s.predecessor.fan.actualFanDown,false)
  assert.equal(s.physicalAcceptance,false)
  assert.equal(s.siteAcceptance,false)
  for(const v of [...Object.values(s.sources),...s.fittedSourceAccount,...s.predecessor.sourceAccount])assert.equal(v.blob,blob(v.path))
  assert.equal(s.predecessor.sourceAccount.length,14)
  assert.equal(s.sources.wide.blob,'999fe25948911c6325590186db1e94f884d44ae2')
  assert.equal(s.sources.occupied.blob,s.occupied.identities[s.sources.occupied.path])
  assert(s.fittedSourceAccount.length>20)
})
