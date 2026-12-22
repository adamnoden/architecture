import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

function python(name, ...args) {
  execFileSync('python3', ['-B', fileURLToPath(new URL(name, import.meta.url)), ...args])
}
test('RC seats and direct pickup reproduce from historical and current sources', () => {
  python('seats_and_catch.py', '--check')
})
test('face, centroid, bed, panel, pickup and blocked warning controls', () => {
  python('seats_and_catch_test.py')
})
