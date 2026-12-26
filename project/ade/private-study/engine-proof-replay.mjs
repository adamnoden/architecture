// Cold-native parity proof for the private Study UI. Run from repository root:
// node --import tsx project/ade/private-study/engine-proof-replay.mjs OUTPUT_DIR [PRIVATE_BUILD_DIR]
// Native calculation never imports an editor/browser adapter.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const [outputArg, buildArg] = process.argv.slice(2)
assert.ok(outputArg, 'Supply a disposable output directory outside public builds')
const output = resolve(outputArg)
const repo = process.cwd()
const load = path => import(pathToFileURL(join(repo, path)).href)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const json = value => JSON.stringify(value)
const hashJson = value => sha(json(value))
const write = async (name, value) => writeFile(join(output, name), typeof value === 'string' ? value : json(value))
await mkdir(output, { recursive: true })
assert.equal((await readdir(output)).length, 0, 'Use a fresh evidence output directory')

const { readGeorgianDesignSnapshot } = await load('compiler/reference-house/current-design/georgian-source.ts')
const { prepareRoomUseComparison } = await load('compiler/reference-house/room-use/comparison.ts')
const { compileRoomUseSchedule, roomUseIntent } = await load('compiler/reference-house/room-use/intent.ts')
const { compileRoomUseEvidence } = await load('compiler/reference-house/room-use/evidence.ts')
const { createCandidatePlanScene } = await load('compiler/reference-house/current-design/candidate-plan.ts')
const { renderDrawingSceneV2Svg } = await load('compiler/publication-drawing-v2/svg.ts')
const { compileCurrentDesignBundle } = await load('compiler/reference-house/current-design/compile.ts')
const { beginDesignEdit, applyDesignEdit, applyJoinedWallDesignEdit, editBase, replayDesignEdit,
  saveDesignDraft, loadDesignDraft } = await load('compiler/reference-house/current-design/edit.ts')
const { inspectHostedOpening } = await load('compiler/reference-house/construction-bay/opening-inspection.ts')

// First cold native basis and direct compiler receipts, independent of the UI.
const design = readGeorgianDesignSnapshot()
console.log('Computing cold native Study source; this may take time.')
const basis = await prepareRoomUseComparison(design)
const review = use => {
  const schedule = compileRoomUseSchedule(basis, roomUseIntent(basis.sourceRevision, use))
  return { intent: schedule.intent, schedule, evidence: compileRoomUseEvidence(basis, schedule.intent) }
}
const study = review('study'), reading = review('dry-reading-room')
const planSvg = renderDrawingSceneV2Svg(createCandidatePlanScene(design, 'GROUND'))
const source = {
  plan: design.source.id,
  acceptedPlanDigest: basis.acceptedPlanDigest,
  sourceBindingsDigest: basis.sourceBindingsDigest,
  documentDigest: basis.documentDigest,
}
const proposal = { source, before: study, proposed: reading }
assert.equal(json(study.schedule.study.boxes), json(reading.schedule.study.boxes))
assert.equal(json(study.schedule.cloak), json(reading.schedule.cloak))
assert.equal(study.schedule.study.nominalAreaM2, reading.schedule.study.nominalAreaM2)
assert.equal(study.evidence.rows.length, 4)
assert.ok(study.evidence.rows.every(row => row.state === 'comparison-only' && /^[a-f0-9]{64}$/.test(row.comparisonDigest)))
assert.ok(reading.evidence.rows.every(row => row.state === 'withdrawn' && !Object.hasOwn(row, 'comparisonDigest') && !Object.hasOwn(row, 'nativeState')))
assert.deepEqual(reading.evidence.diagnostics.map(d => d.affectedOutput), study.evidence.rows.map(row => row.id))
assert.ok(reading.evidence.diagnostics.every(d => d.code === 'STUDY_USE_EVIDENCE_WITHDRAWN' && d.objectId === 'GROUND/G-STUDY' && d.field === 'use'))
assert.equal(json(readGeorgianDesignSnapshot()), json(design))
await write('native-room-use-study.json', study)
await write('native-room-use-reading.json', reading)
await write('native-room-use-proposal.json', proposal)
await write('native-study-plan.svg', planSvg)

