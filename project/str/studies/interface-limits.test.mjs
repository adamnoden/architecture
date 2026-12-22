import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

function python(name, ...args) {
  execFileSync('python3', ['-B', fileURLToPath(new URL(name, import.meta.url)), ...args])
}
test('pressure, pier access and trough limits replay from native sections', () => {
  python('interface_limits.py', '--check')
})
test('separate area, load, movement, guard and restriction controls', () => {
  python('interface_limits_test.py')
})
