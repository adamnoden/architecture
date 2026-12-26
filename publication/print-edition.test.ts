import { composeBook, readSource, select } from './print-edition/book.js'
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

test('Print carries the argument through eight chapters before the worked example and notes', () => {
  const { html, pages, sources } = composeBook()
  const index = (id: string) => pages.findIndex(p => p.id === id)
  assert.deepEqual([...new Set(pages.map(p => p.chapter))], ['', 'Preface', '1','2','3','4','5','6','7','8','Notes'])
  assert.equal(pages.length, [...html.matchAll(/class="leaf\b/g)].length)
  assert.ok(pages.every((p, i) => p.page === i + 1 && p.text.length > 10))
  assert.equal(pages.find(p => p.text.includes('The Reference House'))?.id, 'practice')
  for (const [left, right] of [['installed','removed'], ['fixed','timber'], ['ground','first']]) {
    assert.equal(index(left) % 2, 1)
    assert.equal(index(right), index(left) + 1)
  }
  const rules = sources['docs/manuscript/governing-principles.md'].anchors
  const provisions = Object.values(rules).flatMap(a => Object.keys(a))
  for (let i = 1; i <= 11; i++) assert.ok(provisions.includes('## ' + i + '.'))
  assert.match(html, /A house may stand for generations/)
  assert.match(html, /John Thorpe’s plan for Beaufort House in Chelsea, dated 1595–1603/)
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
  assert.match(pages[index('timber')].text, /Neither treatment is selected/)
  assert.match(pages[index('timber')].text, /does not depict the separate no-lift fixing proposal/)
  assert.match(pages[index('timber')].text, /Handling under load.*remain unproved/)
  assert.ok(pages[index('lining')].text.includes(
    'There were twenty millimetres above the panel in the window-bay study; the assumed grip required twenty-five, ' +
    'and neither the side joint nor the space behind would admit it. A longer lift would not have supplied that initial grip.'
  ))
  assert.ok(pages[index('lining')].text.includes(
    'That hung arrangement was rejected for the prototype. ' +
    'A separate proposal for a guarded full-scale dry trial rests on independent lower supports and is released by ' +
    'five accessible screws and two ordinary pulls, with no lift. ' +
    'Neither handling under load nor the appearance of this detail has been established. ' +
    'The fixed treatment already gives equivalent access to the services identified in the bay, through its own screwed cover.'
  ))
  assert.match(html, /one unbuilt house/)
  assert.match(html, /unoccupied void/)
  assert.match(html, /final height remain unresolved/)
  assert.match(html, /conventional dry floors/)
  assert.ok(pages[index('choices')].text.includes(
    'A north route for ordinary runoff and an east fallback beneath the dry gallery for a blocked north mouth ' +
    'are under study, but have not yet been reconciled with the plans shown here. ' +
    'The fallback must make a blockage visible, protect the dry approaches and lead water safely beyond the house. ' +
    'Until its final discharge, independence under failure and hydraulic performance are established, ' +
    'the court and site arrangement must not depend upon it.'
  ))
  assert.doesNotMatch(html, /github\.com|Appendix|Revision|Reader.s Guide|https?:/)
  const plates = JSON.parse(read('print-edition/plates.json'))
  assert.deepEqual(pages.map(p => p.plate).filter(Boolean), plates.map((a: {name: string}) => a.name))
  assert.equal(plates.length, 13)
  for (const i of [2, 6, 9]) assert.equal(plates[i].crop, plates[i + 1].crop)
  assert.match(read('print-edition/prepare.ts'), /selected-opening-renewal\.svg/)
  assert.doesNotMatch(read('print-edition/prepare.ts'), /window-replacement-access|window-replacement-head-jamb-sill/)
  assert.match(read('../.github/workflows/validate-pr.yml'), /python3 publication\/print-edition\/verify\.py/)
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
  assert.throws(alter('argument.md', '@study-fixed', '@study-timber'), /plate order/)
  assert.throws(alter('argument.md', '## installed', '## insert\n\nExtra text\n\n## installed'), /must face/)
  assert.throws(alter('argument.md', '[5]', ''), /notes/)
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
