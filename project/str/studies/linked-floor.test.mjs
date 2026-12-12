import assert from 'node:assert/strict'
import test from 'node:test'
import 'tsx/esm'
const {readLinkedParent,linkedInput,linkedFloor,checkArrival}=await import('./linked-floor.ts')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`)
const sum=(a,f)=>a.reduce((s,l)=>s+f(l),0)
const area=([a,b,c,d])=>(c-a)*(d-b)
const parent=await readLinkedParent()
const f=linkedFloor(parent),a=f.twin,cut=f.cut
const trial=patch=>linkedFloor(parent,{...linkedInput,...patch})

test('first falsifier. The uncut /10 split arrival misses all three bearings',()=>{
  assert.equal(parent.source.caseDigest,linkedInput.parentCase)
  const original=checkArrival(parent.units,parent.header.a[1],cut.width,100)
  assert.deepEqual(original.map(r=>r.end),[4322.5,4322.5,4322.5])
  near(cut.originalGap,187.7)
  assert.throws(()=>checkArrival(parent.units,cut.axis,cut.width,100),/signed bearing -187/)
  for(const p of original)near(p.centre,4263.85)
  assert.deepEqual([cut.axis,cut.nose,cut.turn,cut.mid,cut.edge,cut.handoff],[4637.5,4837.5,7132.5,7257.5,4787.5,1455])
  for(const [i,p] of f.arrival.entries()){
    near(p.end,4627.5)
    near(p.length,117.3)
    near(p.centre,4568.85)
    near(f.allowance[i].minBearing,82.3)
    near(f.allowance[i].intrusionIfLate,15)
  }
  assert.ok(f.unresolved.latePlank)
  const stale=structuredClone(f.layout.units)
  stale.find(x=>x.id==='west-arrival/P3').reactions[1].bearingCentreMm-=305
  assert.throws(()=>checkArrival(stale,cut.axis,cut.width,100))
})

test('repartition the native coverage and physical stem under one counted apron',()=>{
  const {layout:l,edge:e}=f
  assert.equal(f.source.revision,'43959a076b9b3a5e9c6b12acdb1dcb57679dba0bfde7c0c28336e6778430323f')
  assert.deepEqual([l.units.length,l.closures.length],[42,94])
  assert.deepEqual(e.gap.rect,[429.5,4764.8,1723.5,4837.5])
  near(e.gap.areaM2,.0940738)
  near(l.coverage.referenceDomainAreaM2,101.6322)
  assert.ok(l.coverage.geometricAllocationComplete && !l.coverage.areasM2.unallocated)
  assert.ok(!l.closures.some(p=>p.id===e.old.id))
  const [wing,stem,top]=e.additions
  assert.deepEqual([stem.low,stem.high,top.low,top.high],[3470,3760,3760,3800])
  near(area(e.old.rect)+area(e.gap.rect),area(wing.rect)+area(top.rect))
  near(stem.concreteVolumeM3,1.294*.15*.29)
  near(top.concreteVolumeM3,1.294*.20*.04)
  near(stem.variableKn,0)
  near(top.variableKn,1.294*.20*2)
  near(e.service.total,1.294*(.15*.29*25+.20*(.04*25+2.1+2)))
  near(e.service.torqueKnm,stem.permanentKn*.075+(top.permanentKn+top.variableKn)*.1)
  assert.ok(e.service.contact.contactAreaMm2<e.service.loadedArea)
  near(e.adverse.peakPressureMpa,.04652263059)
  assert.ok(!e.adverse.resistanceAccepted)
  for(const c of e.additions)assert.ok(f.header.originIds.includes('floor/'+c.id))
  near(f.header.permanent.totalKn,26.517677208899432)
  near(f.header.variable.totalKn,8.39801327)
  near(l.gravity.floorLayerPermanentKn,495.303229776)
  near(l.gravity.floorLayerVariableKn,188.39546112)
  assert.deepEqual([cut.first,cut.deck,f.section.plankEndTopMm,f.section.plankEndBottomMm],[3800,7250,3670,3470])
  assert.deepEqual([a.fit.z,a.fit.qz,a.fit.rz,a.fit.bz,a.fit.bottom,a.fit.padBase,a.fit.eastBase,a.fit.soffit],
    [3460,3440,3280,3270,3180,2970,3070,10])
})

test('49 disjoint east footprints, shared junction and indirect court entries replace centroid selection',()=>{
  const {inside,pad,wallProjection}=a.partition
  const plate=inside.filter(x=>x.path==='plate')
  assert.deepEqual([inside.length,plate.length,pad.length],[49,12,37])
  near(sum(inside,p=>area(p.rect)),22400)
  near(sum(inside,p=>p.permanentKn),1.52768)
  near(sum(plate,p=>p.permanentKn),.500987652)
  near(sum(pad,p=>p.permanentKn),1.026692348)
  near(wallProjection.permanentKn,.8385562)
  near(a.together[0].permanentKn,.9929238)
  near(area(wallProjection.rect)+75.9*140+22400,42000)
  const stock=f.existingEnvelope.walls.find(x=>x.id==='outer-east')
  const bad=stock.pieces.filter(p=>p.atXYMm[1]>=3550 && p.atXYMm[1]<=3850)
  assert.equal(bad.length,42)
  near(sum(bad,l=>l.permanentKn),1.3109404)
  for(const i of [0,1])near(sum(inside,l=>l.permanentKn*(l.atXYMm[i]-[11667.5,3700][i])),0)
  for(const b of inside){
    const src=stock.pieces.find(x=>x.id===b.pieceId)
    const parts=a.partition.fragments.filter(x=>x.pieceId===b.pieceId)
    for(const weight of [()=>1,p=>p.atXYMm[0]/1000,p=>p.atXYMm[1]/1000])
      near(sum(parts,p=>p.permanentKn*weight(p)),src.permanentKn*weight(src))
  }
  assert.equal(a.indirect.length,8)
  assert.equal(a.indirect.filter(x=>x.partId==='south-east-gallery/P1').length,6)
  for(const p of a.indirect){
    const unit=[...f.layout.units,...f.layout.closures].find(z=>z.id===p.partId)
    const [west,east]=unit.reactions.map(r=>r.bearingCentreMm)
    near(p.transfer.permanentKn,p.permanentKn*(p.atXYMm[0]-west)/(east-west))
  }
  near(sum(a.indirect,p=>p.transfer.permanentKn),.141033978671)
  assert.equal(a.contacts.entries.length,23)
  assert.deepEqual(a.contacts.wc.map(p=>p.right-p.left),[65,5,70])
  const east=a.loads.slice(2,4)
  near(a.underface[2].service.forceKn,sum(east,x=>x.permanentKn+x.variableKn)+.21+.9929238+1.026692348)
  near(a.underface[2].service.bed.peakPressureMpa,1.212694058621)
  assert.equal(a.accepted,false)
})

function checkLedger(twin){
  const {origins,cuts,couples}=twin
  assert.equal(origins.length,226)
  assert.equal(new Set(origins.map(p=>p.id)).size,origins.length)
  for(const key of ['permanent','variable']){
    const f=p=>p[key+'Kn']
    for(const item of origins){
      const out=cuts.filter(p=>p.originId===item.id), required=couples.filter(p=>p.originId===item.id)
      near(sum(out,f),f(item))
      for(const n of [0,1]){
        const m=p=>p.atXYMm[n]*f(p)/1000
        near(sum(out,m)+sum(required,p=>p[key+'FirstMomentsKnm'][n]),m(item))
      }
    }
  }
}

test('all origins with signed obligations, conditional reactions and the actual unseated failure',()=>{
  checkLedger(a)
  near(a.audit.source.permanentKn,1565.1925003551455)
  near(a.audit.source.variableKn,218.08199112)
  near(a.audit.source.permanentFirstMomentsKnm[0],9672.190127446915)
  near(a.audit.source.permanentFirstMomentsKnm[1],9554.471501458596)
  assert.equal(f.placement.disjoint,10816)
  near(f.placement.missing[2].adverse.relaxedLowerBoundKnm,.090775562104)
  assert.equal(f.accepted,false)
})

test('260 going propagates into actual bodies, bearing, coverage, header and terminal actions',()=>{
  const h=trial({going:260})
  assert.notEqual(h.source.revision,f.source.revision)
  assert.deepEqual([h.cut.nose,h.cut.axis,h.cut.handoff],[4792.5,4592.5,1410])
  for(const p of h.arrival)near(p.end,4582.5)
  near(h.edge.gap.rect[1],4719.8)
  near(h.layout.coverage.referenceDomainAreaM2,f.layout.coverage.referenceDomainAreaM2-.045*2.4)
  near(h.header.permanent.totalKn,26.388292958657)
  near(h.twin.audit.source.permanentKn,1565.24484304985)
  near(h.twin.audit.source.variableKn,218.14963062)
  checkLedger(h.twin)
})

test('reject stale inputs, shifted header through the floor edge, short landing or deck through the wall',()=>{
  for(const bad of [{parentCase:'old'},{going:'255'},{going:NaN},{apron:0},{apron:160},{headerOffset:100},
      {going:300},{loftDepth:700},{setback:65},{unknown:true}])
    assert.throws(()=>trial(bad))
  const stale=structuredClone(parent)
  stale.geometry.stair.bearingAxesYMm[0]+=305
  assert.throws(()=>linkedFloor(stale),/Changed occupied parent/)
  const bad=structuredClone(parent)
  bad.settings.camberReserveMm=20
  assert.throws(()=>linkedFloor(bad),/Stale parent settings/)
})

test('exclude intersecting steel at the joint axes from full-width bearing credit',()=>{
  const {parts:[west,centre,east],top,bottom}=f.zones
  near(west.to-west.from,50.9)
  near(east.to-east.from,73.65)
  near(centre.to-centre.from,2479.55)
  near(top,3460)
  near(bottom,3205.9)
  const width=(p,id)=>sum(p.floor.filter(l=>l.originId==='floor/west-arrival/'+id),x=>x.to-x.from)
  near(width(west,'P1'),45.9)
  near(width(east,'P3'),15)
  assert.equal(f.zones.jointAccepted,false)
})

test('section carries the spanning bridge and seated shim separately. Roof controls stay labelled',()=>{
  const {section:s,vertical:v,headerTorque:h}=f
  for(const key of ['deepestSteelBottomMm','requiredOrdinaryFloorZoneMm','ordinaryMarginMm'])
    assert.ok(!Object.hasOwn(s,key))
  assert.deepEqual([s.bridgeBottomMm,s.bridgeZoneMm,s.bridgeMarginMm,s.doorSeatUndersideMm],[3180,690,10,3170])
  assert.ok(!Object.hasOwn(v,'eavesMm') && !Object.hasOwn(v,'ridgeMm'))
  near(v.controlEavesMm,7450)
  near(v.controlRidgeMm,8440.903773579372)
  near(h.permanentKnm+h.variableKnm,-.619334453)
  assert.equal(h.resistanceAccepted,false)
})
