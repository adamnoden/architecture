import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {fileURLToPath} from 'node:url'
import {executeFloorNative,floorNativeBatchPaths,startFloorNativeBatch,type FloorNativeCommand} from './current-design/structural-floor-native-batch.js'
import {currentFiniteJointDefaults,currentFiniteJointNativeCommand,runCurrentFiniteJointComparison} from './current-design/structural-current-finite-joint.js'
import {floorCornerManifestNativeCommand,readFloorCornerInterfaceManifest} from './current-design/structural-floor-interface-adapter.js'

test('native scheduler uses actual synthetic subprocesses, cap and teardown controls, no engineering solver',()=>{
 execFileSync('python3',['-B',fileURLToPath(new URL('./current-design/structural-floor-native-batch.test.py',import.meta.url)),'-v'],{stdio:'pipe'})
})
const source={planDigest:'saved-plan',bindingDigest:'source-bound',caseDigest:'unchanged-request'}
const native={sourceSHA256:{},case:{signedG:-1.35,signedQ:2}}
test('finite/manifest command preparation uses exact later live request and original rejection paths',()=>{
 const controls={...currentFiniteJointDefaults,execution:'compute'}
 const before=JSON.stringify(native),finite=currentFiniteJointNativeCommand(native,controls,source,'EXACT')
 assert.ok(finite)
 const unsupported=runCurrentFiniteJointComparison(native,controls,source,'EXACT',actual=>{
  assert.deepEqual(actual,finite)
  throw Error('deliberate fresh child failure')
 })
 assert.equal(unsupported?.status,'unsupported')
 assert.match(unsupported?.diagnostics[0]?.message??'',/deliberate fresh child failure/)
 assert.equal(JSON.stringify(native),before)
 assert.equal(currentFiniteJointNativeCommand(native,currentFiniteJointDefaults,source,'DEFERRED'),undefined)
 assert.equal(currentFiniteJointNativeCommand(native,undefined,source,'ABSENT'),undefined)
 assert.throws(()=>currentFiniteJointNativeCommand(native,{...controls,acceptance:true},source,'BAD'))
 const manifest=floorCornerManifestNativeCommand(native,'EXACT')
 assert.throws(()=>readFloorCornerInterfaceManifest({sourceSHA256:{},request:native,nativeVertical:{native:{caseId:'EXACT'}}},actual=>{
  assert.deepEqual(actual,manifest)
  throw Error('deliberate manifest failure')
 }),/deliberate manifest failure/)
 assert.throws(()=>readFloorCornerInterfaceManifest({sourceSHA256:{'project/str/studies/floor_interface_manifest.py':'0'.repeat(64)},request:native,nativeVertical:{native:{caseId:'EXACT'}}},()=>assert.fail('stale source must reject before launch')),/Stale or unsupported/)
})
test('fresh batch accepts each exact command once, rejects live-byte mismatch, no historical outputs',t=>{
 const code='import sys;sys.stdout.write(sys.stdin.read())'
 const command=(input:string):FloorNativeCommand=>({file:'python3',args:['-B','-c',code],input,maxBuffer:1024})
 const jobs={ordinary:command('actual ordinary'),finite:command('actual finite'),manifest:command('actual independent manifest')}
 const helper=floorNativeBatchPaths[0]
 const bytes=readFileSync(new URL('../../'+helper,import.meta.url))
 const pins={[helper]:createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')}
 const one=startFloorNativeBatch(jobs,pins,1)
 if(!one){assert.equal(executeFloorNative(jobs.ordinary),jobs.ordinary.input);t.skip('Host admission withheld actual batch; legacy command still works');return}
 try{
  assert.equal(one.run('ordinary')(jobs.ordinary),jobs.ordinary.input)
  assert.equal(one.run('finite')(jobs.finite),jobs.finite.input)
  assert.equal(one.run('manifest')(jobs.manifest),jobs.manifest.input)
  one.complete()
  assert.throws(()=>one.run('manifest')(jobs.manifest),/already consumed/)
  assert.throws(()=>one.complete(),/Incomplete/)
 }finally{one.close()}
 const second=startFloorNativeBatch(jobs,pins,1)
 assert.ok(second,'No competing heavy test work expected after completed tiny batch')
 try{
  assert.throws(()=>second.run('ordinary')({...jobs.ordinary,input:'changed signed G'}),/live command differs/)
  assert.throws(()=>second.run('ordinary')(jobs.ordinary),/rejected/)
  assert.throws(()=>second.complete(),/Incomplete/)
 }finally{second.close()}
 assert.throws(()=>startFloorNativeBatch(jobs,{[helper]:'0'.repeat(40)},1),/source changed/)
})

test('fresh two-worker timeout retains finite refusal after owned ordinary shell-child drain',t=>{
 const code='import sys;sys.stdout.write(sys.stdin.read())'
 const command=(input:string):FloorNativeCommand=>({file:'python3',args:['-B','-c',code],input,maxBuffer:1024})
 const jobs={ordinary:command('actual ordinary'),finite:{file:'/bin/sh',args:['-c','sleep 0.03; cat'],input:'exact-input-finite',timeout:5,maxBuffer:1024},manifest:command('actual manifest')}
 const pins=Object.fromEntries(floorNativeBatchPaths.map(path=>{
  const bytes=readFileSync(new URL('../../'+path,import.meta.url))
  return [path,createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')]
 }))
 const batch=startFloorNativeBatch(jobs,pins,2)
 if(!batch){t.skip('Host admission withheld actual two-worker batch; no native timeout qualification here');return}
 try{
  assert.equal(batch.run('ordinary')(jobs.ordinary),jobs.ordinary.input)
  assert.throws(()=>batch.run('finite')(jobs.finite),/ETIMEDOUT/)
  assert.equal(batch.run('manifest')(jobs.manifest),jobs.manifest.input)
  batch.complete()
 }finally{batch.close()}
})
