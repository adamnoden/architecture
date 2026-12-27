// G116 current source read and immutable historical comparison admission.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readWetTerminalSource} from './wet-terminal-source.mjs'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
const ROOT=fileURLToPath(new URL('../../../',import.meta.url))
const W='project/had/studies/',D='project/ias/studies/'
const git=(...a)=>execFileSync('git',['-C',ROOT,...a],{maxBuffer:64*1024*1024})
const go=(...a)=>git(...a).toString().trim()
const read=p=>readFileSync(ROOT+p),json=p=>JSON.parse(read(p))
const digest=(a,alg='sha256')=>createHash(alg).update(a).digest('hex')
const blob=a=>digest(Buffer.concat([Buffer.from('blob '+a.length+'\0'),a]),'sha1')
export const PINS={main:'fce06b5ee4522d556b468026ed78125b9e601ba9',previous:'5e9fb37c5fe508794fadf6472920b240d8917d76',previousTree:'46131525d3af1d3da751f77f5d22ec0635196150',previousBase:'aff385f712aec0576b5fab0fab454a1b28b1c3d3',g44:'a74231d8d1eebb1c39da29f957e658e78ed2d40c'}
export function bindReuseSources(){
 const p=PINS;assert.equal(go('rev-parse',p.previous+'^{tree}'),p.previousTree);assert.equal(go('rev-parse',p.previous+'^'),p.previousBase);git('merge-base','--is-ancestor',p.main,'HEAD')
 const exact=(ref,f)=>{const b=git('show',ref+':'+f);assert.equal(blob(b),go('rev-parse',ref+':'+f));return JSON.parse(b)}
 const paths=go('diff','--name-only',p.previousBase,p.previous).split('\n');assert.equal(paths.length,133)
 const preserved=Object.fromEntries(paths.map(f=>{assert(f.startsWith(W));const h=go('rev-parse',p.previous+':'+f);assert.equal(blob(read(f)),h,'G115 archive drift '+f);return [f,h]}))
 const g115=json(W+'wet-detached-result.json'),g114=json(W+'wet-exterior-result.json'),g112=json(W+'wet-dry-result.json'),g44=exact(p.g44,D+'room-lighting-independent-feeder.results.json')
 const current=readWetTerminalSource(),native=json(W+'wet-terminal-result.json');assert.deepEqual(current,native.source,'Fresh native terminal source differs from integrated receipt')
 const south=readWetSouthEntrySources(),model=south.selectedHouse.model,cold=south.underSill.branches.find(v=>v.id==='plant').coordinates
 assert.deepEqual(cold,g115.sameState.retainedCold)
 assert.deepEqual(Object.fromEntries(Object.entries(model.openings).map(([k,a])=>[k,a.filter(q=>q.kind==='window')])),g115.sameState.houseWindows)
 assert.deepEqual(model.gardenFailureBypass.frontApproach.route,g115.sameState.sourceFoldedProtectedRoute)
 const sourceHashes={};for(const [f,h] of Object.entries({...g44.source.sourceHashes,...g44.implementationHashes})){
 const frozen=git('show',p.g44+':'+f);assert.equal(digest(frozen),h);if(existsSync(ROOT+f))assert.equal(digest(read(f)),h,'G44 shared source drift '+f);else assert(f.startsWith(D));sourceHashes[f]={sha256:h,archived:!existsSync(ROOT+f)}
 }
 for(const [f,h] of Object.entries(g44.source.nativeIdentities))assert.equal(blob(read(f)),h,'G44 native source changed '+f)
 const sp='project/str/studies/court-east-haunch-reentry-replay.json',old=exact(p.previous,sp),strReplay=json(sp)
 // Native migration changed the family ledger, not finite phase rows. Verify
 // all current source identities plus the complete phase/geometry projection.
 assert.deepEqual({...strReplay,sources:undefined},{...old,sources:undefined},'STR finite phase/geometry drift')
 for(const [k,v] of Object.entries(strReplay.sources)){const b=read(v.path);assert.equal(blob(b),v.blob,'Current STR source '+v.path);assert.equal(digest(JSON.stringify(JSON.parse(b))),v.projectionSha256);if(k!=='families')assert.deepEqual(v,old.sources[k])}
 const drift={old:old.sources.families,current:strReplay.sources.families,phaseRows:strReplay.checks.length,classification:'scheduler source-family ledger changed; full finite phase and geometry projection identical, not new physical evidence'}
 assert.equal(strReplay.checks.length,74)
 return {g115,g114,g112,g44,strReplay,model,current,south,account:{...p,mainTree:go('rev-parse',p.main+'^{tree}'),preserved,g44Hashes:sourceHashes,sourceTerminalDigest:digest(JSON.stringify(current)),sourceSouth:south.source,strFamilyDrift:drift,unchangedCold:cold,houseWindows:g115.sameState.houseWindows,foldedRoute:model.gardenFailureBypass.frontApproach.route,physicalAcceptance:false}}
}
