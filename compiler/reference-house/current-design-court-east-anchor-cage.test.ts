import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {compileAnchorCage,editAnchorBar,anchorCageSourceIdentity,anchorCageCandidateIdentity} from './structural-court-east-anchor-cage.js'

const read=(n:string)=>JSON.parse(readFileSync(new URL('../../project/str/studies/'+n,import.meta.url),'utf8'))
type Candidate=Parameters<typeof editAnchorBar>[0]
type Source=Parameters<typeof compileAnchorCage>[0]
type Segment=Parameters<typeof editAnchorBar>[1]['segments'][number]
type Replay=ReturnType<typeof compileAnchorCage>
const input:Candidate={...read('court-east-anchor-cage-inputs.json'),layout:read('court-east-anchor-cage-layout.json')}
const saved:Replay=read('court-east-anchor-cage-replay.json')
const source:Source=saved.source
const near=(n:number,w:number,t=1e-6)=>assert.ok(Math.abs(n-w)<=t,`${n} != ${w}`)
const state=(r:Replay,id:string)=>r.previousEvidence.find(p=>p.stage===id)?.state
const edit=(segments:readonly Segment[],base:Candidate,id:string)=>editAnchorBar(base,{schema:'str-court-east-anchor-cage-bar-edit/1',units:'mm',baseRevision:anchorCageCandidateIdentity(base),objectId:id,segments})

test('current source-bound exact 3D cage comparison and rejected controls',()=>{
 const adapter=fileURLToPath(new URL('../../project/str/studies/court-east-anchor-cage.mjs',import.meta.url))
 const live=execFileSync(process.execPath,['--import','tsx',adapter,'--source-identity'],{encoding:'utf8'}).trim()
 assert.equal(live,anchorCageSourceIdentity(source))
 assert.equal(live,input.sourceIdentity)
 const actual=compileAnchorCage(source,input)
 assert.deepEqual(actual,saved)
 const c=actual.checks
 assert.equal(c.barPaths.length,32)
 assert.equal(c.stock.pairs.length,496)
 assert.deepEqual(c.stock.barStockConflicts,[])
 assert.deepEqual(c.stock.barPairConflicts,[])
 assert.deepEqual(c.stock.headBarConflicts,[])
 assert.deepEqual(c.stock.headOtherConflicts,[])
 assert.ok(c.geometry.localGeometryComparison&&c.geometry.selfClearGeometry&&c.geometry.loopGeometry)
 assert.ok(c.barPaths.every(p=>p.c1&&p.sagittaBoundMm<=0.1+1e-10))
 near(Math.min(...c.barPaths.flatMap(p=>p.nonlocalSelfClearanceMm===null?[]:[p.nonlocalSelfClearanceMm])),38.21157786011475)
 near(Math.min(...c.stock.pairs.map(p=>p.adverseClearanceMm)),1.1671277891026008)
 near(c.stock.ductCover40,41.5)
 near(c.anchor.rodFitAfterIndependentSettingMm,2.5)
 near(c.anchor.radialPlayMm,1)
 near(c.anchor.netBearingAreaMm2,90*104-Math.PI*11**2)
 near(c.insertion.occupiedSweepMinAfterOpposingMm,1)
 near(c.insertion.shaftMinAfterOpposingMm,1.75)
 near(Math.min(...c.insertion.rows.map(p=>p.afterIndependentSettingMm)),4)
 assert.equal(c.insertion.installedRenewalProved,false)
 assert.equal(c.closure.actualWeldAndClosureAccepted,false)
 assert.ok(c.cover.allP37AndLocalCover40)
 near(Math.min(...c.cover.rows.filter(p=>p.headId==='P37').flatMap(p=>p.capCoverAfterIndependentFormSettingMm===null?[]:[p.capCoverAfterIndependentFormSettingMm])),40)
 near(Math.min(...c.cover.rows.filter(p=>p.headId==='P37').flatMap(p=>p.extraAdditiveFabrication1SensitivityMm===null?[]:[p.extraAdditiveFabrication1SensitivityMm])),39)
 assert.ok(c.cover.rows.filter(p=>p.headId==='P30').every(p=>!p.cover40Challenge))
 assert.ok(c.controls.straightLocalRejected)
 assert.ok(c.controls.newRadiusWithoutDogleg[0].straightPlateAfterIndependentMm<-4)
 assert.deepEqual(c.controls.old90By130OccupiedSweepClashes,['rear-east'])
 assert.equal(c.controls.previousIndependentFit,false)
 assert.equal(c.controls.oldSoleCoJigDoesNotResolveChordOrDevelopment.actualDevelopmentAccepted,false)
 assert.equal(actual.evidence.structuralAdequacyAccepted,false)
 assert.equal(actual.evidence.signedTieAccepted,false)
 assert.equal(actual.evidence.constructionReady,false)
})

