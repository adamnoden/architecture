// Narrow production-site successor prototype. No implicit npm lifecycle hook.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { constants, closeSync, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

export const EXPECTED = Object.freeze({
  node: 'v24.24.0',
  before: '07d45c356e7c850c2454904949f4b0b95c1d4a2d92119cbdaf4d419ae20dde98',
  after: 'cb6a01a59e8b257b2c742df160272719a3abc65a722af8b542f1c7b7d51e5175',
  control: '9499f67c314bbf2effdc2e002e48176d48ee60108237623099e117eb823047aa',
  chunk: 'node_modules/vitepress/dist/node/chunk-D3CUZ4fa.js',
  cli: 'node_modules/vitepress/bin/vitepress.js',
  cliSHA: 'e31a81290d3be87ff6ee5709c560083ac6fde9ef01b9036d3407fee5edb7d01d',
  orderedSHA: 'd6a085eeacd107f9afadb632891ff3c483782bbe4ac800f924eb73e14308d45e',
  inspectSHA: '2f7fc41654564dad521c22ada99a8ad9b29bc277ebe99abd763258e65964763d',
  nvmrcSHA: '68ca3fba3b7e864770cb61aeb306d4bd4354b68ab4dd38450860c5d823e42a53'
})
const forbidden = ['NODE_OPTIONS','NODE_PATH','DEBUG','PUPPETEER_EXECUTABLE_PATH','NODE_V8_COVERAGE','NODE_COMPILE_CACHE']
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const sameStat = (a,b) => a.dev===b.dev && a.ino===b.ino && a.mode===b.mode &&
  a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs

// Single-owner locked checkout only; no claim of containment against an
// adversarial process changing a validated dependency after the final check,
// transient/restored file races, or a pre-start loader hiding process markers.
// Outer provider must authenticate a clean launch and exclusive checkout.
export function regularBytes(path) {
  assert(isAbsolute(path) && realpathSync(path)===path,'aliased regular path')
  const before=lstatSync(path,{bigint:true})
  assert(before.isFile() && before.nlink===1n,'nonregular or multiply linked file')
  assert(Number.isInteger(constants.O_NOFOLLOW) && constants.O_NOFOLLOW>0,'platform lacks no-follow open')
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)
  try {
    const opened=fstatSync(fd,{bigint:true})
    assert(opened.isFile() && sameStat(before,opened),'file changed before open')
    const bytes=readFileSync(fd)
    assert(sameStat(opened,fstatSync(fd,{bigint:true})) && sameStat(opened,lstatSync(path,{bigint:true})) &&
      realpathSync(path)===path && BigInt(bytes.length)===opened.size,'file changed during read')
    return bytes
  } finally { closeSync(fd) }
}

function validateInvocation({root,node,version,execArgv,args,env}) {
  assert(isAbsolute(root) && isAbsolute(node),'non-absolute invocation')
  assert.equal(version,EXPECTED.node,'unreviewed Node runtime')
  assert(Array.isArray(execArgv) && execArgv.length===0,'custom Node execution options')
  assert(Array.isArray(args) && args.every(x=>typeof x==='string'&&!x.includes('\0')),'invalid CLI arguments')
  assert(env && typeof env==='object','missing environment')
  for(const key of forbidden) assert(!Object.hasOwn(env,key),'unreviewed environment '+key)
  if(Object.hasOwn(env,'GITHUB_WORKSPACE')) assert.equal(env.GITHUB_WORKSPACE,root,'foreign checkout')
  if(env.GITHUB_ACTIONS==='true') assert.equal(env.RUNNER_ENVIRONMENT,'github-hosted','unreviewed hosted runtime')
}

export function snapshotInvocation(input) {
  validateInvocation(input)
  const {root,node,version,execArgv,args,env}=input
  assert(Object.entries(env).every(([k,v])=>typeof v==='string'&&!k.includes('\0')&&!v.includes('\0')),'invalid environment entry')
  return Object.freeze({root,node,version,execArgv:Object.freeze([...execArgv]),args:Object.freeze([...args]),env:Object.freeze({...env})})
}
function assertUnchanged(entry,current) {
  assert.deepEqual(snapshotInvocation(current),entry,'invocation changed after entry')
}
function checkSource(root,regular) {
  assert.equal(sha(regular(join(root,'scripts/site-search/ordered.mjs'))),EXPECTED.orderedSHA,'V2 applicator source drift')
  assert.equal(sha(regular(join(root,'scripts/site-search/install.mjs'))),EXPECTED.inspectSHA,'inspect source drift')
}

