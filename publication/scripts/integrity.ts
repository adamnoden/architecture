import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyAdapter, createAdapterContext } from '../adapters.js'
import { applyPublicationFigures } from '../figures.js'
import { preSiteProofEntries, preSiteProse } from '../pre-site/profile.js'
import { primerPublicationEntries, publicationEntries } from '../publication.js'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const primaryKinds = new Set(['preface', 'front-matter', 'part', 'pattern', 'strategy', 'candidate'])
const processPatterns = [
  { label: 'PR-00 process language', regex: /\bPR-00[A-Z0-9-]*\b/g },
  { label: 'candidate-book process language', regex: /\bcandidate-book\b/gi },
  { label: 'Working Edition process language', regex: /\bWorking Edition\b/g }
]
const literalRepoPath = /`(?:(?:docs|publication|compiler|project)\/[A-Za-z0-9_./-]+|STATUS\.md|AGENTS\.md)`/g

function sourcePath(source: string): string {
  return resolve(repoRoot, source)
}

function stripMarkdownDestinations(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[[^\]]+\]\([^)]*\)/g, '')
}

const failures: string[] = []

const passes = [{ entries: [...publicationEntries, ...primerPublicationEntries], preSite: false }]
if (process.argv.includes('--pre-site')) passes.push({ entries: [...preSiteProofEntries], preSite: true })
for (const { entries, preSite } of passes) for (const entry of entries) {
  const source = readFileSync(sourcePath(entry.source), 'utf8')
  const raw = preSite ? preSiteProse(entry.id, source, path => readFileSync(sourcePath(path), 'utf8')) : source
  const adapted = applyAdapter(entry.adapter, raw, createAdapterContext(entry.adapter, { repoRoot, workSourceRoot: repoRoot }))
  const composed = entry.kind === 'primer' ? adapted : applyPublicationFigures(entry.id, adapted)
  const prose = stripMarkdownDestinations(composed)

  for (const match of prose.matchAll(literalRepoPath)) {
    failures.push(`${entry.id}: literal repository path survives publication composition: ${match[0]}`)
  }

  if (primaryKinds.has(entry.kind) || entry.kind === 'primer') {
    for (const { label, regex } of processPatterns) {
      // The compact edition's final onward link names the full publication legitimately.
      if (entry.kind === 'primer' && label === 'Working Edition process language') continue
      for (const match of prose.matchAll(regex)) {
        failures.push(`${entry.id}: ${label}: ${match[0]}`)
      }
    }
  }
}

if (failures.length) {
  throw new Error(`PR-00F publication integrity residue:\n${failures.map((failure) => `  - ${failure}`).join('\n')}`)
}

console.log('Publication integrity scan passed for both editions: no literal repository paths or inappropriate publication-process language survive composition.')
