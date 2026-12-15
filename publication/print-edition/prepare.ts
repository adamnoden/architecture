import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildCurrentPublicationAssets } from '../current-assets.js'
import { fetchPublicationFonts } from '../fonts.js'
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
  return `<svg xmlns="http://www.w3.org/2000/svg" width="138mm" height="124.2mm" viewBox="0 0 400 360" data-scale="NTS"><title>Window renewal: ${removed ? 'parts shown separately' : 'in place'}</title><desc>Selected architectural family. Source rectangles unchanged; page translations are diagrammatic, not a handling route.</desc><style>rect,line{stroke:#444;stroke-width:1}text{font:9px Arial,sans-serif;fill:#222}</style>${geometry}${labels}</svg>\n`
}

const { assets, source } = buildCurrentPublicationAssets(repo)
const artwork = [
  ['first-plan', 'The upper floor around the same open courtyard'],
  ['ground-plan', 'A plan of the square house with a courtyard at its centre'],
  ['front-elevation', 'A five-bay front elevation with a central entrance'],
  ['principal-section', 'A section through the entrance and open courtyard']
] as const
mkdirSync(resolve(output, 'images'), { recursive: true })
const printOmissions: Partial<Record<(typeof artwork)[number][0], readonly string[]>> = {
  'first-plan': ['scale-label'],
  'ground-plan': ['scale-label'],
  'front-elevation': ['scale-label', 'scope'],
  'principal-section': ['ridge-key', 'framing-key', 'riser-key', 'foundation-key', 'scale-label']
}
const assetReceipts: {path: string; sha256: string; view?: string; sourceSha256?: string; crop?: string; composition?: string; omittedLabels?: readonly string[]; printSha256?: string}[] = artwork.map(([name]) => {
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
  if (name === 'first-plan') {
    // Publication label placement only: keep the enlarged room labels off walls
    // and their original leader. No room, opening or dimension moves.
    composed = replaceOne(composed, /<text x="136" y="88"[^>]*data-entity="U-BATH-label"[^>]*>/,
      tag => tag.replace('x="136" y="88"', 'x="134" y="99"'))
    composed = replaceOne(composed, /<text x="114\.5"[^>]*data-entity="U-ENS3-label"[^>]*>/,
      tag => tag.replace('x="114.5"', 'x="111.5"'))
  }
  writeFileSync(resolve(output, 'images', `${name}.svg`), composed)
  return { path, sha256: asset.sha256, ...(omittedLabels ? { omittedLabels, printSha256: sha256(composed) } : {}) }
})

// Render the accepted layout views locally for Print only; do not change shared assets.
const serviceArtwork = [
  { name: 'court-elevation', view: 'COURT-ENTRY', alt: 'Elevation of the inner face of the open courtyard',
    omittedLabels: ['scale-label', 'scope', 'height'] },
  { name: 'service-elevation', view: 'SERVICE', alt: 'East elevation of the courtyard house',
    omittedLabels: ['scale-label', 'scope'] },
  { name: 'service-section', view: 'SERVICE-SECTION', alt: 'Section through the wet rooms and the vertical space reserved for services',
    omittedLabels: ['scale-label', 'ridge-key', 'framing-key', 'riser-key', 'foundation-key'] },
] as const
const serviceSource = 'compiler/reference-house/georgian/layout-family.ts'
const serviceSourceSha256 = sha256(readFileSync(resolve(repo, serviceSource), 'utf8'))
const serviceTokens = { ...PLT_CANDIDATE_TOKENS, fontFamily: 'Arial, Helvetica, sans-serif' }
for (const { name, view, omittedLabels } of serviceArtwork) {
  const parent = renderDrawingSceneV2SvgWithTokens(createLayoutFamilyScene(view, 100), serviceTokens) + '\n'
  let composed = name === 'court-elevation' ? parent : printTypography(parent)
  for (const key of omittedLabels) composed = omitPlateLabel(composed, key, name)
  if (name === 'court-elevation') {
    // Bring the scale below the narrow facade before cropping empty sheet space.
    for (const key of ['scale', 'tick-0', 'tick-1', 'tick-2', 'tick-3', 'bar']) {
      const pattern = key === 'bar'
        ? /<text\b[^>]*\bdata-entity="bar"[^>]*>[\s\S]*?<\/text>/
        : new RegExp(`<line\\b[^>]*\\bdata-entity="${key}"[^>]*/>`)
      composed = replaceOne(composed, pattern, element => `<g transform="translate(-42.5,0)">${element}</g>`)
    }
    composed = replaceOne(composed, /viewBox="0 0 145 190"/, () => 'viewBox="42 64 53 101"')
    composed = replaceOne(composed, /width="145mm" height="190mm"/, () => 'width="79.762mm" height="152mm"')
  }
  writeFileSync(resolve(output, 'images', `${name}.svg`), composed)
  assetReceipts.push({ path: serviceSource, view, sourceSha256: serviceSourceSha256,
    sha256: sha256(parent), printSha256: sha256(composed), omittedLabels,
    ...(name === 'court-elevation' ? { crop: '42 64 53 101', composition: 'Scale furniture translated -42.5 source units in x; architecture unchanged' } : {}) })
}

