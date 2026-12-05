import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepareCurrentDesignCompile } from '../../../../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { deriveBoundOccupiedServiceHouse, readNativeOccupiedServiceBinding } from '../current-house-service-outputs.mjs'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const pdfName = 'Ovids-House-Pre-site-Design-Folio.pdf'
const bytesAt = path => readFileSync(resolve(root, path))
const gitBlob = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const sha256 = b => createHash('sha256').update(b).digest('hex')
const modelJson = h => JSON.stringify(h) + '\n'
const readMap = () => JSON.parse(readFileSync(new URL('./source-map.json', import.meta.url), 'utf8'))

function requireSameReceiptSet(observed, expected) {
  const keys = new Set([...Object.keys(observed), ...Object.keys(expected)])
  assert.equal(Object.keys(expected).length, 17, 'Expected exactly seventeen authored HAD input receipts')
  for (const key of keys) assert.ok(observed[key] && observed[key] === expected[key], `Occupied input receipt drift: ${key}`)
}

function checkBlob(path, expected) {
  assert.ok(expected && gitBlob(bytesAt(path)) === expected, `Source identity drift: ${path}`)
}

/** Compare admitted owner-bound sources. A Rev02 plan name or matching FFL is not enough to join their geometry. */
export function verifyFolioSource(map, house, compilerSource, drawings) {
  const occupied = map.occupiedReference
  const nominal = map.nominalReference
  const study = map.studyComparison
  assert.equal(map.schema, 'had-presite-folio-source/1')
  assert.equal(map.edition, 'held-pre-site')
  assert.equal(house.id, occupied.sourceId, 'Expected separate occupied development, not the nominal design')
  assert.equal(occupied.scope, 'occupied-development-comparison')
  assert.equal(nominal.scope, 'accepted-nominal-comparator')
  assert.equal(study.scope, 'local-sw200-comparison-unselected', 'The Study must not be silently joined or selected')
  assert.notEqual(house.id, compilerSource.id, 'Nominal and occupied source identifiers must remain distinct')
  assert.equal(compilerSource.id, nominal.sourceId, 'Wrong nominal comparator')
  assert.equal(compilerSource.planDigest, nominal.planDigest, 'Nominal comparator digest changed')
  const stair = drawings.stairCorrespondence
  assert.equal(stair.status, 'different-source-geometry', 'Nominal and occupied stair correspondence is not the reviewed split')
  assert.deepEqual(stair.nominal.footprintXYWHMm, map.stairComparisons.nominalXYWHMm)
  assert.deepEqual(stair.selected.footprintXYWHMm, map.stairComparisons.occupiedXYWHMm)
  assert.deepEqual(house.model.stair, stair.selected.footprintXYWHMm, 'Occupied drawing must not use the nominal stair or a translated model')
  for (const s of [stair.nominal, stair.selected]) assert.deepEqual(s.floorDatumsMm, map.stairComparisons.floorDatumsMm)
  assert.deepEqual(stair.evidence, { geometrySelected: false, structuralAcceptance: false, ownerAcceptance: false })
  assert.equal(drawings.applicability.nominalPlanApplicability.state, 'withheld-for-source-correspondence')
  assert.equal(drawings.bindingDigest, occupied.bindingDigest, 'Occupied authority binding changed')
  requireSameReceiptSet(house.inputs, occupied.inputReceipts)
  assert.equal(house.siteAccepted, false)
  assert.equal(house.installedPerformance, false)
  for (const scope of ['hydraulic', 'structural', 'materials', 'weather', 'physicalRenewal', 'site']) {
    assert.equal(house.model.technicalAdmission[scope], false, `Do not repurpose this held folio as evidence of ${scope} acceptance`)
  }
  assert.equal(house.model.technicalAdmission.qualifiedFirstHarm, null)
  assert.equal(sha256(modelJson(house)), occupied.modelSha256, 'Derived occupied model changed; review the whole geometry before repinning')
  assert.deepEqual(Object.keys(drawings.drawings).sort(), Object.keys(occupied.nativeDrawingSha256).sort())
  for (const [name, svg] of Object.entries(drawings.drawings)) {
    assert.equal(sha256(svg), occupied.nativeDrawingSha256[name], `Compiled artwork identity changed: ${name}`)
    assert.equal(svg, bytesAt(`project/had/studies/${name}`).toString(), `Compiled artwork differs from its owning HAD output: ${name}`)
  }
}

export async function readPreSiteFolioSource() {
  const map = readMap()
  for (const [key, expected] of Object.entries(map.sourceAnchors)) checkBlob(key, expected)
  for (const key of ['request', 'producer', 'day', 'floor']) {
    const path = map.studyComparison[key]
    checkBlob(path, map.sourceAnchors[path])
  }
  const binding = readNativeOccupiedServiceBinding()
  requireSameReceiptSet(binding.inputReceiptIdentities, map.occupiedReference.inputReceipts)
  const house = deriveBoundOccupiedServiceHouse(binding)
  const compiler = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
  const drawings = await compiler.occupiedServiceDrawings()
  verifyFolioSource(map, house, compiler.source, drawings)
  return { map, house, compilerSource: compiler.source, drawings }
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root, stdio: 'inherit', env: { ...process.env, TSX_DISABLE_CACHE: '1' },
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${command} ${args[0]} exited ${result.status ?? result.signal}`)
}

function outsideCheckout(path) {
  const destination = join(realpathSync(dirname(resolve(path))), basename(resolve(path)))
  const offset = relative(realpathSync(root), destination)
  if (!isAbsolute(offset) && offset !== '..' && !offset.startsWith('../')) throw new Error('Use a private output directory outside the checkout')
  if (existsSync(destination)) throw new Error('Choose a new private output directory')
  return destination
}

async function main(args) {
  const [mode, path, ...extra] = args
  if (extra.length || !((mode === '--check' && !path) || (mode === '--render' && path))) {
    throw new Error('Use --check or --render <new directory outside the checkout>')
  }
  const output = path ? outsideCheckout(path) : null
  const { map, house, drawings } = await readPreSiteFolioSource()
  // Check the existing author-owned native Study producer as a distinct saved comparison.
  // No refreshed study bindings, historical drawing fallback, or partial PDF may stand in.
  run(process.execPath, ['--import', 'tsx', map.studyComparison.producer, '--check'])
  if (!output) {
    console.log('Verified HAD/Study folio sources; no geometry selection, physical or owner acceptance')
    return
  }
  const stage = mkdtempSync(join(tmpdir(), 'ovid-presite-folio-'))
  try {
    writeFileSync(join(stage, 'occupied-house.json'), modelJson(house))
    for (const [field, name] of [['day', 'study-native.pdf'], ['floor', 'study-floor-native.pdf']]) {
      run('inkscape', [map.studyComparison[field], '--export-type=pdf', `--export-filename=${join(stage, name)}`])
    }
    run('python3', [fileURLToPath(new URL('./folio.py', import.meta.url)), stage])
    const artifact = join(stage, pdfName)
    const outputMap = { ...map, verifiedStairCorrespondence: drawings.stairCorrespondence, pdfSha256: sha256(readFileSync(artifact)) }
    mkdirSync(output, { mode: 0o700 })
    copyFileSync(artifact, join(output, pdfName))
    writeFileSync(join(output, 'verified-source-map.json'), JSON.stringify(outputMap, null, 2) + '\n')
    console.log(`Rendered ${pdfName}; SHA256 ${outputMap.pdfSha256}; held pre-site only`)
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(process.argv.slice(2)) }
  catch (error) {
    console.error(`Pre-site folio not issued: ${error.message}`)
    process.exitCode = 1
  }
}
