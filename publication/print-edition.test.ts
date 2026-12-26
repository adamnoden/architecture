import { composeBook, readSource, select } from './print-edition/book.js'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, symlinkSync, linkSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { omitPlateLabel } from './print-edition/omit-plate-label.js'
import { composeStudyBayPlates, studyBaySourcePaths } from './print-edition/study-bay-plates.js'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { publicPrintFilename, validateVerifiedPrint, validatePrintPdfObjects, validatePrintSurface, listPrintSurface } from './print-edition/release.js'

import { compileFirstFloorDevelopmentPlate } from './print-edition/first-floor-development.js'
import { createNorthCorridorCandidate, northCorridorIds } from '../project/had/studies/north-corridor/source.js'
import { translateDrawingPrimitive } from '../compiler/publication-drawing-v2/composition.js'
import { readGeorgianDesignSnapshot } from '../compiler/reference-house/current-design/georgian-source.js'
import { compilePublicationPlanAssets, compilePublicationArchitectureAssets } from './current-assets.js'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const scripts = JSON.parse(read('../package.json')).scripts as Record<string, string>

test('only the explicit Print Edition target opts into its isolated configuration', () => {
  assert.match(scripts['publication:build:print-edition'], /publication\/print-edition\/vivliostyle.config.js$/)
  for (const name of ['publication:build', 'publication:build:primer', 'publication:build:smoke']) {
    assert.match(scripts[name], /publication\/vivliostyle.config.js$/)
    assert.doesNotMatch(scripts[name], /print-edition/)
  }
  const config = read('print-edition/vivliostyle.config.js')
  assert.match(config, /\.proof\/print-edition/)
  assert.match(config, /ovids-house-print-edition\.pdf/)
  assert.doesNotMatch(config, /'dist'/)
})

