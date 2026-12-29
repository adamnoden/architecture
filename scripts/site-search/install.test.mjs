import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, copyFileSync, appendFileSync, linkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { files, prepare } from './install.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'search-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  for(const file of files) {
    mkdirSync(dirname(join(root,file)),{recursive:true})
    copyFileSync(file,join(root,file))
  }
  return root
}
for(const role of ['control','ordered-a','ordered-b']) test(role,t=>{
  const root=fixture(t)
  const {original,installed}=prepare(root,role)
  assert.notEqual(original.hashes[4], installed.hashes[4])
  assert.throws(()=>prepare(root,role))
})
for(const file of files) test('refuse drift '+file,t=>{
  const root=fixture(t)
  appendFileSync(join(root,file),' ')
  assert.throws(()=>prepare(root,'ordered-a'))
})
test('reject linked chunk',t=>{
  const root=fixture(t)
  linkSync(join(root,files[4]),join(root,'other'))
  assert.throws(()=>prepare(root,'control'))
})