// Read-only CCR contract: create a throwaway candidate, never a room-use draft.
// Derive the +100 comparison from the admitted wall and use the registered
// consumer dependencies from the independent #1868 native regression.
const a = beginDesignEdit(design, 'ade-joined-wall-read-only', 'SPECIMEN-ADE-JOINED-WALL-READONLY')
const getWall = (d, id) => d.storeys.GROUND.partitions.find(wall => wall.id === id)
const getRoom = (d, id) => d.storeys.GROUND.rooms.find(room => room.id === id)
const operation = {
  kind: 'move-joined-wall', level: 'GROUND', wallId: 'GROUND/cloak-south',
  coordinateMm: getWall(a.design, 'GROUND/cloak-south').from[1] + 100,
  incidentWallIds: ['GROUND/cloak-west', 'GROUND/study-east', 'GROUND/cloak-east'],
  adjacentRoomIds: ['GROUND/G-STUDY', 'GROUND/G-CLOAK'],
  basisDesignJson: json(a.design),
}
const tx = (state, op) => ({ schema: 'current-design-edit/1', units: 'mm', base: editBase(state), operations: [op] })
const consumers = [
  { id: 'joined-plan', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-south', field: 'from' }, { objectId: 'GROUND/cloak-south', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/G-CLOAK', field: 'boxes' }] },
  { id: 'cloak-opening-host-view', kind: 'view', dependsOn: [{ objectId: 'GROUND/cloak-east', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'to' }, { objectId: 'GROUND/cloak-door', field: 'centreMm' }, { objectId: 'GROUND/cloak-door', field: 'widthMm' }] },
  { id: 'study-fitted', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-STUDY', field: 'boxes' }, { objectId: 'GROUND/study-east', field: 'to' }, { objectId: 'GROUND/cloak-west', field: 'from' }] },
  { id: 'cloak-installation-evidence', kind: 'evidence', dependsOn: [{ objectId: 'GROUND/G-CLOAK', field: 'boxes' }, { objectId: 'GROUND/cloak-west', field: 'from' }, { objectId: 'GROUND/cloak-east', field: 'from' }] },
  { id: 'unrelated-upper', kind: 'view', dependsOn: [{ objectId: 'FIRST/U-BED2', field: 'boxes' }] },
]
const ordinary = applyDesignEdit(a, tx(a, operation), consumers)
assert.equal(ordinary.status, 'rejected')
assert.equal(ordinary.state, a)
assert.ok(!Object.hasOwn(ordinary, 'effects'))
const joined = applyJoinedWallDesignEdit(a, tx(a, operation), consumers)
assert.equal(joined.status, 'applied')
const b = joined.state
assert.equal(b.revision, 1)
assert.equal(b.undo.length, 1)
assert.equal(b.undo[0].changes.length, 7)
const beforeBundle = await compileCurrentDesignBundle(a.design)
const afterBundle = await compileCurrentDesignBundle(b.design)
assert.equal(afterBundle.plans.status, 'CANDIDATE_NOMINAL_PLAN_ONLY')
assert.deepEqual(afterBundle.plans.disciplineBindings, [])
assert.equal(afterBundle.stairCorrespondence, null)
for (const domain of [afterBundle.occupiedServices, afterBundle.selectedWaterEvent]) {
  assert.equal(domain.status, 'unavailable')
  assert.ok(domain.diagnostics.some(d => d.code === 'DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
}
assert.notEqual(json(beforeBundle.plans.plans.GROUND), json(afterBundle.plans.plans.GROUND))
assert.equal(json(beforeBundle.plans.plans.FIRST), json(afterBundle.plans.plans.FIRST))
assert.equal(json(a.design.storeys.FIRST), json(b.design.storeys.FIRST))
const openingRef = { bayId: 'JOINED-CLOAK', level: 'GROUND', hostWallId: 'GROUND/cloak-east', openingId: 'GROUND/cloak-door' }
const beforeOpening = inspectHostedOpening(a.design, openingRef)
const afterOpening = inspectHostedOpening(b.design, openingRef)
assert.equal(json(beforeOpening.row), json(afterOpening.row))
assert.equal(json(beforeOpening.model.cutout.rect), json(afterOpening.model.cutout.rect))
assert.deepEqual(beforeOpening.row.axisIntervalMm, [1700, 2500])
assert.equal(afterOpening.model.plan.nodes[0].point.y - beforeOpening.model.plan.nodes[0].point.y, 100)
assert.equal(json(beforeOpening.model.plan.nodes[1]), json(afterOpening.model.plan.nodes[1]))
const areaMm2 = room => room.boxes.reduce((sum, box) => sum + box.width * box.depth, 0)
const studyBefore = getRoom(a.design,'GROUND/G-STUDY'), studyAfter = getRoom(b.design,'GROUND/G-STUDY')
const cloakBefore = getRoom(a.design,'GROUND/G-CLOAK'), cloakAfter = getRoom(b.design,'GROUND/G-CLOAK')
assert.equal(areaMm2(studyAfter) - areaMm2(studyBefore), 140000)
assert.equal(areaMm2(cloakBefore) - areaMm2(cloakAfter), 140000)
const stage = (state, bundle, opening) => {
  const plans = Object.fromEntries(['GROUND', 'FIRST'].map(level => {
    const scene = bundle.plans.plans[level]
    const svg = renderDrawingSceneV2Svg(scene)
    return [level, { sceneHash: hashJson(scene), svgHash: sha(svg) }]
  }))
  return {
    planDigest: bundle.plans.source.planDigest,
    plans,
    roomReservations: ['GROUND/G-STUDY','GROUND/G-CLOAK'].map(id => ({ ...getRoom(state.design,id), areaMm2: areaMm2(getRoom(state.design,id)) })),
    opening: { row: opening.row, rowHash: hashJson(opening.row), cutout: opening.model.cutout.rect, nodes: opening.model.plan.nodes },
    holds: {
      plans: { status: bundle.plans.status, disciplineBindings: bundle.plans.disciplineBindings, diagnostics: bundle.plans.diagnostics },
      occupiedServices: bundle.occupiedServices,
      selectedWaterEvent: bundle.selectedWaterEvent,
      stairCorrespondence: bundle.stairCorrespondence,
    },
  }
}
const joinedBefore = stage(a, beforeBundle, beforeOpening)
const joinedAfter = stage(b, afterBundle, afterOpening)
const adverse = applyJoinedWallDesignEdit(a, tx(a, { ...operation, coordinateMm: beforeOpening.row.axisIntervalMm[0] }), consumers)
assert.equal(adverse.status, 'rejected')
assert.equal(adverse.state, a)
assert.ok(!Object.hasOwn(adverse, 'effects'))
const { basisDesignJson: _basisDesignJson, ...operationSummary } = operation
const expectedSide = value => ({
  planDigest: value.planDigest,
  groundHash: value.plans.GROUND.sceneHash,
  firstHash: value.plans.FIRST.sceneHash,
  openingRowHash: value.opening.rowHash,
  openingCutoutHash: hashJson(value.opening.cutout),
  openingRow: value.opening.row,
  hostNodes: value.opening.nodes,
})
const expectedJoinedReference = {
  candidateId: a.design.source.id,
  operation: operationSummary,
  before: expectedSide(joinedBefore),
  after: expectedSide(joinedAfter),
  changes: b.undo[0].changes,
  effects: joined.effects,
  ordinaryRejection: ordinary.diagnostic,
  adverseRejection: adverse.diagnostic,
  controls: {
    groundChanged: joinedBefore.plans.GROUND.sceneHash !== joinedAfter.plans.GROUND.sceneHash,
    firstUnchanged: joinedBefore.plans.FIRST.sceneHash === joinedAfter.plans.FIRST.sceneHash,
    openingRowUnchanged: joinedBefore.opening.rowHash === joinedAfter.opening.rowHash,
    openingCutoutUnchanged: hashJson(joinedBefore.opening.cutout) === hashJson(joinedAfter.opening.cutout),
  },
  status: afterBundle.plans.status,
  planDiagnostics: afterBundle.plans.diagnostics,
  occupiedServices: afterBundle.occupiedServices,
  selectedWaterEvent: afterBundle.selectedWaterEvent,
  stairCorrespondence: afterBundle.stairCorrespondence,
}
await write('native-joined-reference.json', expectedJoinedReference)
const joinedProof = {
  ordinaryRejection: ordinary.diagnostic,
  changes: b.undo[0].changes,
  effects: joined.effects,
  before: joinedBefore,
  after: joinedAfter,
}
await write('native-joined-wall.json', joinedProof)
for (const [phase, bundle] of [['before', beforeBundle], ['after', afterBundle]]) {
  for (const level of ['GROUND','FIRST'])
    await write(`native-joined-${phase}-${level.toLowerCase()}.svg`, renderDrawingSceneV2Svg(bundle.plans.plans[level]))
}
// CCR's saved geometry is not a room-use portable intent. A new session and
// inverse replay have exact candidate source/geometry but don't persist history.
const undo = replayDesignEdit(b, editBase(b), 'undo', consumers)
assert.equal(undo.status, 'applied')
assert.equal(saveDesignDraft(undo.state), saveDesignDraft(a))
assert.equal(json(await compileCurrentDesignBundle(undo.state.design)), json(beforeBundle))
const redo = replayDesignEdit(undo.state, editBase(undo.state), 'redo', consumers)
assert.equal(redo.status, 'applied')
assert.equal(saveDesignDraft(redo.state), saveDesignDraft(b))
const cold = loadDesignDraft(saveDesignDraft(b), 'cold-native-reloaded')
assert.equal(cold.undo.length, 0)
assert.equal(saveDesignDraft(cold), saveDesignDraft(b))
assert.equal(applyJoinedWallDesignEdit(cold, tx(a,operation), consumers).status, 'rejected')
assert.equal(json(await compileCurrentDesignBundle(cold.design)), json(afterBundle))
const nativeSources = [
  'compiler/reference-house/current-design/georgian-source.ts',
  'compiler/reference-house/current-design/edit.ts',
  'compiler/reference-house/current-design/compile.ts',
  'compiler/reference-house/current-design/candidate-plan.ts',
  'compiler/reference-house/construction-bay/opening-inspection.ts',
  'compiler/reference-house/room-use/comparison.ts',
  'compiler/reference-house/room-use/intent.ts',
  'compiler/reference-house/room-use/evidence.ts',
  'compiler/publication-drawing-v2/svg.ts',
  'project/ccr/studies/working-house-comparison.json',
  'package-lock.json',
]
const privateSources = (await readdir(join(repo, 'project/ade/private-study'))).filter(file => /\.(ts|mjs|html|css)$/.test(file)).sort()
  .map(file => 'project/ade/private-study/' + file)
const sourceSha256 = Object.fromEntries(await Promise.all([...nativeSources, ...privateSources].map(async path => [path, sha(await readFile(join(repo, path)))])))
const manifest = {
  sourceSha256,
  revision: basis.sourceRevision,
  source,
  head: execFileSync('git', ['rev-parse','HEAD'], { encoding: 'utf8' }).trim(),
  native: {
    studyReceiptSha256: hashJson(study), readingReceiptSha256: hashJson(reading), proposalSha256: hashJson(proposal),
    nominalPlanSvgSha256: sha(planSvg),
    unchangedStudyBoxesSha256: hashJson(study.schedule.study.boxes), unchangedCloakSha256: hashJson(study.schedule.cloak),
    joinedBefore, joinedAfter,
    originalSavedSha256: sha(saveDesignDraft(a)), undoSavedSha256: sha(saveDesignDraft(undo.state)),
    movedSavedSha256: sha(saveDesignDraft(b)), redoSavedSha256: sha(saveDesignDraft(redo.state)),
  },
}
await write('native-manifest.json', manifest)
console.log('Cold native source', basis.sourceRevision)
console.log('Room use study/reading', manifest.native.studyReceiptSha256, manifest.native.readingReceiptSha256)
console.log('Joined before/after GROUND scene', joinedBefore.plans.GROUND.sceneHash, joinedAfter.plans.GROUND.sceneHash)
console.log('Unchanged FIRST scene', joinedBefore.plans.FIRST.sceneHash)
console.log('Native output written to', output)

// For actual browser comparison, build the separate private Study candidate
// and pass its directory. No server writes, website assembly, or public gates.
if (buildArg) {
  const build = resolve(buildArg)
  const require = createRequire(join(repo, 'package.json'))
  const puppeteer = require('puppeteer')
  const files = new Map()
  const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }
  for (const file of await readdir(build, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    const path = join(file.parentPath, file.name)
    files.set('/architecture' + path.slice(build.length), await readFile(path))
  }
  assert.equal(files.size, 3, 'Private Study artifact should contain only its three local files')
  const server = createServer((req, res) => {
    if (!files.has(req.url)) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': mime[extname(req.url)], 'Cache-Control': 'no-store' }).end(files.get(req.url))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/architecture/room-use.html'
  const key = 'ovid-room-use-draft/1'
  const equalReceipt = async (page, expected, selector = '#current-room-receipt') => {
    await page.waitForFunction((id, text) => {
      const raw = document.querySelector(id)?.textContent
      try { return raw && JSON.stringify(JSON.parse(raw)) === text } catch { return false }
    }, {}, selector, json(expected))
    const received = JSON.parse(await page.$eval(selector, el => el.textContent))
    assert.equal(json(received), json(expected))
    return received
  }
  const click = async (page, id) => {
    await page.bringToFront()
    await page.waitForSelector('#' + id + ':enabled')
    await page.click('#' + id)
  }
  const ready = page => page.waitForSelector('main:not([hidden])')
  const rawCheckpoint = page => page.evaluate(k => localStorage.getItem(k), key)
  // Compare every authored SVG child from the native render, not a visually
  // similar screenshot or mutated wrapper. Only the declared UI overlays differ.
  const verifyDrawing = async (page, label) => {
    const drawing = await page.evaluate((native, expectedLabel) => {
      const template = document.createElement('template')
      template.innerHTML = native
      const expected = template.content.querySelector('svg')
      const actual = document.querySelector('#plan svg')
      const nativeMarkup = Array.from(expected.children).map(el => el.outerHTML)
      const actualMarkup = Array.from(actual.children).filter(el => el.id !== 'study-target' && el.id !== 'cloak-label').map(el => el.outerHTML)
      return {
        actualMarkup, nativeMarkup,
        geometry: actual.querySelector('#study-target path')?.getAttribute('d'),
        studyLabel: actual.querySelector('#study-label')?.textContent,
        cloakLabel: actual.querySelector('#cloak-label')?.textContent,
        svg: actual.outerHTML,
        expectedLabel,
      }
    }, planSvg, label)
    assert.deepEqual(drawing.actualMarkup, drawing.nativeMarkup)
    assert.ok(drawing.geometry)
    assert.equal(drawing.studyLabel, label)
    assert.equal(drawing.cloakLabel, study.schedule.cloak.label)
    return drawing
  }
  let browser
  const pageErrors = []
  const captured = {}
  try {
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
    const open = async context => {
      const page = await context.newPage()
      page.setDefaultTimeout(15000)
      page.on('pageerror', error => pageErrors.push(error.message))
      await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
      await page.goto(url)
      await ready(page)
      assert.equal(await page.$eval('meta[name="study-entry"]', el => el.content.split('/').at(-1)), basis.sourceRevision)
      return page
    }
    const page = await open(browser.defaultBrowserContext())
    assert.equal(await rawCheckpoint(page), null)
    captured.browser = await browser.version()
    captured.studyAccepted = hashJson(await equalReceipt(page, study))
    const initialDrawing = await verifyDrawing(page, study.schedule.study.label)
    await write('browser-study-before.svg', initialDrawing.svg)
    await page.screenshot({ path: join(output, 'browser-study-before.png'), fullPage: true })

    await click(page, 'find-study')
    await page.select('#room-use', 'dry-reading-room')
    await click(page, 'review')
    await page.waitForSelector('#commit:enabled')
    captured.proposal = hashJson(await equalReceipt(page, proposal, '#receipt'))
    captured.readingProposed = hashJson(await equalReceipt(page, reading))
    const proposedDrawing = await verifyDrawing(page, reading.schedule.study.label)
    assert.equal(initialDrawing.geometry, proposedDrawing.geometry)
    await write('browser-study-after.svg', proposedDrawing.svg)
    await write('browser-room-use-proposal.json', JSON.parse(await page.$eval('#receipt', el => el.textContent)))
    await page.screenshot({ path: join(output, 'browser-study-after.png'), fullPage: true })
    // Old comparison digests may appear in explicitly historical "before"
    // evidence, but cannot remain in the current compiler result.
    const live = JSON.parse(await page.$eval('#current-room-receipt', el => el.textContent))
    assert.ok(live.evidence.rows.every(row => row.state === 'withdrawn' && !Object.hasOwn(row, 'comparisonDigest') && !Object.hasOwn(row, 'nativeState')))
    assert.ok(live.evidence.rows.every(row => row.reason.length > 0))
    // The actual checkpoint keeps only intent—not geometry or technical data.
    await click(page, 'commit')
    await page.waitForSelector('#draft-undo:enabled')
    const checkpoint = await rawCheckpoint(page)
    const saved = JSON.parse(checkpoint)
    assert.deepEqual(saved.timeline, [null, reading.intent])
    captured.readingKept = hashJson(await equalReceipt(page, reading))
    await click(page, 'draft-undo')
    await page.waitForSelector('#draft-redo:enabled')
    captured.studyUndone = hashJson(await equalReceipt(page, study))
    const undone = JSON.parse(await rawCheckpoint(page))
    assert.deepEqual(undone.timeline, saved.timeline)
    assert.equal(undone.cursor, 0)
    assert.notEqual(undone.checkpointId, saved.checkpointId)
    const undoneDrawing = await verifyDrawing(page, study.schedule.study.label)
    assert.equal(undoneDrawing.geometry, initialDrawing.geometry)
    await click(page, 'draft-redo')
    await page.waitForSelector('#draft-undo:enabled')
    captured.readingRedone = hashJson(await equalReceipt(page, reading))
    const redone = await rawCheckpoint(page)
    assert.equal(JSON.parse(redone).cursor, 1)
    assert.equal(json(JSON.parse(redone).timeline), json(saved.timeline))
    assert.notEqual(JSON.parse(redone).checkpointId, undone.checkpointId)
    await page.reload()
    await ready(page)
    captured.readingReloaded = hashJson(await equalReceipt(page, reading))
    assert.equal(await rawCheckpoint(page), redone)

    // Real download and file chooser into another context: no preexisting
    // checkpoint may be mistaken for imported data or receipt authority.
    await (await page.createCDPSession()).send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: output })
    await click(page, 'export')
    const exportedPath = join(output, 'ovid-study-room-use.json')
    for (let i = 0; i < 150; i++) {
      try { if (await readFile(exportedPath, 'utf8') === json(reading.intent)) break } catch {}
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    assert.equal(await readFile(exportedPath, 'utf8'), json(reading.intent))
    const otherContext = await browser.createBrowserContext()
    const other = await open(otherContext)
    assert.equal(await rawCheckpoint(other), null)
    captured.otherAccepted = hashJson(await equalReceipt(other, study))
    const [picker] = await Promise.all([other.waitForFileChooser(), click(other, 'import')])
    await picker.accept([exportedPath])
    await other.waitForSelector('#commit:enabled')
    assert.equal(await rawCheckpoint(other), null)
    captured.otherImported = hashJson(await equalReceipt(other, reading))
    await click(other, 'commit')
    await other.waitForSelector('#draft-undo:enabled')
    captured.otherKept = hashJson(await equalReceipt(other, reading))
    assert.equal(await rawCheckpoint(page), redone)
    assert.notEqual(JSON.parse(await rawCheckpoint(other)).checkpointId, JSON.parse(redone).checkpointId)
    await click(other, 'draft-reset')
    captured.otherReset = hashJson(await equalReceipt(other, study))
    assert.deepEqual(JSON.parse(await rawCheckpoint(other)).timeline, [null])
    assert.equal(await rawCheckpoint(page), redone)
    await otherContext.close()
    await click(page, 'draft-reset')
    captured.studyReset = hashJson(await equalReceipt(page, study))
    assert.deepEqual(JSON.parse(await rawCheckpoint(page)).timeline, [null])
    const resetDrawing = await verifyDrawing(page, study.schedule.study.label)
    assert.equal(resetDrawing.geometry, initialDrawing.geometry)

    // Read-only comparison is a presentation of a separate native compiler
    // candidate; it never alters the room-use checkpoint or public editor.
    const checkpointBeforeJoinedProof = await rawCheckpoint(page)
    await click(page, 'joined-wall-run')
    const readOnly = await equalReceipt(page, expectedJoinedReference, '#joined-wall-receipt')
    await write('browser-joined-wall.json', readOnly)
    captured.joinedReceipt = hashJson(readOnly)
    const expectedBrowserJoined = {
      candidateId: expectedJoinedReference.candidateId,
      operation: expectedJoinedReference.operation,
      before: { groundHash: joinedBefore.plans.GROUND.sceneHash, firstHash: joinedBefore.plans.FIRST.sceneHash },
      after: { groundHash: joinedAfter.plans.GROUND.sceneHash, firstHash: joinedAfter.plans.FIRST.sceneHash },
      changes: joinedProof.changes,
      effects: joinedProof.effects,
      ordinaryRejection: expectedJoinedReference.ordinaryRejection,
      adverseRejection: expectedJoinedReference.adverseRejection,
    }
    const browserJoined = await equalReceipt(page, expectedBrowserJoined, '#joined-wall-browser-receipt')
    await write('browser-joined-wall-live.json', browserJoined)
    captured.joinedLiveReceipt = hashJson(browserJoined)
    for (const [phase, bundle] of [['before', beforeBundle], ['after', afterBundle]]) {
      const svg = await page.$eval('#joined-wall-' + phase, img => decodeURIComponent(img.getAttribute('src').split(',').slice(1).join(',')))
      const nativeSvg = renderDrawingSceneV2Svg(bundle.plans.plans.GROUND)
      assert.equal(svg, nativeSvg)
      await write('browser-joined-' + phase + '.svg', svg)
      captured['joinedSvg' + phase] = sha(svg)
    }
    await page.screenshot({ path: join(output, 'browser-joined-wall.png'), fullPage: true })
    assert.equal(await rawCheckpoint(page), checkpointBeforeJoinedProof)
    await equalReceipt(page, study)
    assert.deepEqual(pageErrors, [])
    captured.artifactSha256 = Object.fromEntries([...files].map(([url, bytes]) => [url, sha(bytes)]))
    captured.finalCheckpoint = JSON.parse(await rawCheckpoint(page))
    await write('browser-manifest.json', captured)
    console.log('Browser/native cold room-use parity, geometry, checkpoint, portability and rollback passed', captured)
  } finally {
    await browser?.close()
    server.close()
  }
}
