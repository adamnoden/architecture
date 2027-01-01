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
  env.GIT_CONFIG_GLOBAL = '/dev/null'
  env.GIT_CONFIG_NOSYSTEM = '1'
  const raw = execFileSync('git', ['--no-replace-objects', ...args], { cwd: root, env, maxBuffer: 16 << 20 })
  return new TextDecoder('utf-8', { fatal: true }).decode(raw)
}

const outputs = ['.vitepress/dist/', '.vitepress/cache/', 'public/drawing-gallery/',
  'project/str/studies/__pycache__/', 'publication/.work/', 'publication/.proof/', 'publication/dist/']
const specimen = /^publication\/specimens\/[^/]+\/(?:dist|\.work)\//

// CI regenerates these five files before running the unchanged test suite.
// Defer a mismatch only until the checked-out generator reproduces it.
const projections = new Set([
  'STATUS.md', 'project/workstream-codes.md', 'project/control/graph.md',
  'docs/project/graph-source.ts', 'docs/project/dependency-graph.md',
])

function manifest(root: string) {
  requireState(git(root, 'rev-parse', '--show-toplevel') === root + '\n', 'wrong checkout')
  const head = git(root, 'rev-parse', '--verify', 'HEAD').trim()
  requireState(/^[0-9a-f]{40}$/.test(head), 'unresolved HEAD')
  if (process.env.GITHUB_ACTIONS === 'true') {
    requireState(process.env.GITHUB_WORKSPACE === root && process.env.GITHUB_SHA === head, 'unexpected hosted source')
  }
  const database = git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir').trim()
  const gitDir = git(root, 'rev-parse', '--absolute-git-dir').trim()
  if (process.env.GITHUB_ACTIONS === 'true') {
    requireState(database === join(root,'.git') && gitDir === database, 'foreign hosted Git directory')
  }
  for (const dir of [gitDir, database, join(database, 'objects')]) {
    requireState(lstatSync(dir).isDirectory() && realpathSync.native(dir) === dir, 'redirected Git directory')
  }
  const info = join(database,'objects','info')
  requireState(realpathSync.native(info) === info && !readdirSync(info).includes('alternates'), 'foreign object source')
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
  const other = git(root, 'ls-files', '--others', '-z', '--directory')
  for (const path of other.split('\0').filter(Boolean)) {
    requireState(path === 'node_modules/' || outputs.includes(path) || specimen.exec(path)?.[0] === path,
      'unexpected untracked input')
  }
  return { head, entries, gitDir }
}

// A cooperative endpoint guard. No assertion of atomicity against concurrent writes.
function identity(path: string) {
  const s = lstatSync(path, { bigint: true })
  requireState(!s.isSymbolicLink() && realpathSync.native(path) === path, 'redirected input')
  return [s.dev, s.ino, s.mode, s.size, s.nlink, s.ctimeNs, s.mtimeNs].join('/')
}

function checkedBytes(root: string, entry: { path: string, mode: string, blob: string }, deferProjection = false) {
  const path = join(root, entry.path)
  requireState(realpathSync.native(path) === path, 'redirected file or ancestor')
  const stamp = identity(path)
  const stat = lstatSync(path)
  requireState(stat.isFile() && stat.nlink === 1, 'aliased or special file')
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = fstatSync(fd)
    requireState(opened.ino === stat.ino && opened.dev === stat.dev && opened.nlink === 1 &&
      opened.isFile() && Boolean(opened.mode & 0o100) === (entry.mode === '100755'), 'identity or mode drift')
    const bytes = readFileSync(fd)
    const blob = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
    requireState(blob === entry.blob || (deferProjection && projections.has(entry.path)),
      'bytes differ from HEAD at '+entry.path)
    const end = fstatSync(fd, { bigint: true })
    requireState(identity(path) === stamp &&
      [end.dev,end.ino,end.mode,end.size,end.nlink,end.ctimeNs,end.mtimeNs].join('/') === stamp, 'file changed during read')
    return { bytes, stamp, blob }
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
  const dependencyIdentity = identity(deps)
  const stamps = new Map<string,string>()
  const { head, entries, gitDir } = manifest(root)
  const render = new Set<string>()
  mkdirSync(destination, { mode: 0o700 })
  const expected = new Set<string>()
  for (const entry of entries) {
    const { bytes, stamp, blob } = checkedBytes(root, entry, true)
    stamps.set(entry.path, stamp)
    if (role === 'east' && entry.path.startsWith('.vitepress/')) continue
    const path = join(destination, entry.path)
    mkdirSync(dirname(path), { recursive: true })
    requireState(realpathSync.native(dirname(path)) === dirname(path), 'redirected destination')
    if (blob !== entry.blob) {
      // Never supply a mismatched projection as input to the producer.
      render.add(entry.path)
      entry.blob = blob
    } else {
      writeFileSync(path, bytes, { flag: 'wx', mode: entry.mode === '100755' ? 0o755 : 0o644 })
    }
    for (let name = entry.path; name !== '.'; name = dirname(name)) expected.add(name)
  }
  function verifyInventory(missing: Set<string>) {
    const remaining = new Set(expected)
    for (const path of missing) remaining.delete(path)
    function walk(relative: string) {
      for (const name of readdirSync(join(destination, relative))) {
        const path = join(relative, name)
        const info = lstatSync(join(destination, path))
        requireState(remaining.delete(path) && !info.isSymbolicLink(), 'unexpected scratch entry')
        if (info.isDirectory()) walk(path)
      }
    }
    requireState(realpathSync.native(destination) === destination &&
      readdirSync(parent).length === 1, 'changed scratch boundary')
    walk('')
    requireState(remaining.size === 0, 'incomplete scratch tree')
  }
  if (render.size) {
    // Match update-status.ts's Git-based maturity calculations against the
    // source checkout. The writer locates outputs relative to its own module.
    const writer = 'scripts/update-status.ts'
    const script = entries.find(entry => entry.path === writer)
    requireState(script !== undefined && [...projections].every(path => entries.some(e => e.path === path)),
      'missing projection inputs')
    verifyInventory(render)
    for (const entry of entries) {
      if (!render.has(entry.path) && !(role === 'east' && entry.path.startsWith('.vitepress/'))) {
        checkedBytes(destination, entry)
      }
    }
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
    execFileSync(process.execPath, ['--import', 'tsx', join(destination, writer)], {
      cwd: root, env: { ...env, GIT_DIR: gitDir, GIT_WORK_TREE: root, GIT_OPTIONAL_LOCKS: '0' },
    })
  }
  requireState(manifest(root).head === head, 'checkout changed during copy')
  requireState(realpathSync.native(destination) === destination && realpathSync.native(deps) === deps &&
    lstatSync(deps).isDirectory(), 'changed fixture boundary')
  for (const entry of entries) {
    requireState(checkedBytes(root,entry).stamp === stamps.get(entry.path), 'source changed after copy')
  }
  requireState(identity(deps) === dependencyIdentity && lstatSync(deps).isDirectory(), 'dependencies changed')
  for (const entry of entries) {
    if (role !== 'east' || !entry.path.startsWith('.vitepress/')) checkedBytes(destination, entry)
  }
  verifyInventory(new Set())
  requireState(manifest(root).head === head, 'checkout changed during validation')
  requireState(identity(deps) === dependencyIdentity, 'dependencies changed during scratch validation')
  symlinkSync(deps, join(destination, 'node_modules'), 'dir')
}
