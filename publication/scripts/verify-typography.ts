import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parsePdfPageSizes } from './pdf-page-geometry.js'
import { publicationFigurePlacements } from '../figures.js'
import { publicationPlatePlacements } from '../plates-current.js'
import { dependenciesForAdapter } from '../adapters.js'
import { assertFreshPreSiteIdentity, freshPreSiteIdentity, preSiteImprintMatches, preSiteReaderFiles } from '../pre-site/proof-identity.js'
import { preSiteCoda, preSiteLabel, preSiteProofDir, preSiteProofEntries, preSiteProseInputs } from '../pre-site/profile.js'
import { publicationEntries } from '../publication.js'
import { posix } from 'node:path'
import { compilePublicationPlanAssets, currentPublicationAssetPaths } from '../current-assets.js'
import { readGeorgianDesignSnapshot } from '../../compiler/reference-house/current-design/georgian-source.js'

const repoRoot = resolve(import.meta.dirname, '../..')
const preSite = process.argv.includes('--pre-site')
const proofRoot = resolve(repoRoot, preSite ? preSiteProofDir : 'publication/.proof/typ09b')
const entries = preSite ? preSiteProofEntries : publicationEntries
const diagnosticsRoot = resolve(proofRoot, 'diagnostics')
await mkdir(diagnosticsRoot, { recursive: true })

const allowedFonts = new Set([
  'SourceSerif4-Regular',
  'SourceSerif4-It',
  'SourceSerif4-Semibold',
  'SourceSans3-Regular',
  'SourceSans3-Bold'
])
const expectedGeometry = {
  a4: { widthPt: (210 * 72) / 25.4, heightPt: (297 * 72) / 25.4 },
  b5: { widthPt: (176 * 72) / 25.4, heightPt: (250 * 72) / 25.4 }
} as const
const divisions = [
  { id: 'part-i', title: 'Part I — The Proposition' },
  { id: 'part-ii', title: 'Part II — Architecture of the Platform' },
  { id: 'part-iii', title: 'Part III — Patterns and Generative Sequences' },
  { id: 'part-iv', title: 'Part IV — The Reference House: Design Proposition' },
  { id: 'part-v', title: 'Part V — Making and Proving the Platform' },
  { id: 'part-vi', title: preSite ? preSiteCoda.title : 'Part VI — The House' }
] as const

const command = (name: string, args: string[]): string => execFileSync(name, args, { cwd: repoRoot, encoding: 'utf8' })
const sha256File = async (path: string): Promise<string> => createHash('sha256').update(await readFile(path)).digest('hex')

function parsePageCount(info: string): number {
  const pages = Number(info.match(/^Pages:\s+(\d+)/m)?.[1] ?? '')
  if (!Number.isFinite(pages) || pages < 1) throw new Error('Could not parse production PDF page count.')
  return pages
}
function finishedFonts(raw: string): string[] {
  const lines = raw.split('\n').slice(2).map((line) => line.trim()).filter(Boolean)
  const names = lines.map((line) => line.split(/\s+/)[0].replace(/^[A-Z]{6}\+/, ''))
  for (const line of lines) {
    if (!/\byes\s+yes\s+yes\s+\d+\s+\d+\s*$/i.test(line)) {
      throw new Error(`Finished-PDF font is not embedded/subset/Unicode-mapped: ${line}`)
    }
  }
  return [...new Set(names)].sort()
}
function blockImplication(pages: number): Record<string, number> {
  const leaves = Math.ceil(pages / 2)
  const sixteenPageSections = Math.ceil(pages / 16)
  const pagesAtSixteenPageBoundary = sixteenPageSections * 16
  return { pages, leaves, sixteenPageSections, pagesAtSixteenPageBoundary, paddingToSixteenPageBoundary: pagesAtSixteenPageBoundary - pages }
}
function normalized(page: string): string { return page.replace(/\s+/g, ' ').trim() }
function openingIndex(pages: string[], title: string): number {
  return pages.findIndex((page, pageIndex) => pageIndex > 2 && page.startsWith(title))
}
function hasStandaloneFolio(page: string): boolean {
  return page.split('\n').some((line) => /^\d+$/.test(line.trim()))
}

