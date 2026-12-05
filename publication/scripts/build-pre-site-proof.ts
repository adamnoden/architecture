import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { preSiteReaderFiles } from '../pre-site/proof-identity.js'
import { preSiteProofDir } from '../pre-site/profile.js'

const repoRoot = resolve(import.meta.dirname, '../..')
const proofRoot = resolve(repoRoot, preSiteProofDir)
const browser = process.env.PUPPETEER_EXECUTABLE_PATH
const port = process.env.PUBLICATION_PROOF_PORT
const run = (cmd: string, args: string[], env = process.env) =>
  execFileSync(cmd, args, { cwd: repoRoot, env, stdio: 'inherit' })
const ts = (script: string, ...args: string[]) =>
  run(process.execPath, ['--import', 'tsx', `publication/scripts/${script}.ts`, ...args])

ts('validate', '--pre-site')
ts('integrity', '--pre-site')
rmSync(proofRoot, { force: true, recursive: true })
ts('prepare', '--pre-site')

for (const format of ['a4', 'b5'] as const) {
  const dir = resolve(proofRoot, format)
  mkdirSync(dir, { recursive: true })
  const pdf = resolve(proofRoot, preSiteReaderFiles[format])
  run(resolve(repoRoot, 'node_modules/.bin/vivliostyle'), [
    'build', '-c', 'publication/vivliostyle.config.js', '-o', pdf,
    ...(browser ? ['--executable-browser', browser] : []),
    ...(port ? ['--host', '127.0.0.1', '--port', port] : [])
  ], { ...process.env, PUBLICATION_PROFILE: 'pre-site', PUBLICATION_FORMAT: format })
  ts('normalize-pdf-destinations', pdf)
}

for (const name of ['build.json', 'typography-integration.json', 'current-publication-assets.json']) {
  copyFileSync(resolve(proofRoot, 'work', name), resolve(proofRoot, name))
}
copyFileSync(resolve(proofRoot, 'work/publication-fonts/upstream-evidence.json'),
  resolve(proofRoot, 'font-upstream-evidence.json'))
ts('verify-typography', '--pre-site')
