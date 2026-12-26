import { composeBook, readSource } from './book.js'
import { assertPublicationSourceSnapshot } from '../preparation.js'
import { createHash } from 'node:crypto'
import { rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildCurrentPublicationAssets } from '../current-assets.js'
import { fetchPublicationFonts } from '../fonts.js'
import { compileFirstFloorDevelopmentPlate, developmentPlateName, developmentSourcePath } from './first-floor-development.js'
import { omitPlateLabel } from './omit-plate-label.js'
import { createLayoutFamilyScene } from '../../compiler/reference-house/georgian/layout-family.js'
import { PLT_CANDIDATE_TOKENS } from '../../compiler/publication-drawing-v2/plt-candidate-tokens.js'
import { renderDrawingSceneV2SvgWithTokens } from '../../compiler/publication-drawing-v2/svg.js'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const output = resolve(repo, 'publication/.proof/print-edition/work')
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

// Print-only ink. At the 0.8x page fit, notes remain at least 7 pt and labels
// about 7.6 pt. Geometry, dimensions and graphical scale bars are unchanged.
function printTypography(svg: string): string {
  if (!svg.includes('font-size:2.469px') || !svg.includes('font-size:2.117px')) {
    throw new Error('Print typography requires inspection of changed source styles')
  }
  return svg.replace(/font-size:2\.469px/g, 'font-size:3.35px')
    .replace(/font-size:2\.117px/g, 'font-size:3.1px')
}

function replaceOne(svg: string, pattern: RegExp, replace: (value: string) => string): string {
  if ([...svg.matchAll(new RegExp(pattern.source, 'g'))].length !== 1) {
    throw new Error('Print composition requires inspection of changed source furniture')
  }
  return svg.replace(pattern, replace)
}

// Remove only empty sheet margins, retaining the parent linework and scale bars.
const cropSection = (svg: string) => replaceOne(svg, /width="145mm" height="190mm" viewBox="0 0 145 190"/, () => 'width="145mm" height="116mm" viewBox="0 52 145 116"')

// Editorial decomposition of the selected schematic, not a new design or a
// carrying path. Every component rectangle is copied byte-for-byte; only its
// page position changes. Fail closed if the owning artwork changes shape.
function composeRenewal(source: string, removed: boolean): string {
  const take = (fragment: string) => {
    if (source.split(fragment).length !== 2) throw new Error('Selected renewal schematic requires inspection')
    return fragment
  }
  const wall = removed ? [
    '<rect x="600" y="165" width="225" height="235" fill="#ddd"/>',
    '<rect x="635" y="195" width="155" height="180" fill="white"/>'
  ] : [
    '<rect x="40" y="165" width="225" height="235" fill="#ddd"/>',
    '<rect x="75" y="195" width="155" height="180" fill="white"/>'
  ]
  const frame = [
    '<rect x="85" y="205" width="135" height="160" fill="#eee"/>',
    '<rect x="95" y="215" width="115" height="140" fill="white"/>'
  ].map(take).join('')
  const retained = wall.map(take).join('')
  const trim = take('<rect x="68" y="188" width="169" height="194" fill="none"/>')
  const geometry = removed
    ? `<g transform="translate(-595,-115)">${retained}</g><g transform="translate(175,-115)">${frame}</g>`
    : `<g transform="translate(65,-115)">${retained}${frame}${trim}</g>`
  const labels = removed
    ? '<text x="117.5" y="315" text-anchor="middle">Masonry retained</text><text x="327.5" y="282" text-anchor="middle">Frame removed</text>'
    : '<text x="5" y="151">Wall</text><line x1="38" y1="148" x2="105" y2="148"/><text x="335" y="94">Trim</text><line x1="302" y1="91" x2="330" y2="91"/><text x="335" y="169">Frame</text><line x1="285" y1="166" x2="330" y2="166"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="138mm" height="106.95mm" viewBox="0 15 400 310" data-scale="NTS"><title>Window renewal: ${removed ? 'parts shown separately' : 'in place'}</title><desc>Selected architectural family. Source rectangles unchanged; page translations are diagrammatic, not a handling route.</desc><style>rect,line{stroke:#444;stroke-width:1}text{font:9px Arial,sans-serif;fill:#222}</style>${geometry}${labels}</svg>\n`
}

