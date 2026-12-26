import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drawJoinedBase} from './court-east-joined-base-section.mjs'
const path=name=>new URL('court-east-'+name,import.meta.url)
const read=name=>JSON.parse(readFileSync(path(name),'utf8'))
test('joined A3 plate is an exact deterministic projection of the three current receipts',()=>{
 const joined=read('joined-base-replay.json'),restraint=read('restraint-replay.json'),mechanical=read('mechanical-replay.json')
 const svg=drawJoinedBase(joined,restraint,mechanical)
 assert.equal(svg,readFileSync(path('joined-base-section.svg'),'utf8'))
 assert.match(svg,/width="420mm" height="297mm"/)
 assert.ok(svg.includes(joined.source.basis.caseDigest.slice(0,12)))
 assert.match(svg,/652\.5 main arm/)
 assert.match(svg,/105×42\.5 \/ 40×120/)
 assert.match(svg,/South seat resultant outside kern/)
 assert.match(svg,/32 sq neck \/ 56 sq flange/)
 assert.match(svg,/1 each shop insertion clearance/)
 assert.match(svg,/90×130 plate/)
 assert.match(svg,/80×110 formed duct/)
 assert.match(svg,/55×60 lower neck/)
 assert.match(svg,/110 shaft above/)
 assert.match(svg,/Old 130 \/ 110 clash/)
 assert.match(svg,/3\.733 bar spare \(20\)/)
 assert.match(svg,/Rod 5 \/ -5 \(10\/20\)/)
 assert.match(svg,/Opp\.20 deficit 1\.267/)
 assert.match(svg,/75 ligament/)
 assert.match(svg,/62\.4 gap to flange; 12\.4 after setting/)
 assert.match(svg,/230 beam \/ 350 cap below cut/)
 assert.match(svg,/311\.483 east sweep incl nut/)
 assert.match(svg,/22\.311 aperture tilt reserve/)
 assert.match(svg,/5 pivot\/stub gap after setting/)
 assert.doesNotMatch(svg,/\$\{/)
})
test('drawing refuses stale mechanical / joined / restraint identities',()=>{
 const j=read('joined-base-replay.json'),r=read('restraint-replay.json'),m=read('mechanical-replay.json')
 for(const [key,wrong] of [['source','priorRevision'],['source','joinedInputIdentity']]){
  const edited=structuredClone(m)
  edited[key][wrong]='0'.repeat(64)
  assert.throws(()=>drawJoinedBase(j,r,edited),/Unbound/)
 }
 const altered=structuredClone(j);altered.source.basis.caseDigest='0'.repeat(64)
 assert.throws(()=>drawJoinedBase(altered,r,m),/Unbound/)
})
