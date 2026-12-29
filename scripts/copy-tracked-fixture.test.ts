import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { copyTrackedFixture } from './copy-tracked-fixture.js'

function exercise(check: (src: string, dst: string, git: (...args: string[]) => void) => void) {
  const base = mkdtempSync(join(tmpdir(), 'tracked-copy-'))
  const src = join(base, 'source'), dst = join(base, 'scratch', 'repository')
  const git = (...args: string[]) => {
    execFileSync('git', ['-c','user.name=fixture','-c','user.email=test@example.invalid',
      '-c','commit.gpgSign=false','-c','core.hooksPath=/dev/null', ...args], {
      cwd: src, env: { PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' }
    })
  }
  try {
    for (const dir of ['src', '.vitepress', 'node_modules', 'project/str/studies', 'public']) mkdirSync(join(src, dir), { recursive: true })
    mkdirSync(join(base, 'scratch'))
    writeFileSync(join(src, 'src/value'), 'fresh')
    writeFileSync(join(src, '.vitepress/config.ts'), 'tracked')
    for (const dir of ['public','project/str/studies']) writeFileSync(join(src,dir,'source'),'tracked')
    git('init','-q')
    git('add','-f','src/value','.vitepress/config.ts','public/source','project/str/studies/source')
    git('commit','-qm','fixture')
    check(src,dst,git)
  } finally { rmSync(base, {recursive:true,force:true}) }
}

for (const role of ['east','lighting'] as const) test('tracked mirror: '+role, () => exercise((src,dst) => {
  const generated = ['.vitepress/dist','public/drawing-gallery','project/str/studies/__pycache__']
  for (const dir of generated) {
    mkdirSync(join(src,dir),{recursive:true})
    writeFileSync(join(src,dir,'excluded'),'sentinel')
  }
  copyTrackedFixture(src,dst,role)
  for (const dir of generated) assert.equal(existsSync(join(dst,dir)),false)
  assert.equal(existsSync(join(dst,'.git')),false)
  assert.equal(existsSync(join(dst,'.vitepress/config.ts')),role==='lighting')
  assert.equal(readlinkSync(join(dst,'node_modules')),join(src,'node_modules'))
  assert.equal(readFileSync(join(dst,'src/value'),'utf8'),'fresh')
  writeFileSync(join(dst,'src/value'),'local edit')
  assert.equal(readFileSync(join(src,'src/value'),'utf8'),'fresh')
}))

for (const kind of ['bytes','mode','missing','staged','untracked','hardlink','leaf','ancestor',
  'root','destination','parent','nested','dependencies','committed link','tracked cache']) {
  test('tracked mirror refuses '+kind, () => exercise((src,dst,git) => {
    const value=join(src,'src/value'), outside=join(src,'../outside')
    switch (kind) {
      case 'bytes': writeFileSync(value,'stale'); break
      case 'mode': chmodSync(value,0o755); break
      case 'missing': rmSync(value); break
      case 'staged': writeFileSync(value,'changed'); git('add','src/value'); break
      case 'untracked': writeFileSync(join(src,'untracked'),'new'); break
      case 'hardlink': linkSync(value,outside); break
      case 'leaf': renameSync(value,outside); symlinkSync(outside,value); break
      case 'ancestor': renameSync(join(src,'src'),outside); symlinkSync(outside,join(src,'src')); break
      case 'root': symlinkSync(src,outside); src=outside; break
      case 'destination': symlinkSync(src,dst); break
      case 'parent': symlinkSync(join(src,'../scratch'),outside); dst=join(outside,'repository'); break
      case 'nested': dst=join(src,'node_modules/repository'); break
      case 'dependencies': renameSync(join(src,'node_modules'),outside); symlinkSync(outside,join(src,'node_modules')); break
      case 'committed link': symlinkSync(value,join(src,'link')); git('add','link'); git('commit','-qm','link'); break
      case 'tracked cache': mkdirSync(join(src,'.vitepress/dist')); writeFileSync(join(src,'.vitepress/dist/x'),'x')
        git('add','-f','.vitepress/dist/x'); git('commit','-qm','cache'); break
    }
    assert.throws(()=>copyTrackedFixture(src,dst,'lighting'))
  }))
}
