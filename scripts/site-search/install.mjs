import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { sha, validateInstalledIdentity, patchInstalled, FILE, BEFORE_SHA, AFTER_SHA } from './ordered.mjs'

const control = '9499f67c314bbf2effdc2e002e48176d48ee60108237623099e117eb823047aa'
export const files = ['package-lock.json','node_modules/vitepress/package.json',
  'node_modules/minisearch/package.json','node_modules/minisearch/dist/es/index.js',
  'node_modules/vitepress/' + FILE]

export function inspect(root, expected) {
  const paths = files.map(file => resolve(root, file))
  for (const path of paths) {
    assert.equal(realpathSync(path), path)
    assert(lstatSync(path).isFile() && lstatSync(path).nlink === 1)
  }
  const bytes = paths.map(file => readFileSync(file))
  validateInstalledIdentity(...bytes)
  assert.equal(sha(bytes[4]), expected)
  const url = execFileSync(process.execPath, ['--input-type=module', '-e',
    'console.log(import.meta.resolve("minisearch"))'], {cwd: dirname(paths[4]), encoding:'utf8'}).trim()
  assert.equal(url, pathToFileURL(paths[3]).href)
  return {url, hashes:bytes.map(sha), mode:lstatSync(paths[4]).mode}
}

export function prepare(root, role) {
  assert(['control','ordered-a','ordered-b'].includes(role))
  const original = inspect(root, BEFORE_SHA)
  if (role === 'control') {
    // Only the reference search scan commits sequentially. Page rendering is unchanged.
    const path = resolve(root, files[4])
    const scan = 'await pMap(siteConfig.pages, indexFile, {\n      concurrency: siteConfig.buildConcurrency'
    const revised = readFileSync(path,'utf8').replace(scan,scan.replace('siteConfig.buildConcurrency','1'))
    assert.equal(sha(revised),control)
    writeFileSync(path,revised)
  } else {
    assert.equal(patchInstalled(root).status,'patched')
    assert.equal(patchInstalled(root).status,'already-patched')
  }
  const installed = inspect(root, role === 'control' ? control : AFTER_SHA)
  assert.equal(original.mode, installed.mode)
  return {original,installed}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {RUNNER_ENVIRONMENT, GITHUB_JOB, NODE_OPTIONS, GITHUB_WORKSPACE} = process.env
  assert.equal(RUNNER_ENVIRONMENT,'github-hosted')
  assert.equal(GITHUB_WORKSPACE,process.cwd())
  assert.equal(NODE_OPTIONS,undefined)
  assert(['control','ordered-a','ordered-b'].includes(GITHUB_JOB))
  const expected = GITHUB_JOB==='control' ? control : AFTER_SHA
  console.log(JSON.stringify(process.argv[2]==='verify' ? inspect(process.cwd(),expected) :
    prepare(process.cwd(),GITHUB_JOB)))
}