rmSync(resolve(output, '../verified.json'), { force: true })
const { html, snapshot, sources, pages } = composeBook()
const { assets, source } = buildCurrentPublicationAssets(repo)
const artwork = ['ground-plan', 'principal-section'] as const
rmSync(resolve(output, 'images'), { recursive: true, force: true })
mkdirSync(resolve(output, 'images'), { recursive: true })
const printOmissions: Partial<Record<(typeof artwork)[number], readonly string[]>> = {
  'ground-plan': ['scale-label', 'north'],
  'principal-section': ['ridge-key', 'framing-key', 'riser-key', 'foundation-key', 'scale-label']
}
const assetReceipts: {name: string; path: string; sha256: string; view?: string; sourceSha256?: string; crop?: string; composition?: string; omittedLabels?: readonly string[]; printSha256?: string}[] = artwork.map(name => {
  const path = `publication/current/${name}.svg`
  const asset = assets.find(candidate => candidate.path === path)
  if (!asset || sha256(asset.svg) !== asset.sha256) throw new Error(`Missing or inconsistent print plate: ${path}`)
  const omittedLabels = printOmissions[name]
  let composed = printTypography(asset.svg)
  // Preserve the parent plates and graphical scale bars. Print layout resizes
  // the figures, so a fixed numeric scale would not describe the printed page.
  for (const key of omittedLabels ?? []) {
    composed = omitPlateLabel(composed, key, path)
  }
  if (name === 'ground-plan') {
    // The enlarged hall label must not touch the partition.
    composed = replaceOne(composed, /<text x="89" y="134"[^>]*data-entity="hall-label"[^>]*>/,
      tag => tag.replace('x="89"', 'x="86.5"'))
    composed = replaceOne(composed, /<\/svg>/, () =>
      '<text x="135" y="22" class="text-note" text-anchor="middle" data-entity="reader-garden-side">Garden</text>' +
      '<text x="87" y="155" class="text-note" text-anchor="middle" data-entity="reader-entrance-side">Entrance</text></svg>')
  }
  if (name === 'principal-section') composed = cropSection(composed)
  writeFileSync(resolve(output, 'images', `${name}.svg`), composed)
  return { name, path, sha256: asset.sha256, ...(omittedLabels ? { omittedLabels, printSha256: sha256(composed) } : {}),
    ...(name === 'ground-plan' ? { composition: 'Earlier nominal ground plan; reader-relative Entrance/Garden labels only' } : {}) }
})

// Separate later arrangement; do not admit it into the earlier family.
const development = compileFirstFloorDevelopmentPlate()
writeFileSync(resolve(output, 'images', developmentPlateName + '.svg'), development.svg)
assetReceipts.push({
  name: developmentPlateName, path: developmentSourcePath, view: 'FIRST-DEVELOPMENT',
  sourceSha256: sha256(readFileSync(resolve(repo, developmentSourcePath), 'utf8')),
  sha256: development.parentSha256, printSha256: development.printSha256,
  composition: 'Owner-selected nominal corridor candidate; plan digest ' + development.source.planDigest +
    '; stair opening withheld; reader-relative labels and inherited void reservation',
})

// Render the accepted layout views locally for Print only; do not change shared assets.
const serviceArtwork = [
  { name: 'service-section', view: 'SERVICE-SECTION',
    omittedLabels: ['scale-label', 'ridge-key', 'framing-key', 'riser-key', 'foundation-key'] },
] as const
const serviceSource = 'compiler/reference-house/georgian/layout-family.ts'
const serviceSourceSha256 = sha256(readFileSync(resolve(repo, serviceSource), 'utf8'))
const serviceTokens = { ...PLT_CANDIDATE_TOKENS, fontFamily: 'Arial, Helvetica, sans-serif' }
for (const { name, view, omittedLabels } of serviceArtwork) {
  const parent = renderDrawingSceneV2SvgWithTokens(createLayoutFamilyScene(view, 100), serviceTokens) + '\n'
  let composed = printTypography(parent)
  for (const key of omittedLabels) composed = omitPlateLabel(composed, key, name)
  composed = cropSection(composed)
  composed = replaceOne(composed, /<text x="45" y="87\.5"[^>]*data-entity="U-ENS3"[^>]*>En suite<\/text>/, t => t.replace('y="87.5"', 'y="86"').replace('>En suite</text>', '>En<tspan x="45" dy="3.5">suite</tspan></text>'))
  composed = replaceOne(composed, /<text x="71" y="86"[^>]*data-entity="U-BATH"[^>]*>/, t => t.replace('y="86"', 'y="99.5"'))
  composed = replaceOne(composed, /<text x="71" y="89"[^>]*data-entity="U-BATH-second"[^>]*>/, t => t.replace('y="89"', 'y="102.5"'))
  writeFileSync(resolve(output, 'images', `${name}.svg`), composed)
  assetReceipts.push({ name, path: serviceSource, view, sourceSha256: serviceSourceSha256,
    sha256: sha256(parent), printSha256: sha256(composed), omittedLabels })
}

for (const name of ['study-fixed', 'study-timber']) {
  const path = 'publication/current/' + name + '.svg'
  const asset = assets.find(a => a.path === path)
  const parent = 'project/ias/studies/crafted-study-eye-level-day.svg'
  const view = name === 'study-fixed' ? 'fixed' : 'removable'
  if (!asset || sha256(asset.svg) !== asset.sha256 || !asset.svg.includes('data-study-view="' + view + '"')) {
    throw new Error('Study framing changed: ' + name)
  }
  const composed = asset.svg.replace(/stroke-width="0\.(35|4|5|55|6|65)"/g, 'stroke-width="0.8"')
  writeFileSync(resolve(output, 'images', name + '.svg'), composed)
  assetReceipts.push({name, path, view, composition: parent, sourceSha256: sha256(readSource(parent).toString()),
    sha256: asset.sha256, printSha256: sha256(composed)})
}

