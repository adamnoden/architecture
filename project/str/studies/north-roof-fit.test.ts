import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { deriveNorthRoofFit, readRoofGutter, toolCrown } from './north-roof-fit.js'

const close = (a: number, b: number) => assert.ok(Math.abs(a-b) < 1e-6, `${a} != ${b}`)

test('one occupied upper storey tests both north heels, the west return and the court collection edge', async () => {
  const study = await deriveNorthRoofFit()
  const { cases, minX, maxX, alternateHeads, extraHead, normal, sole, rise, low, high, court, overhang,
    near, far, offsets, noseMargins, primaryQ, gutter, water, originalRidge } = study
  const { service, duty, longBackup, inward, courtFlow, ordinary, long, pairedShort } = water
  const [retained, limited, raised, taller] = cases
  assert.ok(study.permanentAccessRequired && !study.completeBasis)
  close(minX,7280)
  close(maxX-minX,-3.994949)
  for (const h of alternateHeads) {
    close(h.webAfterSetting,22.115075)
    assert.ok(h.faceBelowHead > 0 && h.closureAtCore > 0)
  }
  assert.ok(extraHead.webAfterSetting < 0)
  close(alternateHeads[0].additionalKn,115.5308)
  close(alternateHeads[1].additionalKn,182.3668)
  close(alternateHeads[1].overJunctionsKn,4.338565)
  close(alternateHeads[1].eachRestraintKnPerMPerKpa,0.4775)
  close(alternateHeads[1].faceBelowHead,120.637779)
  close(alternateHeads[1].closureAtCore,192.197539)
  for (const f of alternateHeads[1].portalProjectionKn) close(f,9.338945)
  close(normal,620.7)
  close(sole,7012)
  close(rise,132.4053502755)
  close(retained.ridge,originalRidge)
  for (const side of [0,1]) {
    close(retained.seat[side],-129.797837)
    close(limited.seat[side],2.607513)
    close(raised.seat[side],687.115075)
  }
  close(limited.peakClear,638.442450)
  close(limited.gutterBackGap,110.907910)
  close(raised.walkClear,1841.549242)
  close(study.railProjection,90)
  close(raised.railEdgeClear,1948.807065)
  assert.ok(raised.railEdgeClear < 2000)
  close(raised.cartonReserve,-315.386676)
  close(taller.cartonReserve,34.613324)
  close(taller.addedWallM2,77.5)
  assert.ok(raised.turnClear > 2000 && raised.peakClear > 2000 && raised.walkClear < 2000)
  // A 350 lift is a complete-shell change. No downstand to the original
  // receiver is assumed viable merely because space opens up above it.
  close(taller.ridge-raised.ridge,350)
  close(taller.seat[0]-raised.seat[0],350)
  assert.deepEqual(offsets.map(q=>Math.min(q-near,far-q)),[-25,50,40])
  close(noseMargins[0],71.005051)
  close(noseMargins[1],-3.994949)
  close(noseMargins[2],-23.994949)
  close(limited.primary,7454.170744)
  close(limited.secondary,7362.422261)
  close(limited.toolGap,267.422261)
  close(limited.secondaryOverCrest,377.422261)
  close(high.coveringM2-low.coveringM2,65.616167)
  close(low.outside.horizontal,10.922965)
  close(high.outside.horizontal,27.916083)
  close(low.inside.horizontal,5.987390)
  close(high.inside.horizontal,15.302116)
  close(high.inside.vertical,low.inside.vertical)
  close(high.outside.vertical,low.outside.vertical)
  for (const row of cases) {
    assert.ok(row.secondaryOverCrest > 0 && row.toolGap > 0)
    close(row.primary - gutter.bottom,row.eaves-(primaryQ-court)*Math.tan(row.pitchDeg*Math.PI/180)-gutter.bottom)
  }
  close(limited.primary-gutter.bottom,864.170744)
  close(taller.primary-gutter.bottom,1782.267762)
  close(inward,service.roof.tributary.roofDuty)
  close(courtFlow,service.roof.tributary.directCourt)
  close(inward+courtFlow,duty)
  close(ordinary.flow,duty)
  close(long.flow,longBackup)
  close(service.ground.normal.nominalClean40,4.8599005)
  assert.ok(service.ground.normal.nominalClean40 > duty)
  close(pairedShort-duty,0.026249)
  close(service.ground.concentrated.uniformHigh,1.00898431)
  close(ordinary.halfObstructedReserve,3.71799044)
  close(long.halfObstructedReserve,-12.46197869)
  close(service.ground.failedBasket.firstSideOvertopping,-180.1775)
  assert.ok(service.ground.concentrated.uniformHigh < duty)
  assert.ok(ordinary.halfObstructedReserve > 0 && long.halfObstructedReserve < 0)
  assert.ok(service.ground.failedBasket.firstSideOvertopping < service.ground.sourceStage)
  assert.equal(service.disposition.complete,false)
})

test('missing receiver and invalid tool geometry fail before producing sections', () => {
  const raw = readFileSync('project/rwt/studies/live-receiver-renewal.json')
  const altered = JSON.parse(raw.toString('utf8'))
  delete altered.profiles.A.front
  assert.throws(() => readRoofGutter(Buffer.from(JSON.stringify(altered))), /Changed roof interface/)
  assert.throws(() => toolCrown(6945,175,176), /circular return/)
  assert.throws(() => toolCrown(NaN,175,75), /circular return/)
})
