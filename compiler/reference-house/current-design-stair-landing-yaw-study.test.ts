import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

test('native upper landing + named first door: quarter yaw recalculates two widths and rejects exact leaf overlap', () => {
  const replay = spawnSync(process.execPath, ['--import','tsx','project/had/studies/stair-upper-landing-yaw.ts',
    'project/had/studies/stair-upper-landing-yaw.json'], { encoding: 'utf8', timeout: 30_000 })
  assert.equal(replay.status, 0, replay.stderr)
  const { cases } = JSON.parse(replay.stdout)
  assert.equal(cases.length, 3)
  type TypeOfEvidence = { limits: { wholeCarry3D: boolean; adoption: boolean } }
  type ClearEvidence = TypeOfEvidence & { status: string; radiusMm: number; enclosureMargin: { railReservedMm: number; flatSectionMm: number };
    after: { controlling: { reserveMm: number } }; lateralLeafReserveMm: number }
  type AdverseEvidence = TypeOfEvidence & { status: string; exactLeafOverlap: { objectId: string; extentXYMm: [number, number] } }
  const [initial, larger, adverse] = cases.map((x: { evidence: unknown }) => x.evidence) as [ClearEvidence, ClearEvidence, AdverseEvidence]
  const r1 = Math.hypot(385, 50), r2 = Math.hypot(400, 60)
  assert.equal(initial.status, 'CONTINUOUS_2D_OBJECT_ONLY')
  assert.equal(larger.status, 'CONTINUOUS_2D_OBJECT_ONLY')
  assert.equal(initial.radiusMm, r1)
  assert.equal(larger.radiusMm, r2)
  assert.equal(initial.enclosureMargin.railReservedMm, 505 - r1)
  assert.equal(larger.enclosureMargin.railReservedMm, 505 - r2)
  assert.equal(initial.enclosureMargin.flatSectionMm, 440 - r1)
  assert.equal(larger.enclosureMargin.flatSectionMm, 440 - r2)
  assert.equal(larger.after.controlling.reserveMm, 160)
  assert.equal(larger.lateralLeafReserveMm, 340.5)
  assert.equal(adverse.status, 'REJECTED_BY_EXACT_LEAF_OVERLAP')
  assert.deepEqual(adverse.exactLeafOverlap, { objectId: 'FIRST/bed2-door/open/leaf-0', extentXYMm: [14.5, 50] })
  assert.ok(cases.every(({ evidence }: { evidence: TypeOfEvidence }) => !evidence.limits.wholeCarry3D && !evidence.limits.adoption))
})
