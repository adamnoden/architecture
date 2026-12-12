import { assertFreshPreSiteIdentity, preSiteImprintMatches } from './pre-site/proof-identity.js'
import { deepStrictEqual, equal, match, notEqual, throws } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { publicationEntries, primerPublicationEntries, smokePublicationEntries } from './publication.js'
import { preSiteCoda, preSiteProofEntries, preSiteProse, preSiteProseInputs } from './pre-site/profile.js'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('pre-site changes just the coda entry, not the Working Edition, Primer or smoke corpus', () => {
  equal(preSiteProofEntries.length, 42)
  equal(primerPublicationEntries.length, 5)
  equal(smokePublicationEntries.length, 6)
  deepStrictEqual(preSiteProofEntries.map(e => e.id), publicationEntries.map(e => e.id))
  for (const entry of publicationEntries) {
    const proof = preSiteProofEntries.find(candidate => candidate.id === entry.id)!
    if (entry.id === 'part-vi') {
      equal(entry.source, 'docs/manuscript/part-vi.md')
      deepStrictEqual(proof, { ...entry, ...preSiteCoda })
    } else {
      deepStrictEqual(proof, entry)
    }
  }
})

test('pre-site patches are source-bound, do not change unrelated chapters, and fail closed on drift', () => {
  const guide = publicationEntries.find(entry => entry.id === 'readers-guide')!
  const part = publicationEntries.find(entry => entry.id === 'part-iv')!
  match(read(guide.source), /The house is an unbuilt design proposition/)
  match(preSiteProse(guide.id, read(guide.source), read), /Pre-site Design Folio, pages 1–3/)
  const current = read(part.source)
  const adapted = preSiteProse(part.id, current, read)
  match(adapted, /The Crafted Room Kit/)
  match(adapted, /mechanically fixed window frame/)
  notEqual(adapted, current)
  equal(preSiteProse('part-v', current, () => { throw new Error('unexpected input') }), current)
  throws(() => preSiteProse(guide.id, read(guide.source).replace('The house is an unbuilt design proposition', 'Future drawings'), read), /source changed/)
  const [{ from }] = JSON.parse(read(preSiteProseInputs[0]))
  throws(() => preSiteProse(guide.id, read(guide.source) + from, read), /ambiguous/)
})


test('fresh private proof identifies the complete commit, not its prefix or an older imprint', () => {
  const current = {
    schema: 'private-pre-site-fresh-proof/1',
    sourceCommit: 'a98acd5ac214a0f81c14bc89b65a088ef6669ca1',
    sourceTree: '312099b2ff634b76b1ec51cb377d9b30bae977ed',
    editionDate: '2026-12-05',
    recipeSha256: 'a'.repeat(64)
  }
  const imprint = `Imprint / provenance\n5 December 2026\nRevision ${current.sourceCommit}`
  assertFreshPreSiteIdentity(current, current)
  equal(preSiteImprintMatches(imprint, current), true)
  equal(preSiteImprintMatches(imprint.replace(current.sourceCommit, 'a98acd5'), current), false)
  equal(preSiteImprintMatches(imprint.replace(current.sourceCommit, '59dfd76'), current), false)
  equal(preSiteImprintMatches(imprint + '\nRevision 59dfd76', current), false)
  throws(() => assertFreshPreSiteIdentity({ ...current, recipeSha256: 'b'.repeat(64) }, current), /recipeSha256/)
  throws(() => assertFreshPreSiteIdentity(undefined, current), /Missing fresh/)
})

test('fresh private proof reads the whole printed imprint date field', () => {
  const identity = {
    schema: 'private-pre-site-fresh-proof/1',
    sourceCommit: 'a98acd5ac214a0f81c14bc89b65a088ef6669ca1',
    sourceTree: '312099b2ff634b76b1ec51cb377d9b30bae977ed',
    editionDate: '2026-12-05',
    recipeSha256: 'a'.repeat(64)
  }
  // Actual Poppler -layout imprint order, before and after page normalization.
  const printed = (day: number) => `Imprint / provenance\n${day} December 2026\nRevision ${identity.sourceCommit}\nadamnoden.github.io/architecture/\n\f`
  equal(preSiteImprintMatches(printed(5), identity), true)
  equal(preSiteImprintMatches(printed(5).replace(/\s+/g, ' ').trim(), identity), true)
  for (const day of [6, 15, 25]) {
    equal(preSiteImprintMatches(printed(day), identity), false, `must reject printed day ${day}`)
  }
})