for (const name of ['selective-permanence-platform', 'designed-interface-functions',
  'failure-architecture-sequence', 'maintenance-geography-route']) {
  const path = 'docs/manuscript/figures/' + name + '.svg'
  const svg = readSource(path).toString()
  let composed = svg
  if (name === 'selective-permanence-platform') {
    composed = replaceOne(composed, /y="46.5" class="label">unavoidable crossing/, () => 'y="50" class="label">unavoidable crossing')
    composed = replaceOne(composed, /y="50" class="note">sparse/, () => 'y="53.5" class="note">sparse')
  }
  writeFileSync(resolve(output, 'images', name + '.svg'), composed)
  assetReceipts.push({name, path, sha256: sha256(svg), printSha256: sha256(composed)})
}

// Compose Print-only copies; retain parent artwork and source digests.
const external = [
  { name: 'south-east', path: 'public/drawings/exterior-isometrics/south-east.svg' },
  { name: 'window-in-place', path: 'project/oas/studies/selected-opening-renewal.svg', composition: 'Selected source rectangles; diagrammatic page translation, callout labels; no carrying route' },
  { name: 'window-removed', path: 'project/oas/studies/selected-opening-renewal.svg', composition: 'Selected source rectangles; masonry and frame shown separately at matched scale; no carrying route' }
] as const

for (const plate of external) {
  const sourceSvg = readFileSync(resolve(repo, plate.path), 'utf8')
  let composed = sourceSvg
  if (!('composition' in plate)) {
    // Crop the exterior sheet to 360 mm, then fit it at 138 mm. Retain its geometry
    // and hierarchy, but give the Print copy a minimum 0.10 mm secondary line.
    composed = replaceOne(composed, /width="420mm" height="390mm" viewBox="0 0 420 390"/, () => 'width="360mm" height="320mm" viewBox="30 35 360 320"')
    composed = composed.replace(/stroke-width:(0\.42|0\.28|0\.2|0\.14)(?=;)/g,
      (_, value: string) => `stroke-width:${Number(value) * 2.2}`)
  }
  if ('composition' in plate) {
    composed = composeRenewal(sourceSvg, plate.name === 'window-removed')
  }
  writeFileSync(resolve(output, 'images', `${plate.name}.svg`), composed)
  assetReceipts.push({ name: plate.name, path: plate.path, sha256: sha256(sourceSvg), printSha256: sha256(composed), ...('composition' in plate ? { composition: plate.composition } : {}) })
}

const selected = pages.filter(p => p.plate).map(({plate}) => {
  const entry = assetReceipts.find(a => a.name === plate)
  const svg = readFileSync(resolve(output, 'images', plate + '.svg'), 'utf8')
  const crop = svg.match(/viewBox="([^"]+)"/)?.[1]
  if (!entry || !crop || sha256(svg) !== entry.printSha256) throw new Error('Invalid Print plate: ' + plate)
  return {...entry, crop}
})
if (JSON.stringify(selected, null, 2) !== readSource('publication/print-edition/plates.json').toString().trim()) {
  throw new Error('Inspect changed Print artwork, framing and source identities')
}
const fonts = await fetchPublicationFonts(resolve(output, 'fonts'))
const embedded = (path: string) => readFileSync(path).toString('base64')
writeFileSync(resolve(output, 'fonts.css'), [
  `@font-face { font-family: House Serif; src: url(data:font/ttf;base64,${embedded(fonts.PUBLICATION_SERIF_REGULAR)}) format('truetype'); font-display: block; }`,
  `@font-face { font-family: House Serif; font-style: italic; src: url(data:font/ttf;base64,${embedded(fonts.PUBLICATION_SERIF_ITALIC)}) format('truetype'); font-display: block; }`,
  `@font-face { font-family: House Sans; src: url(data:font/ttf;base64,${embedded(fonts.PUBLICATION_SANS_REGULAR)}) format('truetype'); font-display: block; }`
].join('\n') + '\n')
writeFileSync(resolve(output, 'book.html'), html)
writeFileSync(resolve(output, 'receipt.json'), JSON.stringify({
  edition: 'Print Edition',
  maturity: 'private reading proof',
  trim: { widthMm: 176, heightMm: 250 },
  manuscriptSha256: sha256(html),
  stylesheetSha256: sha256(readFileSync(resolve(repo, 'publication/print-edition/theme.css'), 'utf8')),
  assemblyAuthority: { path: 'docs/reference-house/opening-assembly-selection.md',
    sha256: sha256(readFileSync(resolve(repo, 'docs/reference-house/opening-assembly-selection.md'), 'utf8')),
    scope: 'Selected architectural family; schematic, unscaled, not a construction or handling detail' },
  drawingSource: source,
  developmentDrawingSource: development.source,
  sources, pages, inputs: Object.fromEntries(snapshot),
  assets: selected
}, null, 2) + '\n')
assertPublicationSourceSnapshot(snapshot, readSource)