const metadata = JSON.parse(await readFile(resolve(repoRoot, 'publication/metadata.json'), 'utf8')) as any
const freshIdentity = preSite ? freshPreSiteIdentity(repoRoot) : undefined
if (freshIdentity) {
  const build = JSON.parse(await readFile(resolve(proofRoot, 'build.json'), 'utf8'))
  assertFreshPreSiteIdentity(build.freshIdentity, freshIdentity)
  if (build.revision !== freshIdentity.sourceCommit || build.editionDate !== freshIdentity.editionDate) {
    throw new Error('Fresh pre-site prepared imprint does not match the current source identity.')
  }
  const inputs = new Set([...preSiteProseInputs, ...entries.flatMap(entry => [entry.source, ...dependenciesForAdapter(entry.adapter)])])
  if (build.profile !== 'pre-site' || build.mode !== 'full' || build.output !== 'ovids-house-pre-site-proof.pdf'
      || JSON.stringify(build.entries) !== JSON.stringify(entries) || build.editorialInputs?.join() !== preSiteProseInputs.join()
      || Object.keys(build.sourceSha256 ?? {}).length !== inputs.size) {
    throw new Error('Pre-site prepared manifest/inputs do not match the current proof profile.')
  }
  for (const path of inputs) {
    if (build.sourceSha256[path] !== await sha256File(resolve(repoRoot, path))) {
      throw new Error(`Pre-site proof input changed after composition: ${path}.`)
    }
  }
}
const integration = JSON.parse(await readFile(resolve(proofRoot, 'typography-integration.json'), 'utf8')) as any
if (integration.canonicalMutation !== false || integration.productionThemeMigrated !== true) {
  throw new Error('Production typography integration evidence lost its no-canonical-mutation / production-migration boundary.')
}
const transforms = integration.transforms ?? {}
if (transforms.semanticDivisionOpenings !== 6) throw new Error(`Expected six semantic division openings; found ${transforms.semanticDivisionOpenings}.`)
if ((transforms.semanticEntryOpenings ?? 0) < 50) throw new Error(`Suspicious production entry-opening count: ${transforms.semanticEntryOpenings}.`)
if (transforms.partINoteCitationRows !== 31 || (transforms.partINoteUrlRows ?? 0) < 20) throw new Error('Part I Notes production role mapping drifted.')
if ((transforms.scheduleRecords ?? 0) < 20 || transforms.arrowSequences !== 2 || (transforms.referenceUrlRows ?? 0) < 5) throw new Error('TYP-05 production mixed-content transforms are incomplete.')
const sourceByEntry = new Map(entries.map(entry => [entry.id, entry.source]))
const expectedSvgPaths = new Set([
  ...publicationFigurePlacements().map(placement => ({ entryId: placement.entryId, image: placement.image })),
  ...publicationPlatePlacements().flatMap(placement => placement.views.map(view => ({ entryId: placement.entryId, image: view.image }))),
].map(({ entryId, image }) => posix.normalize(posix.join(posix.dirname(sourceByEntry.get(entryId)!), image))))
if (transforms.strippedWorkingPlateStyles !== 1 || transforms.controlledSvgCount !== expectedSvgPaths.size
    || Object.keys(integration.svgEvidence ?? {}).length !== expectedSvgPaths.size
    || [...expectedSvgPaths].some(path => !Object.hasOwn(integration.svgEvidence ?? {}, path))) {
  throw new Error('Production plate / controlled-SVG integration boundary drifted.')
}
const currentAssetEvidence = JSON.parse(await readFile(resolve(proofRoot, 'current-publication-assets.json'), 'utf8'))
const currentPlans = compilePublicationPlanAssets(readGeorgianDesignSnapshot())
if (currentAssetEvidence.schema !== 'current-publication-assets/1'
    || currentAssetEvidence.source?.planDigest !== currentPlans.source.planDigest
    || currentAssetEvidence.assets?.length !== currentPublicationAssetPaths.length
    || new Set(currentAssetEvidence.assets.map((asset: { path: string }) => asset.path)).size !== currentPublicationAssetPaths.length
    || currentAssetEvidence.assets.some((asset: { path: string; sha256: string }) =>
      !(currentPublicationAssetPaths as readonly string[]).includes(asset.path)
      || integration.svgEvidence[asset.path]?.canonicalSha256 !== asset.sha256)
    || currentPlans.assets.some(asset => currentAssetEvidence.assets.find((entry: { path: string }) => entry.path === asset.path)?.sha256
      !== createHash('sha256').update(asset.svg).digest('hex'))) {
  throw new Error('Current publication asset evidence differs from its admitted source or typography input')
}

