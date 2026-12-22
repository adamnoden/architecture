import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

function python(name, ...args) {
  execFileSync('python3', ['-B', fileURLToPath(new URL(name, import.meta.url)), ...args])
}
test('finite sections reproduce from native bearing interfaces and occupied material sources', () => {
  python('finite_junctions.py', '--check')
})
test('Study shoulder, setting errors, east perpend, bare drainage and missing outlet controls', () => {
  python('finite_junctions_test.py')
})
