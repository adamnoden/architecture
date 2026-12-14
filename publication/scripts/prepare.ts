import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { dirname, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectIdentity } from '../../project/identity.js'
import { applyAdapter, createAdapterContext, dependenciesForAdapter } from '../adapters.js'
import { applyPublicationFigures } from '../figures.js'
import { linkWorkingEditionPlates } from '../reader-plate-links.js'
import { insertStudyBayGripInset, studyBayGripInsetSource } from '../study-bay-grip-inset.js'
import {
  primerPublicationEntries,
  publicationEntries,
  smokePublicationEntries,
  type PublicationEntry
} from '../publication.js'
import { applyProductionTypography } from './typography.js'
import { buildCurrentPublicationAssets } from '../current-assets.js'
import { freshPreSiteIdentity } from '../pre-site/proof-identity.js'
import { preSiteLabel, preSiteProofDir, preSiteProofEntries, preSiteProse, preSiteProseInputs } from '../pre-site/profile.js'
import { fetchPublicationFonts, type PublicationFontSlot } from '../fonts.js'
import { assertPublicationSourceSnapshot, capturePublicationSourceSnapshot, publicationSourceUrl, renderPublicationMermaid } from '../preparation.js'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(scriptDirectory, '../..')
const publicationRoot = resolve(repoRoot, 'publication')
const preSiteMode = process.argv.includes('--pre-site')
const workRoot = resolve(repoRoot, preSiteMode ? `${preSiteProofDir}/work` : 'publication/.work')
const workSourceRoot = resolve(workRoot, 'source')
const liveBaseUrl = 'https://adamnoden.github.io/architecture/'
const markdownLinkPattern = /(?<!!)\[[^\]]+\]\(([^\s)]+)([^)]*)\)/g

const smokeMode = process.argv.includes('--smoke')
const workingMode = process.argv.includes('--full')
const fullMode = workingMode || preSiteMode
const primerMode = process.argv.includes('--primer')
if (preSiteMode && process.env.PUBLICATION_RAW_PREPARE === '1') throw new Error('Pre-site proof requires production typography.')
const selectedModes = [smokeMode, workingMode, primerMode, preSiteMode].filter(Boolean).length
if (selectedModes !== 1) throw new Error('Choose exactly one publication mode: --smoke, --full, --primer or --pre-site.')

const freshIdentity = preSiteMode ? freshPreSiteIdentity(repoRoot) : undefined
const entries: readonly PublicationEntry[] = smokeMode
  ? smokePublicationEntries
  : primerMode
    ? primerPublicationEntries
    : preSiteMode ? preSiteProofEntries : publicationEntries
const mode = smokeMode ? 'smoke' : primerMode ? 'primer' : 'full'

function repoPath(path: string): string { return resolve(repoRoot, path) }
function workPath(path: string): string { return resolve(workSourceRoot, path) }
function gitOutput(args: string[]): string { return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim() }

function editionMetadata(): { revision: string; dateIso: string; dateDisplay: string } {
  const revision = (process.env.GITHUB_SHA ?? gitOutput(['rev-parse', 'HEAD'])).slice(0, 7)
  const dateIso = gitOutput(['show', '-s', '--format=%cs', 'HEAD'])
  const dateDisplay = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(`${dateIso}T00:00:00Z`))
  return { revision, dateIso, dateDisplay }
}