const results: Record<string, unknown> = {}
const pageCounts: Record<'a4' | 'b5', number> = { a4: 0, b5: 0 }
const failures: string[] = []

for (const format of ['a4', 'b5'] as const) {
  const readerPath = preSite ? preSiteReaderFiles[format] : `${format}/publication-typography-production-${format}.pdf`
  const pdf = resolve(proofRoot, readerPath)
  const info = command('pdfinfo', [pdf])
  if (!preSite && !/^Title:\s+Ovid’s House — Technical Edition$/m.test(info)) {
    failures.push(`${format.toUpperCase()} PDF metadata does not name the Technical Edition.`)
  }
  const pages = parsePageCount(info)
  pageCounts[format] = pages
  if (!preSite && format === 'a4' && pages !== metadata.workingEdition.pages) {
    failures.push(`A4 page ledger drift: PDF has ${pages}, publication metadata records ${metadata.workingEdition.pages}.`)
  }

  const target = expectedGeometry[format]
  const tolerancePt = 0.75
  const pageInfo = command('pdfinfo', ['-f', '1', '-l', String(pages), pdf])
  const pageSizes = parsePdfPageSizes(pageInfo, pages)
  for (const [index, size] of pageSizes.entries()) {
    const page = index + 1
    if (Math.abs(size.widthPt - target.widthPt) > tolerancePt || Math.abs(size.heightPt - target.heightPt) > tolerancePt) {
      failures.push(`${format.toUpperCase()} page ${page} geometry changed: ${size.widthPt} × ${size.heightPt} pt.`)
      break
    }
  }

  const fontsRaw = command('pdffonts', [pdf])
  await writeFile(resolve(diagnosticsRoot, `${format}-pdffonts.txt`), fontsRaw, 'utf8')
  await writeFile(resolve(diagnosticsRoot, `${format}-pdfinfo.txt`), info, 'utf8')
  const fonts = finishedFonts(fontsRaw)
  const unexpected = fonts.filter((name) => !allowedFonts.has(name))
  const missing = [...allowedFonts].filter((name) => !fonts.includes(name))
  if (unexpected.length) failures.push(`${format.toUpperCase()} contains non-frozen finished-PDF fonts: ${unexpected.join(', ')}`)
  if (missing.length) failures.push(`${format.toUpperCase()} is missing required frozen faces: ${missing.join(', ')}`)

  command('qpdf', ['--check', pdf])
  const extraction = spawnSync('pdftotext', ['-layout', pdf, '-'], { cwd: repoRoot, encoding: 'utf8' })
  await writeFile(resolve(diagnosticsRoot, `${format}-pdftotext-stderr.txt`), extraction.stderr ?? '', 'utf8')
  if (extraction.status !== 0) throw new Error(`${format.toUpperCase()} pdftotext failed: ${extraction.stderr}`)
  if ((extraction.stderr ?? '').trim()) failures.push(`${format.toUpperCase()} PDF parser emitted warnings: ${(extraction.stderr ?? '').trim()}`)

  const rawPages = extraction.stdout.split('\f').filter((page, index, all) => index < all.length - 1 || page.trim())
  const textPages = rawPages.map(normalized)
  // The visibly tracked small caps can extract with spaces between their letters.
  const titleIndex = textPages.findIndex(page => page.includes('Ovid’s House') && (preSite
    ? page.replaceAll(' ', '').includes(preSiteLabel.toUpperCase().replaceAll(' ', ''))
    : page.replaceAll(' ', '').includes('TECHNICALEDITION')))
  if (titleIndex < 0) throw new Error(`${format.toUpperCase()} title page not found.`)
  if (/Revision\b|adamnoden\.github\.io\/architecture\/|\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+20\d{2}\b/.test(textPages[titleIndex])) {
    failures.push(`${format.toUpperCase()} principal title page contains provenance metadata.`)
  }
  const imprintIndex = textPages.findIndex((page) => page.includes('Imprint / provenance'))
  if (imprintIndex < 0) throw new Error(`${format.toUpperCase()} imprint page not found.`)
  if (!textPages[imprintIndex].includes('Revision') || !textPages[imprintIndex].includes('adamnoden.github.io/architecture/')) {
    failures.push(`${format.toUpperCase()} imprint page does not carry moved provenance.`)
  }

  if (freshIdentity && (imprintIndex !== 1 || !preSiteImprintMatches(textPages[imprintIndex], freshIdentity))) {
    failures.push(`${format.toUpperCase()} printed imprint is not the full expected fresh revision ${freshIdentity.sourceCommit}.`)
  }

  const divisionPages: Record<string, number> = {}
  const blankBeforeDivision: Record<string, number> = {}
  let previousDivisionPage = 0
  for (const division of divisions) {
    const index = openingIndex(textPages, division.title)
    if (index < 0) {
      failures.push(`${format.toUpperCase()} has no semantic division opening for ${division.title}.`)
      continue
    }
    const pageNumber = index + 1
    divisionPages[division.id] = pageNumber
    if (pageNumber <= previousDivisionPage) failures.push(`${format.toUpperCase()} division order regressed at ${division.id}.`)
    previousDivisionPage = pageNumber
    if (pageNumber % 2 !== 1) failures.push(`${format.toUpperCase()} division ${division.title} begins on verso page ${pageNumber}.`)
    if (hasStandaloneFolio(rawPages[index])) failures.push(`${format.toUpperCase()} division ${division.title} carries a folio on page ${pageNumber}.`)
    if (index > 0 && textPages[index - 1] === '') {
      blankBeforeDivision[division.id] = pageNumber - 1
      if (hasStandaloneFolio(rawPages[index - 1])) failures.push(`${format.toUpperCase()} parity blank ${pageNumber - 1} carries a folio.`)
      if (index > 1 && textPages[index - 2] === '') failures.push(`${format.toUpperCase()} has more than one blank parity page before ${division.id}.`)
    }
  }

  const chapterNine = '9. Environmental resilience without dependence'
  const chapterNineIndex = openingIndex(textPages, chapterNine)
  if (chapterNineIndex < 0) failures.push(`${format.toUpperCase()} chapter 9 opening not found.`)
  else if (!hasStandaloneFolio(rawPages[chapterNineIndex])) failures.push(`${format.toUpperCase()} chapter 9 opening lost its retained folio.`)

  const normalization = JSON.parse(await readFile(pdf.replace(/\.pdf$/, '.destination-normalization.json'), 'utf8')) as any
  if (
    normalization.packet !== 'TYP-09C' ||
    normalization.schemaVersion !== 2 ||
    normalization.qpdfCheck !== 'PASS' ||
    normalization.deterministicByteIdempotence !== 'PASS' ||
    normalization.deterministicIdPasses !== 2 ||
    (normalization.volatileInfoDatesRemoved?.creationDate ?? 0) < 1 ||
    (normalization.volatileInfoDatesRemoved?.modificationDate ?? 0) < 1
  ) {
    failures.push(`${format.toUpperCase()} reproducible PDF-normalization evidence is invalid.`)
  }

  const pdfSha256 = await sha256File(pdf)
  let readerCodaPage: number | undefined
  if (preSite) {
    const context = format.toUpperCase()
    const coda = openingIndex(textPages, preSiteCoda.title)
    const guide = openingIndex(textPages, "Reader's Guide")
    const interior = openingIndex(textPages, 'The Interior Architecture System')
    const opening = openingIndex(textPages, 'Openings as Replaceable Assemblies')
    const { outlines } = JSON.parse(command('qpdf', ['--json', '--json-key=outlines', pdf]))
    const correctCodaBookmark = outlines.filter((item: { title: string; destpageposfrom1: number }) =>
      item.title === preSiteCoda.title && item.destpageposfrom1 === coda + 1).length === 1
    readerCodaPage = coda + 1
    if (titleIndex !== 0 || coda < 0 || !textPages[coda]?.includes('how much can stay?')
        || !textPages[coda]?.includes('Pre-site Design Folio')
        || !textPages[coda + 1]?.startsWith('Pattern Reference')
        || !correctCodaBookmark || !info.split('\n').some(line => line.startsWith('Title:') && line.includes(preSiteLabel))
        || normalization.outputSha256 !== pdfSha256 || normalization.deterministicOneSha256 !== pdfSha256
        || normalization.deterministicTwoSha256 !== pdfSha256) {
      failures.push(`${context} pre-site coda, bookmark, finished proof identity or transition is incorrect.`)
    }
    const guideText = textPages.slice(guide, guide + 3).join(' ')
    for (const required of ['the nominal layout', 'Pre-site Design Folio, pages 1–3', 'a low larder',
      'an eastern service passage', 'a separate Study model', 'it does not claim that the two designs have become one']) {
      if (guide < 0 || !guideText.toLowerCase().includes(required.toLowerCase())) {
        failures.push(`${context} pre-site guide lacks ${required}.`)
      }
    }
    if (interior < 0 || !textPages[interior].includes('The Crafted Room Kit')
        || opening < 0 || !textPages[opening].includes('mechanically fixed')
        || /The eventual resolved plans|This structural placeholder|This chapter interface is reserved|This part is intentionally spare/i.test(textPages.join(' '))) {
      failures.push(`${context} pre-site chapter content or edition framing is stale.`)
    }
  }

  results[format] = {
    ...blockImplication(pages),
    pageWidthPt: target.widthPt,
    pageHeightPt: target.heightPt,
    finishedFonts: fonts,
    pdfSha256,
    ...(preSite ? { readerCodaPage, readerPath } : {}),
    titlePage: titleIndex + 1,
    imprintPage: imprintIndex + 1,
    divisionPages,
    blankBeforeDivision,
    chapterNinePage: chapterNineIndex >= 0 ? chapterNineIndex + 1 : null,
    parserWarnings: 0,
    destinationNormalization: {
      needed: normalization.normalizationNeeded,
      uniqueNamesRenamed: normalization.uniqueNamesRenamed,
      occurrencesRenamed: normalization.occurrencesRenamed,
      volatileInfoDatesRemoved: normalization.volatileInfoDatesRemoved,
      deterministicByteIdempotence: normalization.deterministicByteIdempotence,
      outputSha256: normalization.outputSha256
    }
  }
}

const verification = {
  schemaVersion: 2,
  packet: preSite ? 'PUB-PRESITE-PROOF' : 'TYP-09C',
  ...(freshIdentity ? { kind: 'fresh private reader proof; not print, construction or joined-edition acceptance', freshIdentity } : {}),
  result: failures.length ? 'FAIL' : 'PASS',
  formats: results,
  comparison: {
    b5MinusA4Pages: pageCounts.b5 - pageCounts.a4,
    b5PageChangePercent: Number((((pageCounts.b5 - pageCounts.a4) / pageCounts.a4) * 100).toFixed(2)),
    b5MinusA4Leaves: Math.ceil(pageCounts.b5 / 2) - Math.ceil(pageCounts.a4 / 2),
    spineWidthClaim: 'not admissible without final paper caliper / manufacturing specification'
  },
  failures
}
await writeFile(resolve(proofRoot, 'verification.json'), `${JSON.stringify(verification, null, 2)}\n`, 'utf8')
console.log(JSON.stringify(verification, null, 2))
if (failures.length) throw new Error(`Production typography verification failed:\n- ${failures.join('\n- ')}`)
