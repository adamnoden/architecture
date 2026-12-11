import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { readEngineeringDocumentIdentity } from './current-design/engineering-document.js'
import { prepareCurrentDesignCompile } from './current-design/compile.js'
import { admitNorthRoofSeatChoice } from './current-design/north-roof-seat-kernel.js'
import { northRoofSeatDocument, replayNorthRoofSeat } from '../../project/str/studies/north-roof-seat-replay.js'

test('ordinary current stage replays source-bound north roof seat and withholds unearned load/contact/access claims', async () => {
  const replay = await replayNorthRoofSeat()
  assert.deepEqual(replay,JSON.parse(readFileSync(new URL('../../project/str/studies/north-roof-seat-replay.json',import.meta.url),'utf8')),
    'The published source-bound replay receipt must reproduce from current authored inputs')
  const a = replay.cases[1].result
  const c=replay.cases.find(row=>row.id==='C-inboard-7300')!.result
  assert.ok(c.geometryScreen&&c.seats.every(s=>s.sideToolReservationScreen))
  assert.ok(c.status==='authored-section-comparison'&&c.firstPurlinRow.finiteClearanceAfterSettingMm>83)
  assert.ok(c.seats[0].upperArchEnvelopeComparisons[0].headClearanceAfterHorizontalSettingMm>163)
  assert.equal(c.status==='authored-section-comparison'&&c.courtNose.courtSeatToPrimaryEndMm,532.5)
  assert.equal(a.datum.roofTranslationMm, 350)
  assert.equal(a.datum.stockBudgetTopMm, 6900)
  assert.equal(a.datum.stockBudgetIsWallhead, false)
  assert.ok(a.seats.every(s => Math.abs(s.minWebDepthAfterSettingMm - 12.6075128227) < 1e-7))
  assert.ok(a.seats.every(s => s.receiverUnallocatedAreaMm2 === 0 && s.offsetToLowerPadMm[0] === -35))
  assert.ok(a.seats.every(s => !s.fixedTaperContactAfterSettingAccepted && s.taperRequiresSurveyAndCutBeforeRoofErection))
  assert.ok(a.diagnostics.includes('NORTH_ROOF_NEW_MASS_AND_ACTIONS_NOT_JOINED'))
  assert.ok(a.seats.every(s => s.rigidBedUnitActionSettingComparator.contactAreaMm2! < 93.75*140))
  const document = northRoofSeatDocument(),compile=prepareCurrentDesignCompile(document.design),request=await compile.readSteelPrecastCase()
  for(const replayCase of [replay.cases[0],replay.cases.find(row=>row.id==='C-inboard-7300')!,replay.cases.find(row=>row.id==='failing-C-unraised-200mm-primary')!]){
    const saved={...document,stages:{steelPrecast:{...document.stages.steelPrecast,northRoofSeat:replayCase.input}}}
    assert.equal(readEngineeringDocumentIdentity(saved).digest,replayCase.documentDigest)
    const cli=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--steel-precast','-'],{
      input:JSON.stringify({...request,comparison:{...request.comparison,settings:saved.stages.steelPrecast}}),encoding:'utf8',maxBuffer:32*1024*1024}))
    assert.deepEqual(cli.northRoofSeat,replayCase.result)
  }
  const restored=await compile.steelPrecastCase({...request.comparison,settings:document.stages.steelPrecast})
  assert.deepEqual(restored.northRoofSeat,replay.cases[0].result)
})

test('north roof choice rejects injected actions, missing geometry and unknown receiver identity', async () => {
  const choice = JSON.parse(readFileSync(new URL('../../project/str/studies/north-roof-seat-inputs.json', import.meta.url), 'utf8'))
  assert.throws(() => admitNorthRoofSeatChoice({ ...choice, roofReactionKN: 30.29 }), /Unsupported north roof/)
  assert.throws(() => admitNorthRoofSeatChoice({ ...choice, receiverDepthMm: null }), /Unsupported north roof/)
  assert.throws(() => admitNorthRoofSeatChoice({ ...choice, upliftRestraint: undefined }), /Unsupported north roof/)
  const document = northRoofSeatDocument()
  const compile=prepareCurrentDesignCompile(document.design),request=await compile.readSteelPrecastCase()
  await assert.rejects(compile.steelPrecastCase({...request.comparison,settings:{...document.stages.steelPrecast,upperEnvelopeCore:null,northRoofSeat:choice}}), /requires explicit current/)
})
