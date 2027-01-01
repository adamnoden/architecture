import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync,
  readdirSync, realpathSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'

function requireState(ok: boolean, message: string): asserts ok {
  if (!ok) throw new Error('Tracked fixture: ' + message)
}

function git(root: string, ...args: string[]) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const raw = execFileSync('git', ['--no-replace-objects', ...args], { cwd: root, env, maxBuffer: 16 << 20 })
  return new TextDecoder('utf-8', { fatal: true }).decode(raw)
}

const outputs = ['.vitepress/dist/', '.vitepress/cache/', 'public/drawing-gallery/',
  'project/str/studies/__pycache__/', 'publication/.work/', 'publication/.proof/', 'publication/dist/']
const specimen = /^publication\/specimens\/[^/]+\/(?:dist|\.work)\//

function manifest(root: string) {
  requireState(git(root, 'rev-parse', '--show-toplevel') === root + '\n', 'wrong checkout')
  const head = git(root, 'rev-parse', '--verify', 'HEAD').trim()
  requireState(/^[0-9a-f]{40}$/.test(head), 'unresolved HEAD')
  const tree = git(root, 'ls-tree', '-rz', head)
  const index = git(root, 'ls-files', '--stage', '-z')
  requireState(tree.length > 0 && tree.endsWith('\0'), 'empty or truncated tree')
  const entries = tree.slice(0, -1).split('\0').map(row => {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t([^\t\n\r\\]+)$/.exec(row)
    requireState(!!match, 'unsupported source entry')
    const [, mode, blob, path] = match
    requireState(!path.split('/').some(x => ['', '.', '..', '.git', 'node_modules'].includes(x)), 'unsafe path')
    requireState(!outputs.some(prefix => (path + '/').startsWith(prefix)) && !specimen.test(path + '/'),
      'tracked generated path requires review')
    return { mode, blob, path }
  })
  requireState(index === entries.map(x => x.mode+' '+x.blob+' 0\t'+x.path+'\0').join(''), 'index differs from HEAD')
  // Reject new authored inputs even when ignored by a user's global Git rules.
  // Never descend into installed dependencies or generated products.
  const other = git(root, 'ls-files', '--others', '-z', '--directory', '--no-empty-directory')
  for (const path of other.split('\0').filter(Boolean)) {
    requireState(path === 'node_modules/' || outputs.includes(path) || specimen.exec(path)?.[0] === path,
      'unexpected untracked input')
  }
  return { head, entries }
}

function checkedBytes(root: string, entry: { path: string, mode: string, blob: string }) {
  const path = join(root, entry.path)
  requireState(realpathSync.native(path) === path, 'redirected file or ancestor')
  const stat = lstatSync(path)
  requireState(stat.isFile() && stat.nlink === 1, 'aliased or special file')
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = fstatSync(fd)
    requireState(opened.ino === stat.ino && opened.dev === stat.dev && opened.nlink === 1 &&
      opened.isFile() && Boolean(opened.mode & 0o100) === (entry.mode === '100755'), 'identity or mode drift')
    const bytes = readFileSync(fd)
    requireState(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex') === entry.blob,
      'bytes differ from HEAD at '+entry.path)
    return bytes
  } finally { closeSync(fd) }
}

/** Only the three disposable RH mutation tests. Keep their original dependency link. */
export function copyTrackedFixture(source: string, destination: string, role: 'lighting' | 'east') {
  const root = resolve(source)
  const parent = dirname(destination)
  requireState((role === 'lighting' || role === 'east') && realpathSync.native(root) === root &&
    destination === resolve(destination) && basename(destination) === 'repository' &&
    realpathSync.native(parent) === parent && parent !== root && !parent.startsWith(root+sep) &&
    !root.startsWith(parent+sep) && readdirSync(parent).length === 0, 'unsafe fixture boundary')
  const deps = join(root, 'node_modules')
  requireState(lstatSync(deps).isDirectory() && realpathSync.native(deps) === deps, 'redirected dependencies')
  const { head, entries } = manifest(root)
  mkdirSync(destination, { mode: 0o700 })
  const expected = new Set<string>()
  for (const entry of entries) {
    const bytes = checkedBytes(root, entry)
    if (role === 'east' && entry.path.startsWith('.vitepress/')) continue
    const path = join(destination, entry.path)
    mkdirSync(dirname(path), { recursive: true })
    requireState(realpathSync.native(dirname(path)) === dirname(path), 'redirected destination')
    writeFileSync(path, bytes, { flag: 'wx', mode: entry.mode === '100755' ? 0o755 : 0o644 })
    for (let name = entry.path; name !== '.'; name = dirname(name)) expected.add(name)
  }
  // Reject additions, missing entries and redirects before linking dependencies.
  for (const name of readdirSync(destination, { recursive: true, encoding: 'utf8' })) {
    requireState(expected.delete(name) && !lstatSync(join(destination, name)).isSymbolicLink(),
      'unexpected scratch entry')
  }
  requireState(expected.size === 0, 'incomplete scratch tree')
  for (const entry of entries) {
    if (role !== 'east' || !entry.path.startsWith('.vitepress/')) checkedBytes(destination, entry)
  }
  requireState(manifest(root).head === head, 'checkout changed during copy')
  requireState(realpathSync.native(destination) === destination && realpathSync.native(deps) === deps &&
    lstatSync(deps).isDirectory(), 'changed fixture boundary')
  symlinkSync(deps, join(destination, 'node_modules'), 'dir')
}