test('Print carries the argument through its application to a distinct closing chapter and sources', () => {
  const { html, pages, sources } = composeBook()
  const index = (id: string) => pages.findIndex(p => p.id === id)
  assert.deepEqual([...new Set(pages.map(p => p.chapter))], ['', 'Preface', '1','2','3','4','5','6','7','8','9','Notes'])
  assert.equal(pages.length, [...html.matchAll(/class="leaf\b/g)].length)
  assert.ok(pages.every((p, i) => p.page === i + 1 && p.text.length > 10))
  assert.equal(pages.find(p => p.text.includes('The Reference House'))?.id, 'practice')
  for (const [left, right] of [['installed','removed'], ['fixed','timber'], ['ground','first'], ['section','flank']]) {
    assert.equal(index(left) % 2, 1)
    assert.equal(index(right), index(left) + 1)
  }
  const rules = sources['docs/manuscript/governing-principles.md'].anchors
  const provisions = Object.values(rules).flatMap(a => Object.keys(a))
  for (let i = 1; i <= 11; i++) assert.ok(provisions.includes('## ' + i + '.'))
  assert.match(html, /A house may stand for generations/)
  assert.match(html, /John Thorpe’s 1595–1603 plan for Beaufort House in Chelsea probably proposed its reconstruction/)
  const preface = read('../docs/manuscript/preface.md')
  const opening = pages.filter(p => p.chapter === 'Preface').map(p => p.text).join('\n')
  for (const prefix of ['A house may stand for generations', 'Architecture contains knowledge',
    'An outsider can therefore', 'Standardisation is often']) {
    assert.ok(opening.includes(select(preface, prefix)), 'Preserve approved passage: ' + prefix)
  }
  assert.match(html, /Some durable inventions are agreements about where things meet\./)
  assert.match(html, /Familiarity creates the opposite risk: a choice can stop looking like a choice\./)
  assert.match(html, /selective permanence/)
  assert.match(html, /Support, safe handling, temporary weather protection and reinstatement of the seals remain to be resolved/)
  assert.match(pages[index('fixed')].text, /fixed treatment has its own cover for the mapped service access/)
  assert.match(pages[index('timber')].text, /Neither finish nor hardware is selected/)
  assert.match(pages[index('timber')].text, /loaded handling and reinstatement remain unproved/)
  for (const phrase of ['343 millimetres wide and 726.5 millimetres high',
    'guarded full-scale dry trial', 'Independent lower supports carry the face',
    'five room-facing screws', 'two ordinary pulls', 'without lifting',
    'No specimen has been made or tested', 'Forty millimetres of local withdrawal',
    'subsequent supported handling operation remains unproved']) {
    assert.ok(pages[index('lining')].text.includes(phrase), phrase)
  }
  assert.match(html, /one unbuilt house/)
  assert.match(html, /unoccupied void/)
  assert.match(html, /later levels and pavilion are not yet represented in a coordinated drawing set/)
  assert.match(html, /conventional dry floors/)
  assert.ok(pages[index('choices')].text.includes(
    'A garden-side route for ordinary runoff and a separate service-side fallback beneath the dry gallery for a blocked garden-side outlet ' +
    'are under study, but have not yet been reconciled with the plans shown here. ' +
    'The fallback must make a blockage visible, protect the dry approaches and lead water safely beyond the house. ' +
    'Until its final discharge, independence under failure and hydraulic performance are established, ' +
    'the court and site arrangement must not depend upon it.'
  ))
  assert.doesNotMatch(html, /github\.com|Appendix|Revision|Reader.s Guide|https?:/)
  const plates = JSON.parse(read('print-edition/plates.json'))
  assert.deepEqual(pages.map(p => p.plate).filter(Boolean), plates.map((a: {name: string}) => a.name))
  assert.equal(plates.length, 13)
  for (const i of [2, 9, 11]) assert.equal(plates[i].crop, plates[i + 1].crop)
  assert.match(read('print-edition/prepare.ts'), /selected-opening-renewal\.svg/)
  assert.doesNotMatch(read('print-edition/prepare.ts'), /window-replacement-access|window-replacement-head-jamb-sill/)
  assert.match(read('../.github/workflows/validate-pr.yml'), /python3 publication\/print-edition\/verify\.py/)
})

test('Print retains the approved bridge, domestic comparison, adverse precedent and honest application', () => {
  const { pages } = composeBook()
  const chapter = (id: string) => pages.filter(p => p.chapter === id).map(p => p.text).join('\n')
  assert.match(chapter('Preface'), /The shape of the problem can survive all of that improvement untouched\.\s+In a building, the distinction becomes clearest when something needs to be repaired\./)
  for (const phrase of ['ISO 20887', 'NEXT21', 'Hiroyuki Sasakura', 'lost kitchen access',
    'temporary accommodation', 'not a controlled trial', 'from isolation to restored use',
    'excellent conventional construction at equal performance', 'area, material and cost reserved beforehand']) {
    assert.ok(chapter('1').includes(phrase), phrase)
  }
  assert.match(chapter('2'), /maintenance savings cannot be presumed to return through the sale price/)
  assert.match(chapter('3'), /first be assessed for repair in place or renewal of its worn members/)
  assert.match(chapter('7'), /money, authority to alter it or access to a competent trade/)
  for (const phrase of ['favourable conditions', 'earlier architectural study', 'without a walk-in wardrobe',
    'detached wet-service pavilion', 'not a coordinated new house', 'If a simpler arrangement gives better rooms']) {
    assert.ok(chapter('8').includes(phrase), phrase)
  }
  const after = pages.find(p => p.id === 'after-work')!
  assert.equal(after.chapter, '9')
  assert.ok('title' in after && after.title === 'After the work')
  assert.equal(pages[pages.indexOf(after) + 1].id, 'notes')
  assert.match(after.text, /When a repair is finished, the furniture can be put back\./)
  assert.match(after.text, /A mason makes the opening, and a joiner, a hundred years later, makes a new window to fit it\./)
  assert.ok(after.text.endsWith('That room, rather than the means by which it is maintained, is the thing worth keeping.'))
  assert.doesNotMatch(chapter('8'), /One day someone who has never met the architect/)
  const authority = JSON.parse(read('print-edition/sources.json'))
  assert.ok(authority['docs/manuscript/principle-08-repose.md'].anchors['9'])

})

test('Study illustration binds the fixed room and guarded trial, refusing changed or missing source', () => {
  const repo = fileURLToPath(new URL('../', import.meta.url))
  const plates = composeStudyBayPlates(repo)
  assert.deepEqual(plates.map(p => p.name), ['study-bay-context', 'study-bay-renewal'])
  assert.ok(plates.every(p => p.path === 'project/ias/studies/crafted-study-eye-level-day.svg' &&
    p.composition === 'publication/print-edition/study-bay-plates.ts'))
  assert.notEqual(plates[0].printSha256, plates[1].printSha256)
  const snapshot = composeBook().snapshot
  for (const path of [...studyBaySourcePaths, 'publication/print-edition/study-bay-plates.ts']) {
    assert.ok(snapshot.has(path), path + ' must invalidate a stale receipt')
  }
  const receipt = 'project/ias/studies/removable-study-bay/results.json'
  assert.throws(() => composeStudyBayPlates(repo, path => path === receipt
    ? Buffer.concat([readSource(path), Buffer.from(' ')]) : readSource(path)), /Study bay source requires review/)
  assert.throws(() => composeStudyBayPlates(repo, path => {
    if (path === receipt) throw new Error('Missing trial source')
    return readSource(path)
  }), /Missing trial source/)
  const manifest = JSON.parse(read('print-edition/plates.json'))
  for (const name of ['ground-plan']) {
    assert.ok(manifest.find((p: {name: string}) => p.name === name).omittedLabels.includes('north'))
  }
})

test('Separate first-floor development plate exactly projects the selected corridor and fails closed', () => {
  const candidate = createNorthCorridorCandidate()
  const plate = compileFirstFloorDevelopmentPlate()
  assert.equal(plate.source.id, 'SPECIMEN-NORTH-CORRIDOR')
  assert.equal(plate.scene.scaleDenominator, 100)
  assert.equal(plate.native.primitives.length, 173)
  const dx = 27 - (plate.native.widthMm - 120) / 2
  const dy = 28 - (plate.native.heightMm - 120) / 2
  assert.deepEqual(plate.scene.primitives.slice(0, plate.native.primitives.length),
    plate.native.primitives.map(p => translateDrawingPrimitive(p, dx, dy)))
  assert.match(plate.svg, /Garden-side corridor/)
  assert.match(plate.svg, /Stair opening<\/text>/)
  assert.match(plate.svg, /Entrance void<\/text>/)
  assert.doesNotMatch(plate.svg, /Walk-in|N ↑|data-entity="north"/)
  const badDoor = { ...candidate, storeys: { ...candidate.storeys, FIRST: {
    ...candidate.storeys.FIRST,
    openings: candidate.storeys.FIRST.openings.filter(o => o.id !== northCorridorIds.principalDoor),
  } } }
  const badReturn = { ...candidate, storeys: { ...candidate.storeys, FIRST: {
    ...candidate.storeys.FIRST,
    partitions: candidate.storeys.FIRST.partitions.filter(o => o.id !== northCorridorIds.westReturn),
  } } }
  assert.throws(() => compileFirstFloorDevelopmentPlate(badDoor), /Review changed owner-selected corridor geometry/)
  assert.throws(() => compileFirstFloorDevelopmentPlate(badReturn), /Review changed owner-selected corridor geometry/)
  assert.throws(() => compileFirstFloorDevelopmentPlate(readGeorgianDesignSnapshot()), /requires the north-corridor/)
  assert.throws(() => compilePublicationArchitectureAssets(candidate), /candidate snapshots/)
  const canonical = compilePublicationPlanAssets(readGeorgianDesignSnapshot())
  assert.match(canonical.assets[0].svg, /N ↑/)
  assert.match(canonical.assets[1].svg, /Walk-in/)
  const { pages } = composeBook()
  assert.equal(pages.find(p => p.id === 'first')?.plate, 'first-floor-development')
  assert.match(pages.find(p => p.id === 'practice')?.text ?? '', /earlier architectural study.*later corridor decision/)
  const manifest = JSON.parse(read('print-edition/plates.json'))
  const locked = manifest.find((p: {name: string}) => p.name === 'first-floor-development')
  assert.equal(locked.sha256, plate.parentSha256)
  assert.equal(locked.printSha256, plate.printSha256)
  assert.ok(locked.composition.includes(plate.source.planDigest))
})

test('Print refuses drift, ambiguous extracts, reordered plates, broken spreads and lost notes', () => {
  assert.throws(() => select('abc\nabc', 'ab'), /Ambiguous/)
  assert.throws(() => select('abc', 'bc'), /missing/)
  function alter(file: string, from: string, to: string) {
    return () => composeBook(path => path.endsWith('/' + file)
      ? Buffer.from(readSource(path).toString().replace(from, to)) : readSource(path))
  }
  assert.throws(alter('preface.md', 'John Thorpe drew', 'Thorpe drew'), /anchor/)
  assert.throws(alter('part-i.md', ' ', '  '), /Print source|anchor/)
  assert.throws(alter('argument.md', '@study-bay-context', '@study-bay-renewal'), /plate order/)
  assert.throws(alter('argument.md', '## installed', '## insert\n\nExtra text\n\n## installed'), /must face/)
  assert.throws(alter('closing.md', '## section', '## insert\n\nExtra text\n\n## section'), /must face/)
  assert.throws(alter('argument.md', '[5]', ''), /notes/)
  assert.throws(() => composeBook(path => {
    if (!path.endsWith('/sources.json')) return readSource(path)
    const sources = JSON.parse(readSource(path).toString())
    delete sources['docs/manuscript/principle-08-repose.md'].anchors['9']
    return Buffer.from(JSON.stringify(sources))
  }), /Missing chapter authority: 9/)
})

test('Pages admits only the verified rendered Print draft; failure artifacts remain Technical and Primer only', () => {
  const full = 'publication/dist/ovids-house.pdf'
  const primer = 'publication/dist/ovids-house-primer.pdf'
  const validate = read('../.github/workflows/validate-pr.yml')
  const artifacts = validate.split('- name: Retain candidate publication PDFs for visual review')[1].split('- name:')[0]
  assert.ok(artifacts.includes("hashFiles('" + full + "', '" + primer + "')"))
  assert.deepEqual(artifacts.split(/\n/).map(line => line.trim()).filter(line => line.startsWith('publication/')), [full, primer])
  assert.doesNotMatch(artifacts, /\*|print-edition/)
  assert.match(validate, /test ! -e publication\/dist\/ovids-house-print-edition\.pdf/)
  const pages = read('../.github/workflows/docs-pages.yml')
  assert.doesNotMatch(pages, /publication\/dist\/[^\s]*\*|cp\s+[^\n]*\.proof\//)
  const build = pages.split('- name: Build and verify isolated public Print Edition draft')[1].split('- name:')[0]
  assert.ok(build.indexOf('rm -rf -- publication/.proof/print-edition') < build.indexOf('npm run publication:build:print-edition'))
  assert.ok(build.indexOf('npm run publication:build:print-edition') < build.indexOf('python3 publication/print-edition/verify.py'))
  assert.ok(build.indexOf('normalize-pdf-destinations.ts') < build.indexOf('python3 publication/print-edition/verify.py'))
  assert.match(build, /test ! -e publication\/dist\/ovids-house-print-edition\.pdf/)
  const ordinary = pages.split('- name: Assemble Pages artifact')[1].split('- name:')[0]
  assert.deepEqual(ordinary.split(/\n/).map(line => line.trim()).filter(line => line.startsWith('cp ')), [
    'cp ' + full + ' .vitepress/dist/ovids-house.pdf',
    'cp ' + primer + ' .vitepress/dist/ovids-house-primer.pdf'
  ])
  const assemble = pages.split('- name: Assemble verified public Print Edition draft')[1].split('- name:')[0]
  assert.match(assemble, /node --import tsx publication\/print-edition\/release\.ts/)
  assert.match(assemble, /check_public_pdf \.vitepress\/dist\/ovids-house-print-edition\.pdf/)
  assert.ok(pages.indexOf('- name: Assemble admitted Family Bath preview') < pages.indexOf('- name: Assemble verified public Print Edition draft'))
  assert.ok(pages.indexOf('- name: Assemble verified public Print Edition draft') < pages.indexOf('- name: Upload Pages artifact'))
  const nav = read('../.vitepress/config.ts').split("text: 'PDF'")[1]
  assert.ok(nav.indexOf("text: 'Print Edition · draft'") < nav.indexOf("text: 'Technical Edition'"))
  assert.ok(nav.indexOf("text: 'Technical Edition'") < nav.indexOf("text: 'Primer · short introduction'"))
  assert.match(nav, /\$\{projectIdentity.slug\}-print-edition\.pdf/)
})

test('Print draft release binds exact verified PDF, current dynamic leaves and artwork', () => {
  const expected = composeBook()
  assert.match(expected.pages[0].text, /Draft reading proof/)
  assert.doesNotMatch(expected.pages[0].text, /Private reading proof/)
  const plates = JSON.parse(read('print-edition/plates.json'))
  const hash = (value: Buffer | string) => createHash('sha256').update(value).digest('hex')
  const bytes = (value: unknown) => Buffer.from(JSON.stringify(value))
  // Only a synthetic prefix here; actual rendered-page verification is unchanged.
  const pdf = Buffer.from('%PDF-1.7\nsynthetic test')
  const receipt = {
    edition: 'Print Edition', maturity: 'private reading proof', trim: { widthMm: 176, heightMm: 250 },
    pages: expected.pages, manuscriptSha256: hash(expected.html), inputs: Object.fromEntries(expected.snapshot), assets: plates
  }
  const proof = (value: typeof receipt, rendered = pdf) => {
    const receiptBytes = bytes(value)
    return { receiptBytes, verified: bytes({ pages: expected.pages.length, pdfSha256: hash(rendered), receiptSha256: hash(receiptBytes) }) }
  }
  const good = proof(receipt)
  assert.equal(validateVerifiedPrint(pdf, good.receiptBytes, good.verified, expected, plates), hash(pdf))
  const continuation = receipt.pages.find(page => page.chapter && 'title' in page && page.title === undefined)
  assert.ok(continuation, 'Expected an authored continuation without a title')
  assert.ok(Object.hasOwn(continuation, 'title'), 'In-memory authored continuation has an optional undefined title')
  const wireContinuation = JSON.parse(good.receiptBytes.toString()).pages.find((page: {id: string}) => page.id === continuation.id)
  assert.ok(wireContinuation && !Object.hasOwn(wireContinuation, 'title'), 'JSON receipt omits the undefined title')
  assert.throws(() => validateVerifiedPrint(Buffer.concat([pdf, Buffer.from('drift')]), good.receiptBytes, good.verified, expected, plates), /stale/)
  assert.throws(() => validateVerifiedPrint(pdf, Buffer.concat([good.receiptBytes, Buffer.from(' ')]), good.verified, expected, plates), /stale/)
  for (const changed of [
    { ...receipt, pages: receipt.pages.slice(1) },
    { ...receipt, pages: receipt.pages.map(page => page.id === continuation.id ? { ...page, title: null } : page) },
    { ...receipt, pages: receipt.pages.map(page => page.id === continuation.id ? { ...page, title: 'Invented title' } : page) },
    { ...receipt, manuscriptSha256: 'wrong' },
    { ...receipt, inputs: {} },
    { ...receipt, assets: plates.slice(1) },
    { ...receipt, trim: { widthMm: 210, heightMm: 297 } }
  ]) {
    const correlated = proof(changed)
    assert.throws(() => validateVerifiedPrint(pdf, correlated.receiptBytes, correlated.verified, expected, plates))
  }
})

test('Print PDF inspection and Pages surface refuse private proof and action leakage', () => {
  const normal = { qpdf: [{ jsonversion: 2 }, { 'obj:1 0 R': { value: { '/Type': '/Catalog', '/OpenAction': ['1 0 R', '/Fit'] } } }], attachments: {} }
  validatePrintPdfObjects(normal, 'Title: Ovid’s House')
  for (const injected of [
    { '/EmbeddedFiles': {} }, { '/Type': '/Filespec' }, { '/S': '/Launch' },
    { '/S': '/JavaScript' }, { '/URI': 'u:file:///home/runner/work/book.html' },
    { '/Title': 'u:publication/.proof/print-edition/work/receipt.json' }
  ]) assert.throws(() => validatePrintPdfObjects({ ...normal, qpdf: [...normal.qpdf, injected] }, 'Title: draft'))
  assert.throws(() => validatePrintPdfObjects(normal, 'XMP: file:///workspace/private'), /metadata/)
  assert.throws(() => validatePrintPdfObjects({ ...normal, attachments: { proof: {} } }, ''), /attachment/)
  const existing = ['index.html', 'ovids-house.pdf', 'ovids-house-primer.pdf', 'dataplate.json', 'door.html', 'assets', 'assets/ade-door', 'assets/ade-door/plan.js']
  validatePrintSurface(existing, false)
  validatePrintSurface([...existing, publicPrintFilename], true)
  for (const leaked of ['publication/.proof', 'publication/.proof/print-edition/work/receipt.json',
    'print-edition/verified.json', 'print-edition/book.html', 'assets/' + publicPrintFilename,
    'receipt.json', 'verified.json', 'work/book.html', 'book.html', 'fonts.css', 'images', 'fonts', 'vivliostyle']) {
    assert.throws(() => validatePrintSurface([...existing, publicPrintFilename, leaked], true), /Unexpected Print/)
    assert.throws(() => validatePrintSurface([...existing, leaked], false), /Unexpected Print/)
  }
  assert.throws(() => validatePrintSurface([...existing, publicPrintFilename], false))
  assert.throws(() => validatePrintSurface(existing, true))
  for (const path of ['/absolute', '../private', 'assets/../private', 'assets\\\\private', 'assets//private']) {
    assert.throws(() => validatePrintSurface([...existing, path], false), /Unsafe Pages path/)
  }
  assert.throws(() => validatePrintSurface([...existing, 'index.html'], false), /Duplicate Pages path/)
})

test('Print Pages filesystem walk rejects external symlinks and aliased files', () => {
  const temporary = mkdtempSync(join(realpathSync(tmpdir()), 'print-pages-surface-'))
  try {
    const site = join(temporary, 'site'), privateDir = join(temporary, 'private')
    mkdirSync(site); mkdirSync(privateDir)
    writeFileSync(join(site, 'index.html'), '<html>public</html>')
    writeFileSync(join(privateDir, 'receipt.json'), 'private')
    assert.deepEqual(listPrintSurface(site), ['index.html'])
    const alias = join(site, 'alias')
    symlinkSync(privateDir, alias, 'dir')
    assert.throws(() => listPrintSurface(site), /Noncanonical Pages entry/)
    rmSync(alias)
    symlinkSync(join(privateDir, 'receipt.json'), alias, 'file')
    assert.throws(() => listPrintSurface(site), /Noncanonical Pages entry/)
    rmSync(alias)
    linkSync(join(privateDir, 'receipt.json'), alias)
    assert.throws(() => listPrintSurface(site), /Noncanonical Pages entry/)
    rmSync(alias)
    mkdirSync(join(site, 'assets'))
    writeFileSync(join(site, 'assets/receipt.json'), 'private')
    assert.throws(() => validatePrintSurface(listPrintSurface(site), false), /Unexpected Print/)
  } finally { rmSync(temporary, { recursive: true, force: true }) }
})

test('print label omission preserves all other bytes and fails closed on ambiguous selection', () => {
  const target = '<text data-entity="scale-label"><tspan>1:100</tspan></text>'
  const other = [
    '<path data-entity="scale-label" d="M0 0h30"/>',
    '<text data-entity="scale-distance">3 m</text>',
    '<text metadata-data-entity="scale-label">Other</text>',
    '<text data-note=\' data-entity="scale-label" \'>Quoted</text>',
    '<text-extra data-entity="scale-label">Wrong tag</text-extra>',
    '<!-- ' + target + ' -->'
  ].join('')
  const omit = (svg: string) => omitPlateLabel(svg, 'scale-label', 'plate.svg')
  assert.equal(omit('<svg>' + target + other + '</svg>'), '<svg>' + other + '</svg>')
  for (const wrong of [other, target + target, '<text data-entity="scale-label"/>',
    '<text data-entity="scale-label" data-entity="unrelated">Label</text>']) {
    assert.throws(() => omit('<svg>' + wrong + '</svg>'), /requires inspection/)
  }
})
