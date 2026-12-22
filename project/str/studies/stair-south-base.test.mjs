import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const file = name => fileURLToPath(new URL(name, import.meta.url))
test('Study south • replay live pad, MAT mesh, occupied door and joined drawing', () => {
  execFileSync(process.execPath, ['--import', 'tsx', file('stair-south-base.ts'), '--check'])
})
test('Study south • first loss, independent settings, open cut and broken base stack', () => {
  execFileSync('python3', ['-B', file('stair_south_base_test.py')])
})
