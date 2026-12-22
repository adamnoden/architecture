import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

function python(name, ...args) {
  execFileSync('python3', ['-B', fileURLToPath(new URL(name, import.meta.url)), ...args])
}
test('RC band and tray reproduce from native slab, grid and junctions', () => {
  python('diagonal_and_tray.py', '--check')
})
test('finite patch, missing cell, load incidence, blocked outlets and opposing settings', () => {
  python('diagonal_and_tray_test.py')
})
