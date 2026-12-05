import { publicationEntries, type PublicationEntry } from '../publication.js'

export const preSiteLabel = 'Pre-site reader proof (experimental)'
export const preSiteCoda = {
  source: 'publication/pre-site/part-vi.md',
  title: 'Part VI — The House Before the Site'
} as const
export const preSiteProofDir = 'publication/.proof/presite'
export const preSiteProofEntries: readonly PublicationEntry[] = publicationEntries.map(entry =>
  entry.id === 'part-vi' ? { ...entry, ...preSiteCoda } : entry
)

const patches: ReadonlyMap<string, string> = new Map([
  ['readers-guide', 'publication/pre-site/readers-guide.json'],
  ['part-iv', 'publication/pre-site/part-iv.json']
])

export const preSiteProseInputs = [...patches.values()]

export function preSiteProse(entryId: string, markdown: string, read: (path: string) => string): string {
  const path = patches.get(entryId)
  if (!path) return markdown
  const rules: unknown = JSON.parse(read(path))
  if (!Array.isArray(rules) || !rules.length) throw new Error(`Invalid pre-site prose rules: ${path}`)
  for (const rule of rules) {
    if (!rule || typeof rule.from !== 'string' || !rule.from.trim()
        || typeof rule.to !== 'string' || !rule.to.trim() || rule.from === rule.to) {
      throw new Error(`Invalid pre-site prose rule in ${path}`)
    }
    const index = markdown.indexOf(rule.from)
    if (index < 0 || index !== markdown.lastIndexOf(rule.from)) {
      throw new Error(`Pre-site source changed or is ambiguous for ${entryId}; review the exact editorial rule in ${path}.`)
    }
    // Concatenate literal segments: replacement text never invokes JS’s dollar-substitution grammar.
    markdown = markdown.slice(0, index) + rule.to + markdown.slice(index + rule.from.length)
  }
  return markdown
}