test('authored stable-ID edit: C1 figure-eight nonlocal self-touch fails and invalidates only affected stages',()=>{
 type V=readonly [number,number,number]
 const id='P37-H8-link-0',old=input.layout.bars.find(b=>b.id===id)!
 const q:V=[8070,8050,-1000],p:V=[8010,8050,-1000],r:V=[8130,8050,-1000],left:V=[8040,8050,-1000],right:V=[8100,8050,-1000]
 // Two tangent circles maintain exact C1 even though they revisit the same point at
 // arclength 2*pi*30: actual nonlocal stock overlap, not an adjacent bend.
 const arc=(a:V,b:V,centre:V,sweepRad:number):Segment=>({kind:'arc',a,b,centre,normal:[0,0,1],sweepRad})
 const segments=[arc(q,p,left,Math.PI),arc(p,q,left,Math.PI),arc(q,r,right,-Math.PI),arc(r,q,right,-Math.PI)]
 const edited:Candidate=JSON.parse(JSON.stringify(edit(segments,input,id)))
 assert.notEqual(anchorCageCandidateIdentity(edited),saved.revision)
 assert.equal(edited.sourceIdentity,input.sourceIdentity)
 const replay=compileAnchorCage(source,edited,saved.receipts),path=replay.checks.barPaths.find(p=>p.id===id)!
 assert.ok(path.c1&&path.closed)
 assert.ok(path.nonlocalSelfClearanceMm!==null&&path.nonlocalSelfClearanceMm<=-8)
 assert.equal(replay.checks.geometry.selfClearGeometry,false)
 assert.equal(replay.checks.geometry.localGeometryComparison,false)
 for(const stage of ['bar-paths','finite-stock','cover','first-fix-sweep','closure'])assert.equal(state(replay,stage),'withdrawn',stage)
 for(const stage of ['anchor-module','starter-continuation','rejected-controls','unrelated-gravity','unchanged-upper-web'])assert.equal(state(replay,stage),'retained',stage)
 const reverse=edit(old.segments,edited,id)
 assert.deepEqual(reverse,input)
 assert.equal(anchorCageCandidateIdentity(reverse),saved.revision)
 assert.throws(()=>editAnchorBar(edited,{schema:'str-court-east-anchor-cage-bar-edit/1',units:'mm',baseRevision:saved.revision,objectId:id,segments:old.segments}),/Stale/)
})

test('source obstacle edit demands exact rebind; occupied installation recomputes and unrelated stages survive',()=>{
 const adverse:Source={...source,roomStock:[...source.roomStock,{id:'adverse-occupied-room-stock',rect:[7836,8040,7841,8060]}]}
 assert.throws(()=>compileAnchorCage(adverse,input),/Stale or invalid/)
 const rebind={...input,sourceIdentity:anchorCageSourceIdentity(adverse)}
 const r=compileAnchorCage(adverse,rebind,saved.receipts)
 assert.ok(r.checks.insertion.roomSweepClashes.includes('adverse-occupied-room-stock'))
 assert.ok(r.checks.insertion.shaftRoomClashes.includes('adverse-occupied-room-stock'))
 assert.equal(r.checks.geometry.localGeometryComparison,false)
 for(const stage of ['anchor-module','first-fix-sweep','rejected-controls'])assert.equal(state(r,stage),'withdrawn',stage)
 for(const stage of ['starter-continuation','bar-paths','finite-stock','cover','closure','unrelated-gravity','unchanged-upper-web'])assert.equal(state(r,stage),'retained',stage)
})

test('nonclashing room stock edit still invalidates dependent receipts despite equal result digest',()=>{
 const distance:Source={...source,roomStock:[...source.roomStock,{id:'remote-nonclashing-stock',rect:[9000,9000,9010,9020]}]}
 assert.throws(()=>compileAnchorCage(distance,input),/Stale or invalid/)
 const r=compileAnchorCage(distance,{...input,sourceIdentity:anchorCageSourceIdentity(distance)},saved.receipts)
 assert.ok(r.checks.geometry.localGeometryComparison)
 for(const stage of ['anchor-module','first-fix-sweep','rejected-controls']){
  assert.equal(state(r,stage),'withdrawn',stage)
  const evidence=r.previousEvidence.find(p=>p.stage===stage)!
  assert.equal(evidence.currentResultDigest,evidence.previousResultDigest)
 }
 assert.equal(state(r,'unrelated-gravity'),'retained')
 assert.equal(state(r,'unchanged-upper-web'),'retained')
 // An anisotropic authored setting is not a fixed 20 mm comparator.
 const wider:Candidate={...input,layout:{...input.layout,groups:input.layout.groups.map(g=>g.id===input.layout.anchor.groupId?{...g,settingXYZMm:[11,12,13]}:g)}}
 const w=compileAnchorCage(source,wider,saved.receipts)
 near(w.checks.insertion.occupiedSweepMinAfterOpposingMm,-1)
 near(w.checks.insertion.shaftMinAfterOpposingMm,.75)
 near(w.checks.insertion.ceilingReserveMm,2007)
 assert.ok(w.checks.insertion.roomSweepClashes.includes('rear-east'))
 assert.equal(state(w,'first-fix-sweep'),'withdrawn')
 assert.equal(state(w,'unrelated-gravity'),'retained')

})

test('missing source and unsupported/duplicate/non-finite authored objects fail closed',()=>{
 const missing={...source,heads:source.heads.filter(h=>h.id!=='P37')}
 assert.throws(()=>compileAnchorCage(missing,{...input,sourceIdentity:anchorCageSourceIdentity(missing)}),/Missing known native/)
 const duplicate={...input,layout:{...input.layout,bars:[...input.layout.bars,input.layout.bars[0]]}}
 assert.throws(()=>compileAnchorCage(source,duplicate),/Duplicate setting group or bar/)
 const missingBar={...input,layout:{...input.layout,bars:input.layout.bars.filter(b=>b.id!=='P37-H12-duct-edge-0')}}
 assert.throws(()=>compileAnchorCage(source,missingBar),/Missing or relabelled selected comparison bar role/)
 const noFixture=JSON.parse(JSON.stringify(input));delete noFixture.layout.groups[0].settingMeaning
 assert.throws(()=>compileAnchorCage(source,noFixture),/Unbound independent setting/)
 const nonfinite=JSON.parse(JSON.stringify(input));nonfinite.layout.bars[0].segments[0].a[0]=NaN
 assert.throws(()=>compileAnchorCage(source,nonfinite))
 assert.throws(()=>edit([{kind:'line',a:[0,0,0],b:[0,0,1]}],input,'missing'),/Stale or unsupported/)
})
