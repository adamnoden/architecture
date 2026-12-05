import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { compileCurrentDesignBundle } from './current-design/compile.js'
import { createReferenceHouseSource } from './fixture.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'

import { readBoundOccupiedServices } from './current-design/occupied-services.js'
import { resolveCurrentDesign } from './current-design/resolve.js'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const script = fileURLToPath(new URL('../../scripts/compile-pre-site-handoff.ts', import.meta.url))
const run = (file: string, args: string[], input?: string) => spawnSync(
  process.execPath, ['--import', 'tsx', file, ...args],
  { cwd: repo, input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
)
const serialized = <T,>(value: T): T => JSON.parse(JSON.stringify(value))
const compile = (args: string[], input?: string) => run(script, args, input)
const design = readGeorgianDesignSnapshot()
const designJson = JSON.stringify(design)

test('the supported pre-site handoff reconstructs native geometry, has no joined claim, and is deterministic across file and stdin', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'pre-site-input-'))
  try {
    const file = join(directory, 'explicit-design.json')
    writeFileSync(file, designJson)
    const fromFile = compile([file])
    const fromPipe = compile(['-'], designJson)
    assert.equal(fromFile.status, 0, fromFile.stderr)
    assert.equal(fromPipe.status, 0, fromPipe.stderr)
    assert.equal(fromFile.stderr + fromPipe.stderr, '')
    assert.equal(fromFile.stdout, fromPipe.stdout)
    const observed = JSON.parse(fromPipe.stdout)
    const native = serialized(await compileCurrentDesignBundle(design))
    assert.equal(observed.schema, 'pre-site-reference-handoff/1')
    assert.equal(observed.scope.constructionRelease, false)
    assert.equal(observed.scope.coordinatedTechnicalHouse, false)
    assert.deepEqual(observed.source, native.source)
    assert.equal(observed.nominalGeometry.status, 'NOMINAL_PLAN_ONLY')
    const relationship = {
      status: native.stairCorrespondence?.status, diagnostics: native.stairCorrespondence?.diagnostics,
      evidence: native.stairCorrespondence?.evidence,
    }
    assert.deepEqual(observed.nominalGeometry.nominalSourceCorrespondence, relationship)
    assert.deepEqual(observed.nominalGeometry.plans, native.plans.plans)
    assert.deepEqual(Object.keys(observed.nominalGeometry.plans), ['GROUND', 'FIRST'])
    assert.deepEqual(observed.nominalGeometry.limitations, native.plans.diagnostics)
    assert.deepEqual(observed.outsideHandoff.roof, design.coverage.roof)
    assert.deepEqual(observed.outsideHandoff.structure, design.coverage.structure)
    assert.deepEqual(observed.outsideHandoff.services, design.coverage.services)
    assert.deepEqual(observed.outsideHandoff['installed-assemblies'], design.coverage['installed-assemblies'])
    for (const key of ['site', 'review']) assert.equal(observed.outsideHandoff[key].state, 'outside-snapshot')
    for (const key of ['occupiedServices', 'selectedWaterEvent'] as const) {
      const retained = native[key]
      assert.equal(retained.status, 'compiled')
      assert.deepEqual(observed.separateSourceComparisons[key], {
        status: 'separate-source-comparison',
        joinedToNominalPlan: false,
        source: retained.source, method: retained.method, bindingDigest: retained.bindingDigest,
        applicability: retained.applicability, nominalSourceCorrespondence: relationship,
      })
    }
    const bound = readBoundOccupiedServices(resolveCurrentDesign(design))
    const occupied = observed.occupiedReferenceGeometry
    const wire = JSON.parse(JSON.stringify(bound.house)) as { id: string; model: {
      groundWalls: readonly unknown[]; upperWalls: readonly unknown[]; openings: unknown
      stair: readonly number[]; roofDevelopment: { eavesDatum: number }
    } }
    const m = wire.model
    assert.equal(occupied.status, 'separate-occupied-source-geometry')
    assert.equal(occupied.joinedToNominalPlan, false)
    assert.equal(occupied.architecturalAdoptionAccepted, false)
    assert.equal(native.occupiedServices.status, 'compiled')
    assert.deepEqual(occupied.applicability, native.occupiedServices.applicability)
    assert.deepEqual(occupied.nominalSourceCorrespondence, relationship)
    assert.equal(occupied.nominalSourceCorrespondence.diagnostics[0].code, 'STAIR_PLAN_SOURCE_SPLIT')
    assert.equal(occupied.source.id, wire.id)
    assert.equal(occupied.source.bindingDigest, bound.binding.digest)
    assert.deepEqual(occupied.source.consumedInputGitBlobs, bound.house.inputs)
    assert.equal(Object.keys(occupied.source.consumedInputGitBlobs).length, 17)
    assert.deepEqual(occupied.geometry.walls, { GROUND: m.groundWalls, FIRST: m.upperWalls })
    assert.deepEqual(occupied.geometry.envelopeOpenings, m.openings)
    assert.deepEqual(occupied.geometry.stairXYWHMm, m.stair)
    assert.equal(occupied.geometry.datums.occupiedStudyEavesMm, m.roofDevelopment.eavesDatum)
    assert.deepEqual([occupied.geometry.datums.groundFflMm, occupied.geometry.datums.firstFflMm], native.stairCorrespondence?.selected.floorDatumsMm)
    assert.deepEqual(observed.separateSourceComparisons.stairCorrespondence, native.stairCorrespondence)
    assert.ok(observed.separateSourceComparisons.stairCorrespondence.diagnostics.some((entry: {code: string}) => entry.code === 'STAIR_PLAN_SOURCE_SPLIT'))
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('the pre-site handoff refuses historical models and genuine saved engineering alternatives without partial stdout', () => {
  const saved = run('scripts/compile-current-design.ts', ['--read-engineering', '-'], designJson)
  assert.equal(saved.status, 0, saved.stderr)
  assert.equal(JSON.parse(saved.stdout).schema, 'current-engineering-document/1')
  for (const ineligible of [JSON.stringify(createReferenceHouseSource()), saved.stdout]) {
    const denied = compile(['-'], ineligible)
    assert.equal(denied.status, 1)
    assert.equal(denied.stdout, '')
    assert.match(denied.stderr, /design: expected exactly/)
  }
})

test('the pre-site handoff refuses an accepted-identity edit and a legitimate candidate that ordinary compile still supports', () => {
  const changed = JSON.parse(designJson)
  changed.storeys.GROUND.openings[0].widthMm -= 100
  const forged = compile(['-'], JSON.stringify(changed))
  assert.equal(forged.status, 1)
  assert.equal(forged.stdout, '')
  assert.match(forged.stderr, /differs from the current Georgian layout inputs/)
  changed.source = { kind: 'contrast-specimen', id: 'SPECIMEN-NOT-A-RELEASE', state: 'candidate' }
  const candidate = JSON.stringify(changed)
  const ordinary = run('scripts/compile-current-design.ts', ['-'], candidate)
  assert.equal(ordinary.status, 0, ordinary.stderr)
  assert.equal(JSON.parse(ordinary.stdout).status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
  const denied = compile(['-'], candidate)
  assert.equal(denied.status, 1)
  assert.equal(denied.stdout, '')
  assert.match(denied.stderr, /candidate snapshots require a separate applicability decision/)
})

test('the pre-site handoff requires one explicit well-formed input', () => {
  for (const [args, input] of [[[], undefined], [['-', '-'], designJson], [['-'], '{']] as const) {
    const denied = compile([...args], input)
    assert.equal(denied.status, 1)
    assert.equal(denied.stdout, '')
    assert.ok(denied.stderr.trim())
  }
})

test('standalone verification reproduces the actual source and rejects stripped or falsely promoted handoffs', () => {
  const original = compile(['-'], designJson)
  assert.equal(original.status, 0, original.stderr)
  const verified = compile(['--verify-current', '-'], original.stdout)
  assert.equal(verified.status, 0, verified.stderr)
  assert.deepEqual(JSON.parse(verified.stdout), {
    schema: 'pre-site-reference-handoff-verification/1', status: 'exact-current-handoff',
    source: JSON.parse(original.stdout).source, constructionRelease: false, coordinatedTechnicalHouse: false,
  })
  const omitted = JSON.parse(original.stdout)
  delete omitted.occupiedReferenceGeometry.nominalSourceCorrespondence
  delete omitted.occupiedReferenceGeometry.applicability
  const mislabeled = JSON.parse(original.stdout)
  mislabeled.separateSourceComparisons.selectedWaterEvent.joinedToNominalPlan = true
  for (const artifact of [omitted, mislabeled]) {
    const denied = compile(['--verify-current', '-'], JSON.stringify(artifact))
    assert.equal(denied.status, 1)
    assert.equal(denied.stdout, '')
    assert.match(denied.stderr, /missing, altered or mislabeled evidence is not verified/)
  }
})
