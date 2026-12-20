import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const study = 'project/had/studies/north-corridor'
const node = (script, args, input) => execFileSync(process.execPath, ['--import', 'tsx', script, ...args], {
  cwd: root, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024, input,
})

test('the north-corridor plan and finite walking witness replay through the ordinary compiler', () => {
  node(`${study}/proof.ts`, ['--check'])
  const design = node(`${study}/proof.ts`, ['--design'])
  const compiled = JSON.parse(node('scripts/compile-current-design.ts', ['--bundle', '-'], design))
  const witness = JSON.parse(readFileSync(new URL('./north-corridor/result.json', import.meta.url), 'utf8'))
  assert.equal(compiled.schema, 'current-design-bundle/1')
  assert.equal(compiled.source.planDigest, witness.planDigest)
  assert.equal(compiled.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
  assert.equal(compiled.occupiedServices.status, 'unavailable')
  assert.equal(compiled.selectedWaterEvent.status, 'unavailable')
  assert.equal(compiled.stairCorrespondence, null)
  assert.equal(witness.hall.afterAllowanceMm, 925)
  assert.ok(witness.routes.every(route => route.body.pass))
  const obligations = JSON.parse(node(`${study}/requirements-proof.ts`, ['-'], design))
  assert.equal(obligations.source.planDigest, compiled.source.planDigest)
  assert.equal(obligations.state, 'geometry-satisfied')
  assert.ok(obligations.receipts.every(receipt => receipt.state === 'satisfied'))
})

test('the north-corridor physical holds and comparison sections regenerate from their own sources', () => {
  for (const name of ['carry-screen', 'local-platform', 'study-interface', 'west-section']) {
    node(`${study}/${name}.ts`, ['--check'])
  }
  execFileSync('python3', [`${study}/east-section.py`, '--check'], {
    cwd: root, encoding: 'utf8', timeout: 120_000,
  })
})
