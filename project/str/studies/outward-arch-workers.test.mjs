import {execFileSync} from 'node:child_process'
import test from 'node:test'

test('outward arch check-only workers preserve serial order and refuse incomplete or stale results', () => {
  execFileSync('python3', ['-B', 'project/str/studies/outward_arch_workers_test.py'], {stdio: 'inherit'})
})
