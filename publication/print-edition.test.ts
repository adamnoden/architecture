import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { omitPlateLabel } from './print-edition/omit-plate-label.js'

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

test('the print sequence pairs the house plans and selected renewal topology without technical apparatus', () => {
  const source = read('print-edition/book.html')
  assert.equal([...source.matchAll(/class="leaf\b/g)].length, 16)
  const leaves = [...source.matchAll(/<section class="leaf\b[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0])
  assert.equal(leaves.length, 16)
  const courtSpread = leaves.slice(3, 6).map(leaf => leaf.match(/src="images\/([^"]+)"/)?.[1])
  assert.deepEqual(courtSpread, ['front-elevation.svg', 'court-elevation.svg', 'ground-plan.svg'])
  assert.match(leaves[6], /images\/first-plan.svg/)
  assert.match(leaves[8], /images\/principal-section.svg/)
  assert.match(leaves[11], /images\/window-in-place.svg/)
  assert.match(leaves[12], /images\/window-removed.svg/)
  assert.doesNotMatch(source, /images\/(study-|window-access|window-sill)/)
  const prepare = read('print-edition/prepare.ts')
  assert.match(prepare, /selected-opening-renewal\.svg/)
  assert.doesNotMatch(prepare, /window-replacement-access\.svg|window-replacement-head-jamb-sill\.svg/)
  assert.match(source, /support and handling arrangement remains to be designed/)
  assert.doesNotMatch(source, /github\.com|\bAppendix\b|\bRevision\b/)
  assert.match(source, /The Reference House is an unbuilt design study\./)
  assert.match(source, /https:\/\/adamnoden\.github\.io\/architecture\/ovids-house\.pdf/)
})

test('public releases and failure-path artifacts allow only the standard and primer PDFs', () => {
  const full = 'publication/dist/ovids-house.pdf'
  const primer = 'publication/dist/ovids-house-primer.pdf'
  const validate = read('../.github/workflows/validate-pr.yml')
  const artifacts = validate.split('- name: Retain candidate publication PDFs for visual review')[1].split('- name:')[0]
  assert.ok(artifacts.includes("hashFiles('" + full + "', '" + primer + "')"))
  assert.deepEqual(artifacts.split(/\n/).map(line => line.trim()).filter(line => line.startsWith('publication/')), [full, primer])
  assert.doesNotMatch(artifacts, /\*|print-edition/)
  const pages = read('../.github/workflows/docs-pages.yml')
  assert.doesNotMatch(pages, /publication\/dist\/[^\s]*\*|print-edition/)
  assert.match(pages, /publication\/dist\/ovids-house\.pdf/)
  assert.match(pages, /publication\/dist\/ovids-house-primer\.pdf/)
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