function resolveCanonicalTarget(source: string, hrefPath: string): string | null {
  const sourceDirectory = posix.dirname(source)
  let target = posix.normalize(posix.join(sourceDirectory, hrefPath))
  if (target.startsWith('../') || target === '..') return null
  const absolute = repoPath(target)
  if (existsSync(absolute) && lstatSync(absolute).isDirectory()) target = posix.join(target, 'README.md')
  return target
}
function liveUrlFor(target: string, suffix: string): string {
  if (target.endsWith('.md')) return publicationSourceUrl(target, suffix, repoRoot, liveBaseUrl)
  return `${liveBaseUrl}${target}${suffix}`
}
function internalHtmlHref(source: string, target: string, suffix: string): string {
  const sourceDirectory = posix.dirname(source)
  const targetHtml = target.replace(/\.md$/, '.html')
  const relative = posix.relative(sourceDirectory, targetHtml)
  // VitePress prefixes numeric heading IDs with an underscore. Vivliostyle uses the numeric slug.
  return `${relative || posix.basename(targetHtml)}${suffix.replace(/^#_(?=\d+-)/, '#')}`
}
function rewritePublicationLinks(source: string, markdown: string, included: Set<string>): string {
  return markdown.replace(markdownLinkPattern, (whole, rawHref: string, tail: string) => {
    if (/^(?:[a-z]+:|#|\/)/i.test(rawHref)) return whole
    const suffixIndex = rawHref.search(/[?#]/)
    const hrefPath = suffixIndex >= 0 ? rawHref.slice(0, suffixIndex) : rawHref
    const suffix = suffixIndex >= 0 ? rawHref.slice(suffixIndex) : ''
    const target = resolveCanonicalTarget(source, hrefPath)
    if (!target) return whole
    const targetAbsolute = repoPath(target)
    if (!existsSync(targetAbsolute)) return whole
    const isMarkdownTarget = target.endsWith('.md') && lstatSync(targetAbsolute).isFile()
    const rewrittenHref = isMarkdownTarget
      ? included.has(target) ? internalHtmlHref(source, target, suffix) : liveUrlFor(target, suffix)
      : liveUrlFor(target, suffix)
    return whole.replace(`${rawHref}${tail})`, `${rewrittenHref}${tail})`)
  })
}
function assertNoLocalRepositoryLinks(source: string, markdown: string): void {
  for (const match of markdown.matchAll(markdownLinkPattern)) {
    const href = match[1]
    if (/^(?:[a-z]+:|#|\/)/i.test(href)) continue
    const hrefPath = href.split(/[?#]/, 1)[0]
    if (hrefPath.endsWith('.html')) continue
    const target = resolveCanonicalTarget(source, hrefPath)
    if (target && existsSync(repoPath(target))) throw new Error(`Prepared publication still contains a local repository link in ${source}: ${href}`)
    if (hrefPath.endsWith('.md')) throw new Error(`Prepared publication still contains a local Markdown link in ${source}: ${href}`)
  }
}
function stripPreparedFrontmatter(source: string, markdown: string): string {
  if (!markdown.startsWith('---\n')) return markdown
  const end = markdown.indexOf('\n---\n', 4)
  if (end < 0) throw new Error(`Unclosed frontmatter in publication source: ${source}`)
  return markdown.slice(end + 5).trimStart()
}
function normalizePreparedHeading(entry: PublicationEntry, markdown: string): string {
  if (entry.kind !== 'back-matter') return markdown
  return markdown.replace(/^# .+$/m, `# ${entry.title}`)
}

function writeTitlePage(metadata: ReturnType<typeof editionMetadata>, editionLabel: 'Technical Edition' | 'Primer' | typeof preSiteLabel): string {
  const path = 'publication-title.html'
  const compactContents = editionLabel === 'Primer'
    ? `<nav class="primer-contents" aria-label="Contents"><h2>Contents</h2><ol>${entries.map((entry) =>
      `<li><a href="${entry.source.replace(/\.md$/, '.html')}">${entry.title}</a></li>`).join('')}</ol></nav>`
    : ''
  writeFileSync(workPath(path), `<!doctype html>\n<html lang="en-GB">\n<head>\n  <meta charset="utf-8">\n  <title>${projectIdentity.name} — ${editionLabel}</title>\n</head>\n<body class="publication-title-page">\n  <main class="publication-title">\n    <div class="publication-title__primary">\n      <p class="publication-title__edition">${editionLabel}</p>\n      <h1>${projectIdentity.name}</h1>\n      ${compactContents}\n    </div>\n    <div class="publication-title__meta">\n      <p>${metadata.dateDisplay}</p>\n      <p>Revision <code>${metadata.revision}</code></p>\n      <p><a href="${liveBaseUrl}">adamnoden.github.io/architecture/</a></p>\n    </div>\n  </main>\n</body>\n</html>\n`)
  return path
}
function writeContentsTemplate(): string {
  const path = 'publication-contents.html'
  writeFileSync(workPath(path), '<!doctype html>\n<html lang="en-GB">\n<head>\n  <meta charset="utf-8">\n  <title>Contents</title>\n</head>\n<body class="publication-contents-page">\n  <nav id="toc" role="doc-toc"></nav>\n</body>\n</html>\n')
  return path
}

// Pin the source before the first copy and before slow current-asset work.
// Capturing afterwards could authenticate newer source against older copies.
const canonicalSources = new Set(entries.flatMap((entry) => [entry.source, ...dependenciesForAdapter(entry.adapter)]))
if (preSiteMode) for (const input of preSiteProseInputs) canonicalSources.add(input)
if (workingMode) canonicalSources.add(studyBayGripInsetSource)
const canonicalHashes = capturePublicationSourceSnapshot(canonicalSources, source => readFileSync(repoPath(source)))
rmSync(workRoot, { recursive: true, force: true })
mkdirSync(workSourceRoot, { recursive: true })
cpSync(repoPath('docs'), workPath('docs'), { recursive: true })
copyFileSync(repoPath('README.md'), workPath('README.md'))
mkdirSync(workPath('publication'), { recursive: true })
cpSync(repoPath('publication/primer'), workPath('publication/primer'), { recursive: true })
copyFileSync(repoPath('publication/part-iii.md'), workPath('publication/part-iii.md'))
copyFileSync(repoPath('publication/pattern-reference.md'), workPath('publication/pattern-reference.md'))
const currentAssets = fullMode ? buildCurrentPublicationAssets(repoRoot) : undefined
if (currentAssets) {
  for (const asset of currentAssets.assets) {
    mkdirSync(dirname(workPath(asset.path)), { recursive: true })
    writeFileSync(workPath(asset.path), asset.svg)
  }
  writeFileSync(resolve(workRoot, 'current-publication-assets.json'), JSON.stringify({ ...currentAssets,
    assets: currentAssets.assets.map(({ path, sha256 }) => ({ path, sha256 })) }, null, 2) + '\n')
}

const metadata = editionMetadata()
if (freshIdentity) metadata.revision = freshIdentity.sourceCommit
const editionLabel = preSiteMode ? preSiteLabel : primerMode ? 'Primer' : 'Technical Edition'
const titlePage = smokeMode ? null : writeTitlePage(metadata, editionLabel)
const contentsPage = fullMode ? writeContentsTemplate() : null
// Explicit source dependencies may live outside docs/ (for example the owner-house charter).
for (const source of canonicalSources) {
  if (existsSync(workPath(source))) continue
  mkdirSync(dirname(workPath(source)), { recursive: true })
  copyFileSync(repoPath(source), workPath(source))
}
// A source edit during copying or asset generation invalidates this attempt.
// Check copied bytes too, before adapters/typography intentionally change them.
assertPublicationSourceSnapshot(canonicalHashes, source => readFileSync(repoPath(source)))
assertPublicationSourceSnapshot(canonicalHashes, source => readFileSync(workPath(source)), 'copied source')
const included = new Set(entries.map((entry) => entry.source))

for (const entry of entries) {
  const preparedPath = workPath(entry.source)
  let markdown = readFileSync(preparedPath, 'utf8')
  if (preSiteMode) markdown = preSiteProse(entry.id, markdown, path => readFileSync(workPath(path), 'utf8'))
  markdown = applyAdapter(entry.adapter, markdown, createAdapterContext(entry.adapter, { repoRoot, workSourceRoot }))
  markdown = stripPreparedFrontmatter(entry.source, markdown)
  if (fullMode) markdown = applyPublicationFigures(entry.id, markdown)
  if (workingMode) markdown = linkWorkingEditionPlates(entry.id, markdown)
  if (workingMode && entry.id === 'part-iv') {
    markdown = insertStudyBayGripInset(markdown, readFileSync(workPath(studyBayGripInsetSource), 'utf8'))
  }
  markdown = normalizePreparedHeading(entry, markdown)
  markdown = renderPublicationMermaid(markdown, preparedPath, (inputPath, outputPath) => {
    const mermaidArgs = ['-i', inputPath, '-o', outputPath, '-t', 'neutral', '-b', 'transparent']
    if (process.env.CI) mermaidArgs.unshift('-p', resolve(publicationRoot, 'puppeteer.ci.json'))
    execFileSync('mmdc', mermaidArgs, { stdio: 'inherit' })
  })
  markdown = rewritePublicationLinks(entry.source, markdown, included)
  assertNoLocalRepositoryLinks(entry.source, markdown)
  writeFileSync(preparedPath, markdown)
}

assertPublicationSourceSnapshot(canonicalHashes, source => readFileSync(repoPath(source)))

const buildTitle = smokeMode ? `${projectIdentity.name} — Publication Smoke` : `${projectIdentity.name} — ${editionLabel}`
const output = smokeMode ? `${projectIdentity.slug}-smoke.pdf` : primerMode ? `${projectIdentity.slug}-primer.pdf` : preSiteMode ? `${projectIdentity.slug}-pre-site-proof.pdf` : `${projectIdentity.slug}.pdf`
const buildPath = resolve(workRoot, 'build.json')
writeFileSync(buildPath, JSON.stringify({
  mode,
  ...(preSiteMode ? { profile: 'pre-site', editorialInputs: preSiteProseInputs, sourceSha256: Object.fromEntries(canonicalHashes), freshIdentity } : {}),
  title: buildTitle,
  language: 'en-GB',
  output,
  titlePage,
  contentsPage,
  revision: metadata.revision,
  editionDate: metadata.dateIso,
  entries
}, null, 2))

if (fullMode && process.env.PUBLICATION_RAW_PREPARE !== '1') {
  await applyProductionTypography({ repoRoot, publicationRoot, workRoot, workSourceRoot, currentAssets: currentAssets! })
}
if (primerMode) {
  const fonts = await fetchPublicationFonts(resolve(workRoot, 'publication-fonts'))
  const definitions = [
    ['PUBLICATION_SERIF_REGULAR', 'Publication Serif', 'normal', 400],
    ['PUBLICATION_SERIF_ITALIC', 'Publication Serif', 'italic', 400],
    ['PUBLICATION_SERIF_SEMIBOLD', 'Publication Serif', 'normal', 600],
    ['PUBLICATION_SANS_REGULAR', 'Publication Sans', 'normal', 400],
    ['PUBLICATION_SANS_BOLD', 'Publication Sans', 'normal', 700]
  ] as const satisfies ReadonlyArray<readonly [PublicationFontSlot, string, string, number]>
  const faces = definitions.map(([slot, family, style, weight]) =>
    `@font-face { font-family:"${family}"; src:url("data:font/ttf;base64,${readFileSync(fonts[slot]).toString('base64')}") format("truetype"); font-style:${style}; font-weight:${weight}; font-display:block; }`)
  writeFileSync(resolve(workRoot, 'primer-fonts.css'), faces.join('\n'))
}

console.log(`Prepared ${entries.length} ${preSiteMode ? 'pre-site proof' : mode} publication entries in ${preSiteMode ? `${preSiteProofDir}/work` : 'publication/.work'}.`)
