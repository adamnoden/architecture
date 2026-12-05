import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const preSiteReaderFiles = {
  a4: 'a4/Ovids-House-Pre-site-Reader-Proof-A4.pdf',
  b5: 'b5/Ovids-House-Pre-site-Reader-Proof.pdf'
} as const

// Book inputs themselves are hashed by the existing preparation receipt. This
// additional seam binds the chosen render/normalization recipe, including typography
// and the two reader basenames, to the checkout executing the fresh verification.
const recipePaths = [
  '.nvmrc',
  'package-lock.json',
  'publication/adapters.ts',
  'publication/current-assets.ts',
  'publication/division-recto-entry.css',
  'publication/figures.ts',
  'publication/fonts.ts',
  'publication/formats/a4.css',
  'publication/formats/b5.css',
  'publication/page-furniture.css',
  'publication/plates-current.ts',
  'publication/pre-site/profile.ts',
  'publication/pre-site/proof-identity.ts',
  'publication/preparation.ts',
  'publication/publication.ts',
  'publication/scripts/build-pre-site-proof.ts',
  'publication/scripts/normalize-pdf-destinations.ts',
  'publication/scripts/prepare.ts',
  'publication/scripts/typography.ts',
  'publication/scripts/verify-typography.ts',
  'publication/theme.css',
  'publication/typ09d1-emphasis.css',
  'publication/typography.css',
  'publication/vivliostyle.config.js'
] as const

const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

export function freshPreSiteIdentity(repoRoot: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim()
  const sourceCommit = git('rev-parse', '--verify', 'HEAD^{commit}')
  const sourceTree = git('rev-parse', '--verify', 'HEAD^{tree}')
  const editionDate = git('show', '-s', '--format=%cs', sourceCommit)
  if (process.env.GITHUB_SHA && process.env.GITHUB_SHA !== sourceCommit) {
    throw new Error('Fresh pre-site proof checkout HEAD does not match the requested GitHub source commit.')
  }
  const recipeSha256 = sha256(JSON.stringify({
    files: preSiteReaderFiles,
    inputDigests: recipePaths.map(path => [path, sha256(readFileSync(resolve(repoRoot, path)))])
  }))
  return { schema: 'private-pre-site-fresh-proof/1', sourceCommit, sourceTree, editionDate, recipeSha256 }
}
export type FreshPreSiteIdentity = ReturnType<typeof freshPreSiteIdentity>

export function assertFreshPreSiteIdentity(observed: unknown, expected: FreshPreSiteIdentity): void {
  if (!observed || typeof observed !== 'object') throw new Error('Missing fresh pre-site source and recipe identity; rebuild both reader PDFs.')
  for (const [key, value] of Object.entries(expected)) {
    if (Reflect.get(observed, key) !== value) {
      throw new Error(`Fresh pre-site proof ${key} differs from the current checkout; rebuild both reader PDFs.`)
    }
  }
}

export function preSiteImprintMatches(pageText: string, identity: FreshPreSiteIdentity): boolean {
  const text = pageText.replace(/\s+/g, ' ').trim()
  const sha = /\bRevision\s+([0-9a-f]+)\b/g
  const revisions = [...text.matchAll(sha)].map(match => match[1])
  const editionDate = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(`${identity.editionDate}T00:00:00Z`))
  return text.startsWith(`Imprint / provenance ${editionDate} Revision `)
    && revisions.length === 1 && revisions[0] === identity.sourceCommit
}
