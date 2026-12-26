import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drawCourtEastFloorPortal } from './court-east-floor-portal-section.mjs'

test('court-east A3 comparison is generated exactly from the checked native receipt', () => {
  const receipt = JSON.parse(readFileSync(new URL('court-east-restraint-replay.json', import.meta.url), 'utf8'))
  const svg = drawCourtEastFloorPortal(receipt)
  assert.equal(svg, readFileSync(new URL('court-east-floor-portal-section.svg', import.meta.url), 'utf8'))
  assert.match(svg, /width="420mm" height="297mm"/)
  assert.ok(svg.includes(receipt.source.basis.caseDigest.slice(0,16)))
  assert.match(svg,/Rear-divider projection/)
  assert.match(svg,/Positive head connections/)
})
