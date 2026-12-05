import { readFileSync } from 'node:fs'
import { stableJsonStringify } from '../compiler/core/identity.js'
import { compileCurrentDesignBundle } from '../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot, requireGeorgianDesignBasis } from '../compiler/reference-house/current-design/georgian-source.js'

import { readBoundOccupiedServices } from '../compiler/reference-house/current-design/occupied-services.js'
import { resolveCurrentDesign } from '../compiler/reference-house/current-design/resolve.js'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0
const vector = (value: unknown, count: number): value is readonly number[] =>
  Array.isArray(value) && value.length === count && value.every(finite)
const positive = (value: unknown): value is number => finite(value) && value > 0
const rectangle = (value: unknown) =>
  vector(value, 4) && positive(value[2]) && positive(value[3])
const wall = (item: unknown) =>
  record(item) && text(item.id) && vector(item.a, 2) && vector(item.b, 2)
  && positive(item.t) && vector(item.structuralCore, 2)
const envelopeOpening = (item: unknown) =>
  record(item) && text(item.id) && text(item.wall) && text(item.kind)
  && finite(item.centre) && positive(item.width)

function admitOccupiedGeometry(raw: unknown) {
  if (!record(raw) || !text(raw.id) || !record(raw.model)) throw new Error('Missing native occupied geometry')
  const { shell, envelope, court, stair, void: firstFloorVoid, sections, roofDevelopment,
    groundWalls, upperWalls, openings } = raw.model
  if (!positive(shell) || !positive(envelope) || !rectangle(court)
    || !rectangle(stair) || !rectangle(firstFloorVoid)
    || !record(sections) || !finite(sections.groundFFL) || !finite(sections.firstFFL)
    || !record(roofDevelopment) || !finite(roofDevelopment.eavesDatum)
    || !Array.isArray(groundWalls) || groundWalls.length === 0 || !groundWalls.every(wall)
    || !Array.isArray(upperWalls) || upperWalls.length === 0 || !upperWalls.every(wall)
    || !record(openings)
    || !Array.isArray(openings.GROUND) || openings.GROUND.length === 0 || !openings.GROUND.every(envelopeOpening)
    || !Array.isArray(openings.FIRST) || openings.FIRST.length === 0 || !openings.FIRST.every(envelopeOpening)) {
    throw new Error('Native occupied geometry is incomplete for the pre-site handoff')
  }
  return {
    id: raw.id,
    geometry: {
      units: 'mm',
      scope: 'Read-only native occupied source: no plan/section splice, load or services fit, or new edition drawing.',
      shellMm: shell, wallReservationMm: envelope,
      courtXYWHMm: court, stairXYWHMm: stair, firstFloorVoidXYWHMm: firstFloorVoid,
      datums: { groundFflMm: sections.groundFFL, firstFflMm: sections.firstFFL, occupiedStudyEavesMm: roofDevelopment.eavesDatum },
      walls: { GROUND: groundWalls, FIRST: upperWalls },
      envelopeOpenings: { GROUND: openings.GROUND, FIRST: openings.FIRST },
    },
  }
}

async function buildHandoff(input: unknown) {
  const design = requireGeorgianDesignBasis(input)
  const bundle = await compileCurrentDesignBundle(design)
  const { plans, source, stairCorrespondence, occupiedServices, selectedWaterEvent } = bundle
  if (plans.status !== 'NOMINAL_PLAN_ONLY' || occupiedServices.status !== 'compiled'
    || selectedWaterEvent.status !== 'compiled' || !stairCorrespondence) {
    throw new Error('Pre-site handoff requires exact nominal geometry and known retained source comparisons')
  }
  const { house, binding } = readBoundOccupiedServices(resolveCurrentDesign(design))
  const occupiedGeometry = admitOccupiedGeometry(house)
  if (binding.digest !== occupiedServices.bindingDigest
    || JSON.stringify(occupiedGeometry.geometry.stairXYWHMm) !== JSON.stringify(stairCorrespondence.selected.footprintXYWHMm)
    || JSON.stringify([occupiedGeometry.geometry.datums.groundFflMm, occupiedGeometry.geometry.datums.firstFflMm]) !== JSON.stringify(stairCorrespondence.selected.floorDatumsMm)) {
    throw new Error('Pre-site occupied geometry does not match its retained HAD authority and stair evidence')
  }
  // Keep correspondence evidence with each independently read item, not only in sibling metadata.
  const nominalSourceCorrespondence = {
    status: stairCorrespondence.status, diagnostics: stairCorrespondence.diagnostics,
    evidence: stairCorrespondence.evidence,
  }
  const comparison = (result: typeof occupiedServices | typeof selectedWaterEvent) => ({
    status: 'separate-source-comparison' as const,
    joinedToNominalPlan: false,
    source: result.source,
    method: result.method,
    bindingDigest: result.bindingDigest,
    applicability: result.applicability,
    nominalSourceCorrespondence,
  })
  return {
    schema: 'pre-site-reference-handoff/1',
    scope: {
      deliverable: 'pre-site nominal plans, separate occupied geometry and retained comparison evidence',
      constructionRelease: false, coordinatedTechnicalHouse: false,
    },
    source,
    nominalGeometry: {
      status: plans.status, method: plans.method,
      dimensions: plans.nominalDimensions, plans: plans.plans,
      limitations: plans.diagnostics,
      nominalSourceCorrespondence,
    },
    occupiedReferenceGeometry: {
      status: 'separate-occupied-source-geometry',
      joinedToNominalPlan: false,
      architecturalAdoptionAccepted: false,
      applicability: occupiedServices.applicability,
      nominalSourceCorrespondence,
      source: {
        id: occupiedGeometry.id, bindingId: binding.id, bindingDigest: binding.digest,
        authority: binding.authority, consumedInputGitBlobs: house.inputs,
      },
      geometry: occupiedGeometry.geometry,
    },
    separateSourceComparisons: {
      occupiedServices: comparison(occupiedServices),
      selectedWaterEvent: comparison(selectedWaterEvent),
      stairCorrespondence,
    },
    outsideHandoff: {
      ...design.coverage,
      site: { state: 'outside-snapshot', reason: 'No project site, site design or site-specific acceptance is established.' },
      review: { state: 'outside-snapshot', reason: 'Independent external review and technical or physical acceptance are separate.' },
    },
  }
}

const usage = 'Usage: compile-pre-site-handoff.ts CURRENT_DESIGN.json|- | --verify-current HANDOFF.json|-'
const readJson = (arg: string): unknown => JSON.parse(readFileSync(arg === '-' ? 0 : arg, 'utf8'))

async function main() {
  const [command, verifyPath, extra] = process.argv.slice(2)
  if (!command || extra || (command === '--verify-current' ? !verifyPath : verifyPath !== undefined)) throw new Error(usage)
  if (command === '--verify-current' && verifyPath) {
    const observed = readJson(verifyPath)
    const expected = await buildHandoff(readGeorgianDesignSnapshot())
    if (stableJsonStringify(observed) !== stableJsonStringify(expected)) {
      throw new Error('Pre-site artifact differs from the complete current handoff; missing, altered or mislabeled evidence is not verified')
    }
    process.stdout.write(JSON.stringify({
      schema: 'pre-site-reference-handoff-verification/1', status: 'exact-current-handoff',
      source: expected.source, constructionRelease: false, coordinatedTechnicalHouse: false,
    }) + '\n')
    return
  }
  process.stdout.write(JSON.stringify(await buildHandoff(readJson(command))) + '\n')
}
try { await main() } catch (error) {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n')
  process.exitCode = 1
}
