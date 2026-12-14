import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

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

test('the print dummy selects sixteen leaves and omits the technical appendix', () => {
  const source = read('print-edition/book.html')
  assert.equal([...source.matchAll(/class="leaf\b/g)].length, 16)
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