// Compose Print-only copies; retain parent artwork and source digests.
const external = [
  { name: 'south-east', path: 'public/drawings/exterior-isometrics/south-east.svg' },
  { name: 'north-west', path: 'public/drawings/exterior-isometrics/north-west.svg' },
  { name: 'window-in-place', path: 'project/oas/studies/selected-opening-renewal.svg', composition: 'Selected source rectangles; diagrammatic page translation, callout labels; no carrying route' },
  { name: 'window-removed', path: 'project/oas/studies/selected-opening-renewal.svg', composition: 'Selected source rectangles; masonry and frame shown separately at matched scale; no carrying route' }
] as const

for (const plate of external) {
  const sourceSvg = readFileSync(resolve(repo, plate.path), 'utf8')
  let composed = sourceSvg
  if (!('composition' in plate)) {
    // Exterior sheets are reduced from 420 mm to 138 mm. Retain their geometry
    // and hierarchy, but give the Print copy a minimum 0.10 mm secondary line.
    composed = composed.replace(/stroke-width:(0\.42|0\.28|0\.2|0\.14)(?=;)/g,
      (_, value: string) => `stroke-width:${Number(value) * 2.2}`)
  }
  if ('composition' in plate) {
    composed = composeRenewal(sourceSvg, plate.name === 'window-removed')
  }
  writeFileSync(resolve(output, 'images', `${plate.name}.svg`), composed)
  assetReceipts.push({ path: plate.path, sha256: sha256(sourceSvg), printSha256: sha256(composed), ...('composition' in plate ? { composition: plate.composition } : {}) })
}

const html = readFileSync(resolve(repo, 'publication/print-edition/book.html'), 'utf8')
for (const [name, alt] of [...artwork, ...serviceArtwork.map(({ name, alt }) => [name, alt] as const)]) {
  if (!html.includes(`src="images/${name}.svg" alt="${alt}"`)) {
    throw new Error(`Print Edition artwork is missing its source or caption: ${name}`)
  }
}
if ([...html.matchAll(/class="leaf\b/g)].length !== 16 ||
    external.some(plate => !html.includes(`src="images/${plate.name}.svg"`))) {
  throw new Error('Print Edition requires sixteen leaves and all selected exterior/assembly views.')
}
if (html.includes('github.com') || html.includes('appendix')) {
  throw new Error('Print Edition dummy must not include repository or appendix navigation.')
}
const fonts = await fetchPublicationFonts(resolve(output, 'fonts'))
const embedded = (path: string) => readFileSync(path).toString('base64')
writeFileSync(resolve(output, 'fonts.css'), [
  `@font-face { font-family: House Serif; src: url(data:font/ttf;base64,${embedded(fonts.PUBLICATION_SERIF_REGULAR)}) format('truetype'); font-display: block; }`,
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
  assets: assetReceipts
}, null, 2) + '\n')
