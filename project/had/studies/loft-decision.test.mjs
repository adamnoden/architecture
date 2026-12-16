import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

test('loft rejection proof and paired plates regenerate from the current ordinary source', () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url))
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'project/had/studies/loft-decision/proof.ts', '--check'], {
    cwd: root, encoding: 'utf8', timeout: 120000,
  })
  assert.equal(run.status, 0, run.stderr || run.stdout)
  assert.match(run.stdout, /installed route false; 4 outputs verified/)
})
