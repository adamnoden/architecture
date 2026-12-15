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

const { assets, source } = buildCurrentPublicationAssets(repo)
const artwork = [
  ['first-plan', 'The upper floor around the same open courtyard'],
  ['study-fixed', 'A furnished Study with fixed wainscot'],
  ['study-timber', 'The same Study with a trial timber lining'],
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
const assetReceipts: {path: string; sha256: string; view?: string; sourceSha256?: string; crop?: string; omittedLabels?: readonly string[]; printSha256?: string}[] = artwork.map(([name]) => {
  const path = `publication/current/${name}.svg`
  const asset = assets.find(candidate => candidate.path === path)
  if (!asset || sha256(asset.svg) !== asset.sha256) throw new Error(`Missing or inconsistent print plate: ${path}`)
  const omittedLabels = printOmissions[name]
  let composed = asset.svg
  // Preserve the parent plates and graphical scale bars. Print layout resizes
  // the figures, so a fixed numeric scale would not describe the printed page.
  for (const key of omittedLabels ?? []) {
    composed = omitPlateLabel(composed, key, path)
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
  let composed = parent
  for (const key of omittedLabels) composed = omitPlateLabel(composed, key, name)
  writeFileSync(resolve(output, 'images', `${name}.svg`), composed)
  assetReceipts.push({ path: serviceSource, view, sourceSha256: serviceSourceSha256,
    sha256: sha256(parent), printSha256: sha256(composed), omittedLabels })
}

// Reframe the SVG viewport only. Keep geometry unaltered and record the parent bytes.
const external = [
  { name: 'south-east', path: 'public/drawings/exterior-isometrics/south-east.svg' },
  { name: 'north-west', path: 'public/drawings/exterior-isometrics/north-west.svg' },
  { name: 'window-access', path: 'project/oas/studies/window-replacement-access.svg', from: '0 0 1800 1320', crop: '490 233 845 688' },
  { name: 'window-sill', path: 'project/oas/studies/window-replacement-head-jamb-sill.svg', from: '0 0 1800 900', crop: '28 465 660 235' }
] as const

for (const plate of external) {
  const sourceSvg = readFileSync(resolve(repo, plate.path), 'utf8')
  let composed = sourceSvg
  if ('crop' in plate) {
    const marker = `viewBox="${plate.from}"`
    if (!composed.startsWith('<svg') || composed.indexOf(marker) === -1) {
      throw new Error(`Print Edition crop requires inspection: ${plate.path}`)
    }
    const [, , width, height] = plate.crop.split(' ')
    composed = composed.replace(/^<svg[^>]*>/, root => root.replace(marker, `viewBox="${plate.crop}"`)
      .replace(/\bwidth="[^"]+"/, `width="${width}"`).replace(/\bheight="[^"]+"/, `height="${height}"`))
    // Technical labels are composed separately on the page. Preserve the plotted graphics.
    composed = composed.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '')
  }
  writeFileSync(resolve(output, 'images', `${plate.name}.svg`), composed)
  assetReceipts.push({ path: plate.path, sha256: sha256(sourceSvg), ...('crop' in plate ? { crop: plate.crop } : {}) })
}

const html = readFileSync(resolve(repo, 'publication/print-edition/book.html'), 'utf8')
for (const [name, alt] of [...artwork, ...serviceArtwork.map(({ name, alt }) => [name, alt] as const)]) {
  if (!html.includes(`src="images/${name}.svg" alt="${alt}"`)) {
    throw new Error(`Print Edition artwork is missing its source or caption: ${name}`)
  }
}
if ([...html.matchAll(/class="leaf\b/g)].length !== 18 ||
    external.some(plate => !html.includes(`src="images/${plate.name}.svg"`))) {
  throw new Error('Print Edition dummy requires eighteen leaves and all selected exterior/detail views.')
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
  maturity: 'editorial dummy',
  trim: { widthMm: 176, heightMm: 250 },
  manuscriptSha256: sha256(html),
  drawingSource: source,
  assets: assetReceipts
}, null, 2) + '\n')
