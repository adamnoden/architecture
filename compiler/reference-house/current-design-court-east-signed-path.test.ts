import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {sha256SemanticFingerprint as digest} from '../core/identity.js'
import {readCurrentDesignResolution} from './current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from './current-design/structural-steel-precast.js'
import {compileSignedPath,readSignedSource,readSignedGeometry} from '../../project/str/studies/court-east-signed-path.mjs'
const read=(n:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+n,import.meta.url),'utf8'))
test('live /10 compilation independently rebinds the exact compact portal/P1 reactions and gravity ledger',()=>{
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const saved=read('steel-precast-upper-envelope-core.json')
 const live=runSteelPrecastCase(resolved,{...request.comparison,settings:{...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json')}})
 assert.deepEqual(live.source,saved.source)
 const g=live.wholeFloorGravity
 assert.equal(g.status,'computed-boundary-ledger')
 if(g.status!=='computed-boundary-ledger')throw Error('Unresolved native stock')
 assert.equal(digest(g),saved.fullLedgerSemanticSha256)
 const source=readSignedSource(),b=g.beamTransfers.find(x=>x.id==='portal-court'),p=g.envelopeFloorProductDemands?.find(x=>x.id==='east-gallery-north/P1')
 assert.ok(b&&p)
 const {loads,originIds,...beam}=b,{envelopePieceIds,...panel}=p
 assert.deepEqual({...beam,sourceLoadCount:loads.length,sourceOriginCount:originIds.length,loadsSemanticSha256:digest(loads)},source.beam)
 assert.deepEqual({...panel,envelopeCellCount:envelopePieceIds.length,envelopeCellIdsSemanticSha256:digest(envelopePieceIds)},source.p1)
 assert.equal(digest({origins:g.origins,terminalCuts:g.terminalCuts,audit:g.audit}),source.joined.source.nativeGravityIdentity)
 const proof=compileSignedPath(source,readSignedGeometry())
 assert.ok(proof.gravity.sourceLedgerResidual.every(v=>Math.abs(v)<1e-8))
 assert.equal(proof.structuralAcceptance,false)
})
