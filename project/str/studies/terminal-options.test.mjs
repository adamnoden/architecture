import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

function python(name, ...args) {
  execFileSync('python3', ['-B', fileURLToPath(new URL(name, import.meta.url)), ...args])
}
test('terminal alternatives reproduce from both finite sections', () => {
  python('terminal_options.py', '--check')
})
test('fixed axis, door sweep, web, independent grade and maintenance conflicts', () => {
  python('terminal_options_test.py')
})
