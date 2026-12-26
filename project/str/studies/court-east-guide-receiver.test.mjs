import test from 'node:test'
import assert from 'node:assert/strict'
import {compareReceiver,headNormals,receiverInputs} from './court-east-guide-receiver.mjs'

const close = (a,b) => assert(Math.abs(a-b)<1e-6, a+' differs from '+b)
const r = compareReceiver()
test('west receiver fits girder plan but misses cap, direct link and independent tool setting',()=>{
  assert.equal(r.headPitchMm,1825)
  assert.equal(r.northChordYmm,8748)
  assert.equal(r.girderMarginMm,119.5)
  assert.equal(r.capExtensionTouchMm,488)
  assert.equal(r.capExtensionWithToeTouchMm,492)
  assert.deepEqual(r.mastCentreMm,[4414.3,8082.5])
  close(r.mastToSpineClearMm,110.5)
  assert(r.linkRequired)
  close(r.toolSideMarginAfterSettingMm,-13.7)
})
test('pressure and suction reverse the required hold-down even with all bare stock weight',()=>{
  assert.deepEqual(r.rows.map(c=>c.id),['unit-normal-pressure','unit-normal-suction'])
  const [p,s] = r.rows
  close(p.mxKnm,20.2824148)
  close(s.mxKnm,-20.2936033)
  close(s.shearKn,2.5151544)
  close(s.idealChordCoupleKn,-46.1218258)
  close(s.idealHeadCoupleKn,-11.1197826)
  close(p.bareSteel.normalsKn[1],-9.9310699)
  close(s.bareSteel.normalsKn[0],-7.7872763)
  close(p.solidEnvelope.normalsKn[1],-5.3649891)
  assert.equal(s.solidEnvelope.compressionOnlyFails,false)
  for (const c of r.rows) {
    assert.deepEqual(c.rowZMm,[6680,6840])
    close(c.bareSteel.kg,460.253664)
    assert(c.bareSteel.compressionOnlyFails)
    close(c.headYawKnm,c.linkYawKnm+c.weightEccentricityXmm*c.shearKn/1000)
    for (const {weightKn,normalsKn:[a,b]} of [c.bareSteel,c.solidEnvelope]) {
      close(a+b,weightKn)
      close(c.mxKnm + b*1.825 - weightKn*.478,0)
    }
  }
  assert.equal(r.receiverResistance,null)
  assert.deepEqual([r.simultaneousHouseState,r.physicalAcceptance,r.structuralAcceptance,r.constructionReadiness],[false,false,false,false])
})
test('gravity-only positive control, zero contact limit, reversal and invalid bearings',()=>{
  const w = r.rows[0].bareSteel.weightKn
  assert(headNormals(1825,478,w,0).every(v=>v>0))
  close(headNormals(1825,478,w,w*478/1000)[1],0)
  assert(headNormals(1825,478,w,w*478/1000+.001)[1]<0)
  assert(headNormals(1825,478,0,-1)[0]<0)
  for (const args of [[0,478,w,0],[1825,1825,w,0],[1825,478,-1,0],[1825,478,w,NaN]])
    assert.throws(()=>headNormals(...args),/Invalid support/)
})
test('changed cap, invented preload and altered signed demand require fresh review',()=>{
  for (const [i,change] of [
    [0,g=>g.heads.find(h=>h.id==='P28').capXY[1]+=1000],
    [1,f=>f.heads.find(h=>h.id==='P29').named_N_Cx_Cy['uniform roof suction only'][0]=20],
    [2,l=>l.cases[1].masts[0].twoIndependentRows.finiteTrials[4].rowForceKn[0]=0]
  ]) {
    const bytes = receiverInputs(), value = JSON.parse(bytes[i])
    change(value)
    bytes[i] = Buffer.from(JSON.stringify(value,null,2)+'\n')
    assert.throws(()=>compareReceiver(bytes),/Unreviewed guide input/)
  }
})
test('fixed-stock margin disappears under independent adverse setting and cannot be recovered by X shift',()=>{
  assert.equal(r.floor.pieces,129)
  assert.equal(r.floor.slot,127.5)
  assert.equal(r.floor.oneSettingSpareMm,3.5)
  assert.equal(r.floor.twoSettingsSpareMm,-36.5)
  const [closure,plank] = r.floor.closest
  assert.equal(closure.id,'closure-87')
  assert.equal(plank.id,'over-loggia/P1')
  close(closure.oneSettingMm,.6)
  close(plank.oneSettingMm,.75)
  close(closure.twoSettingsMm,-19.4)
  assert(r.floor.adverseConflicts.includes('west-gallery-north/P1'))
})

test('one millimetre shifts fail before forming a wall slot or solving the separate MAT transition',()=>{
  assert.equal(r.floor.occupiedCore,'rear-west-return')
  assert.equal(r.floor.formedSlotProven,false)
  assert.equal(r.floor.motion,3)
  assert.equal(r.floor.eastOneMm.id,'over-loggia/P1')
  close(r.floor.eastOneMm.oneSettingMm,-.25)
  assert.equal(r.floor.southOneMm.id,'closure-87')
  close(r.floor.southOneMm.oneSettingMm,-.4)
  assert.equal(r.floor.transitionGapMm,2592)
})