function checkReceipt(r,expected) {
  assert(r && typeof r.url==='string' && Number.isInteger(r.mode),'missing installed resolution receipt')
  assert(Array.isArray(r.hashes) && r.hashes.length===5 && r.hashes.every(h=>/^[a-f0-9]{64}$/.test(h)) &&
    r.hashes.at(-1)===expected,'wrong installed identity')
}

// Dependency injection is only for isolated tests. Production CLI always uses
// qualified actual source modules and real fs/process operations.
export function runSite(input, ops, live=()=>input) {
  const entry=snapshotInvocation(input)
  assertUnchanged(entry,live())
  const {root,node,args,env}=entry
  checkSource(root,ops.regular)
  const target=join(root,EXPECTED.chunk),cli=join(root,EXPECTED.cli)
  assert.equal(ops.realpath(root),root,'aliased checkout')
  assert.equal(sha(ops.regular(join(root,'.nvmrc'))),EXPECTED.nvmrcSHA,'unreviewed Node requirement')
  assert.equal(sha(ops.regular(cli)),EXPECTED.cliSHA,'unreviewed VitePress CLI')
  const incoming=sha(ops.regular(target))
  assert([EXPECTED.before,EXPECTED.after].includes(incoming),'unreviewed initial chunk (including serial control)')
  const original=ops.inspect(root,incoming)
  checkReceipt(original,incoming)
  const patch=ops.patchInstalled(root)
  assert.deepEqual(patch,{status:incoming===EXPECTED.before?'patched':'already-patched',sha256:EXPECTED.after},'unexpected patch disposition')
  const prepared=ops.inspect(root,EXPECTED.after)
  checkReceipt(prepared,EXPECTED.after)
  assert.deepEqual(prepared,{...original,hashes:[...original.hashes.slice(0,-1),EXPECTED.after]},'installation or resolution changed')
  assert.equal(sha(ops.regular(target)),EXPECTED.after,'prepared chunk drift')
  assert.equal(sha(ops.regular(cli)),EXPECTED.cliSHA,'CLI changed before build')
  checkSource(root,ops.regular)
  assertUnchanged(entry,live())
  // No shell, npm exec, postinstall, env override, argument filtering or fallback.
  const child=ops.spawn(node,[cli,'build','.',...args],{cwd:root,env,stdio:'inherit'})
  assert(child && !child.error,'VitePress process failed to start')
  if(child.signal!==null && child.signal!==undefined) {
    assert(child.status===null && /^SIG[A-Z0-9]+$/.test(child.signal),'invalid child signal receipt')
    return {kind:'signal',signal:child.signal}
  }
  assert(child.signal===null && Number.isInteger(child.status) && child.status>=0 && child.status<=255,'invalid child exit receipt')
  if(child.status!==0)return {kind:'exit',status:child.status}
  const final=ops.inspect(root,EXPECTED.after)
  checkReceipt(final,EXPECTED.after)
  assert.deepEqual(final,prepared,'installed resolution changed during build')
  assert.equal(sha(ops.regular(target)),EXPECTED.after,'final chunk drift')
  assert.equal(sha(ops.regular(cli)),EXPECTED.cliSHA,'CLI changed during build')
  checkSource(root,ops.regular)
  return {kind:'exit',status:0}
}

async function productionOps(root) {
  const ordered=join(root,'scripts/site-search/ordered.mjs')
  const installer=join(root,'scripts/site-search/install.mjs')
  checkSource(root,regularBytes)
  const p=await import(pathToFileURL(ordered).href)
  const i=await import(pathToFileURL(installer).href)
  checkSource(root,regularBytes)
  assert.equal(p.BEFORE_SHA,EXPECTED.before)
  assert.equal(p.AFTER_SHA,EXPECTED.after)
  assert.equal('node_modules/vitepress/'+p.FILE,EXPECTED.chunk)
  return {regular:regularBytes,realpath:realpathSync,inspect:i.inspect,patchInstalled:p.patchInstalled,spawn:spawnSync}
}
export function propagate(result,proc=process) {
  if(result.kind==='exit'){proc.exitCode=result.status;return}
  assert.equal(result.kind,'signal')
  // Preserve POSIX signal semantics; if a signal handler unexpectedly returns,
  // stay failed rather than converting an interrupted child to success.
  proc.exitCode=1
  proc.kill(proc.pid,result.signal)
}
async function main(){
  const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
  assert.equal(process.cwd(),root,'run from the exact source root')
  const live=()=>({root:process.cwd(),node:process.execPath,version:process.version,execArgv:process.execArgv,args:process.argv.slice(2),env:process.env})
  const input=snapshotInvocation(live())
  const ops=await productionOps(root)
  assertUnchanged(input,live())
  propagate(runSite(input,ops,live))
}
if(import.meta.url.startsWith('file:') && process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
