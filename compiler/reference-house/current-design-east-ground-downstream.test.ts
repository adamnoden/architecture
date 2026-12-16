import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

// Actual source mutations run only in a disposable mirror: parallel tests and the
// developer checkout cannot see changed geometry or restored stale source bytes.
test('east downstream source edits invalidate saved evidence and recompute the actual compiler result',()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url))
 const parent=mkdtempSync(join(tmpdir(),'rwt-east-downstream-')),mirror=join(parent,'repository')
 try {
  cpSync(root,mirror,{recursive:true,filter:source=>{
   const first=relative(root,source).split(/[\\/]/)[0]
   return !['.git', 'node_modules', '.vitepress'].includes(first)
  }})
  symlinkSync(join(root,'node_modules'),join(mirror,'node_modules'),'dir')
  writeFileSync(join(mirror,'.east-downstream-proof.ts'),PROOF)
  const result=spawnSync(process.execPath,['--import','tsx','.east-downstream-proof.ts'],{cwd:mirror,encoding:'utf8',maxBuffer:8*1024*1024})
  assert.equal(result.status,0,result.stdout+'\n'+result.stderr)
  assert.match(result.stdout,/PASS: actual compiler source mutation/)
 }finally{rmSync(parent,{recursive:true,force:true})}
})

const PROOF=String.raw`import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readGeorgianDesignSnapshot} from './compiler/reference-house/current-design/georgian-source.js'
import {prepareCurrentDesignCompile} from './compiler/reference-house/current-design/compile.js'
import {readEastGroundWarningSource} from './compiler/reference-house/current-design/east-ground-receiving.js'
import {resolveCurrentDesign} from './compiler/reference-house/current-design/resolve.js'
const design=readGeorgianDesignSnapshot(), resolved=resolveCurrentDesign(design), compile=prepareCurrentDesignCompile(design)
const {receiving}=await compile.readEastGroundReceivingCase()
const digest=()=>readEastGroundWarningSource(resolved).sourceDigest
const request=(sourceDigest:string,downstreamFailure?:'high-blocked'|'low-blocked'|'shared-obstruction')=>({...receiving,containment:{...receiving.containment,warning:{configuration:'flush-independent-break',chamberWaterZMm:-1663,downstreamWaterZMm:-1800,sourceDigest,...(downstreamFailure?{downstreamFailure}:{})}}})
const originalDigest=digest(), original=await compile.eastGroundReceiving(request(originalDigest))
assert.equal(original.warning!.downstream.planGapMm,550)
assert.equal(original.warning!.downstream.rejectedSensitivity.dividerReserveMm,-1)
assert.equal(original.warning!.downstream.rejectedSensitivity.highFreeDischargeReserveMm,-21)
const nativeControl=(result:typeof original)=>Object.fromEntries(['schedule','containment','source','drawing','planDrawing'].map(key=>[key,result[key as keyof typeof result]]))
const sourcePath='project/rwt/studies/east-ground-downstream.json',sourceBytes=readFileSync(sourcePath,'utf8')
const outletPath='project/rwt/studies/east-ground-warning.json',outletBytes=readFileSync(outletPath,'utf8')
try {
 const src=JSON.parse(sourceBytes), geometry=JSON.parse(outletBytes)
 const firstX=geometry.highProfileXZMm.at(-1)[0], endX=geometry.chamber.planMm[0]+geometry.chamber.planMm[2]
 const highEndY=geometry.highLaneYRangeMm[1], bed=geometry.highProfileXZMm.at(-1)[1]-100
 // Synthetic finite solid for mutation proof only; never a selected receiving detail.
 src.separator={extentXMm:[firstX,endX],extentYMm:[highEndY,highEndY+src.rejectedSensitivity.dividerThicknessMm],bottomZMm:bed,crestZMm:src.rejectedSensitivity.sharedStageZMm+1,upstreamJoinXMm:firstX,downstreamJoinXMm:endX,sealedBedZMm:bed}
 writeFileSync(sourcePath,JSON.stringify(src,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(originalDigest)),/Stale east ground warning source binding/)
 const dividerDigest=digest(), refreshed=await compile.eastGroundReceiving(request(dividerDigest))
 assert.notEqual(dividerDigest,originalDigest)
 assert.equal(refreshed.warning!.downstream.separator!.crestReserveAtSensitivityMm,1)
 assert.deepEqual(nativeControl(refreshed),nativeControl(original))
 src.separator.extentXMm[1]-=1
 writeFileSync(sourcePath,JSON.stringify(src,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(dividerDigest)),/Stale east ground warning source binding/)
 const bypass=await compile.eastGroundReceiving(request(digest()))
 assert.ok(bypass.warning!.downstream.failures.includes('SEPARATOR_DOWNSTREAM_END_BYPASS'))
 assert.equal(bypass.warning!.status,'rejected')
 assert.deepEqual(nativeControl(bypass),nativeControl(original))
 writeFileSync(sourcePath,sourceBytes)
 const outlet=JSON.parse(outletBytes);outlet.outletClearWidthMm-=1
 writeFileSync(outletPath,JSON.stringify(outlet,null,2)+'\n')
 await assert.rejects(compile.eastGroundReceiving(request(originalDigest)),/Stale east ground warning source binding/)
 const shifted=await compile.eastGroundReceiving(request(digest()))
 assert.equal(shifted.warning!.downstream.planGapMm,551)
 assert.deepEqual(nativeControl(shifted),nativeControl(original))
 writeFileSync(outletPath,outletBytes)
 const blocked=await compile.eastGroundReceiving(request(digest(),'shared-obstruction'))
 assert.equal(blocked.warning!.status,'rejected')
 assert.equal(blocked.warning!.downstream.emergencyAvailability,'rejected')
 assert.ok(blocked.warning!.downstream.failures.includes('SHARED_DOWNSTREAM_OBSTRUCTION'))
 assert.deepEqual(nativeControl(blocked),nativeControl(original))
 const highBlocked=await compile.eastGroundReceiving(request(digest(),'high-blocked'))
 const lowBlocked=await compile.eastGroundReceiving(request(digest(),'low-blocked'))
 assert.equal(highBlocked.warning!.status,'rejected')
 assert.equal(highBlocked.warning!.downstream.emergencyAvailability,'rejected')
 assert.ok(highBlocked.warning!.downstream.failures.includes('EMERGENCY_RECEIVING_ROUTE_BLOCKED'))
 assert.equal(lowBlocked.warning!.status,'withheld')
 assert.equal(lowBlocked.warning!.downstream.emergencyAvailability,'withheld')
 assert.ok(lowBlocked.warning!.downstream.holds.includes('HIGH_RECEIVING_ROUTE_UNBOUND'))
 for(const result of [highBlocked,lowBlocked]) {
  const {downstream}=result.warning!
  assert.equal(downstream.independence,'withheld')
  assert.equal(downstream.firstHarmMarginMm,null)
  assert.equal(downstream.dryExitMarginMm,null)
  assert.equal(downstream.warningBeforeHarm,'withheld')
  assert.equal(downstream.dryEscape,'withheld')
  assert.deepEqual(nativeControl(result),nativeControl(original))
 }
 console.log('PASS: actual compiler source mutation -> stale rejection -> refreshed geometry; divider end 1 mm bypass; outlet width 1 mm -> gap 550 -> 551; shared obstruction rejects; native schedule/source/drawings unchanged')
} finally {writeFileSync(sourcePath,sourceBytes);writeFileSync(outletPath,outletBytes)}
`;
