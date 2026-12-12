import assert from 'node:assert/strict'
import test from 'node:test'
import 'tsx/esm'
const { prepareCurrentDesignCompile } = await import('../../../compiler/reference-house/current-design/compile.ts')
const { readGeorgianDesignSnapshot } = await import('../../../compiler/reference-house/current-design/georgian-source.ts')
const { checkBoxTerritory, closedBoxHeads, boxTrial } = await import('./closed-box-heads.ts')

const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
const settings = { ...q.comparison.settings, serviceSpineSupport: 'masonry-ns-east-split' }
const split = await c.steelPrecastCase({ ...q.comparison, settings })

test('reject opening, end and steel collisions over the entire independently translated bed', () => {
  const fit = (edit) => checkBoxTerritory(split,{ ...boxTrial,...edit })
  assert.throws(()=>fit({ archBed: 140,bearingAxis:3700 }),/opening/)
  assert.throws(()=>fit({ bedInset: 1 }),/opening/)
  assert.throws(()=>fit({ capStart: 9350 }),/past flange/)
  assert.throws(()=>fit({ capStart:9338 }),/past flange/)
  assert.throws(()=>fit({ width:76,doorBed:86,boxAxis:9277.5 }),/Door flange/)
  assert.throws(()=>fit({ width:66,doorBed:84,boxAxis:9277 }),/gap/)
  assert.throws(()=>fit({ bearingAxis:3708 }),/opening/)
  assert.throws(()=>fit({ gauge: NaN }),/Invalid/)
  assert.throws(()=>fit({ plate:45 }),/soffit/)
  const a=fit({})
  assert.deepEqual(a.swept[2],[9341,3651,9649,3769])
  assert.deepEqual(a.beds.map(b=>[b[2]-b[0],b[3]-b[1]]),[[74,300],[74,300],[300,110],[300,110]])
  assert.deepEqual([a.gap,a.lip,a.archLip,a.bedToDoor,a.bedToArch],[27,1,1,1,1])
  assert.deepEqual(a.contactAreas,[16800,33000])
  assert.throws(()=>fit({setting:5}),/flange/)
})

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`)
test('the proposed beds occupy the live pair of walls and avoid other stock', () => {
  assert.deepEqual(split.masonryServiceSpine.geometry.doorYMm,[2750,3650])
  assert.deepEqual(split.transverseCapBoundary.geometry.archXMm,[9650,10925])
  const beam = split.beams.find(b=>b.id==='service-spine-bridge')
  const intruder = { ...beam,id:'another-head' }
  assert.throws(()=>closedBoxHeads({...split,beams:[...split.beams,intruder]}),/adjacent stock/)
  // Geometry must fail before any attempt at equilibrium.
  assert.throws(()=>closedBoxHeads({...split,wholeFloorGravity:null},{...boxTrial,setting:5}),/flange/)
  assert.throws(()=>checkBoxTerritory({...split,section:{}},boxTrial),/geometry/)
  const a=checkBoxTerritory(split,boxTrial)
  near(a.soffit,20.9)
  assert.deepEqual(a.extraStockBedMm,[9,9])
  assert.deepEqual(a.swept,[[9232,2406,9314,2714],[9232,3686,9314,3994],[9341,3651,9649,3769],[10926,3651,11234,3769]])
})

test('preserve all four seam loads, audit stock replacement and retain unresolved transverse couples', async () => {
  const s=closedBoxHeads(split), g=split.wholeFloorGravity
  assert.deepEqual(s.seam.map(l=>l.originId).sort(),
    ['floor/closure-87','floor/closure-88','floor/closure-89','internal-wall/bed3-L-north'])
  const kg = (2*56*8*1600+2*184*8*1600+4*40*184*8)*7850/1e9
  near(s.boxKg,kg)
  const old = 73.1*(1.6+2.3616), stock = kg+73.1*2.3256+(.14*1.6+2.2916*.2546)*.02*7850
  near(s.audit.source.permanentKn-g.audit.source.permanentKn,(stock-old)*.00981)
  near(s.audit.source.variableKn,g.audit.source.variableKn)
  assert.ok(s.audit.maximumAbsoluteResidualKnOrKnm<1e-9)
  const ends = [...s.service.ends,...s.transverse.ends]
  assert.deepEqual(ends.map(e=>e.atXYMm),[[9273,2560],[9273,3840],[9495,3710],[11080,3710]])
  const demand=[[10.11561496,1.01994676],[15.31726891,1.61637876],[25.58616388,5.08952989],[44.87523326,9.17327461]]
  ends.forEach((e,i)=>{
    near(e.permanentKn,demand[i][0])
    near(e.variableKn,demand[i][1])
    near(e.meanGPlusQMpa,(e.permanentKn+e.variableKn)*1000/(300*(i<2?56:110)))
  })
  near(s.service.freeG,0.5274808)
  near(s.service.freeQ,0.01843223)
  near(s.transverse.freeG,-0.91471577)
  near(s.transverse.freeQ,-0.23960483)
  const heavier = await c.steelPrecastCase({...q.comparison,settings:{...settings,imposedLoadKnM2:settings.imposedLoadKnM2+1}})
  const h=closedBoxHeads(heavier)
  assert.ok(h.transverse.ends[1].variableKn>s.transverse.ends[1].variableKn)
  assert.deepEqual(h.stock,s.stock)
  assert.equal(s.capacityAccepted,false)
  assert.equal(s.assemblyProved,false)
  assert.equal(s.restraintProved,false)
})

test('enumerate all 256 absent or signed positions independently at each UC contact edge', () => {
  const { erection } = closedBoxHeads(split)
  const id='plant-intermediate-cap'
  const bodies=split.stability.bodies.filter(b=>b.supportIds.includes(id))
  for (const [i,side] of [-1,1].entries()) {
    const edge = 3710+side*51
    const cases = bodies.map(b=>[0,...b.cases.map(c=>{
      const r=c.reactions.find(l=>l.supportId===id)
      return r.reactionKn*(r.bearingCentreMm-edge)*side
    })])
    const all = cases.reduce((a,b)=>a.flatMap(m=>b.map(n=>m+n)),[0])
    assert.equal(all.length,256)
    const uc=2.3256*73.1*.00981, plate=2.2916*.2546*.02*7850*.00981
    const bare=(Math.max(...all)+side*(3700+side*4-edge)*uc)/1000
    const plated=bare+side*(3700-edge)*plate/1000
    assert.equal(erection.platedCap[i].edge,edge)
    near(erection.bareCap[i].minimumCounterMomentKnm,bare)
    near(erection.platedCap[i].minimumCounterMomentKnm,plated)
    assert.ok(plated>0)
  }
  assert.deepEqual(erection.platedBox.map(c=>c.minimumCounterMomentKnm),[0,0])
})

test('find all panel, closure and wall contacts before the force cut, including foreign objects', () => {
  const s=closedBoxHeads(split), entries=s.contacts.entries, floor=split.precastFloor
  assert.equal(entries.length,23)
  const ids=entries.map(e=>e.originId)
  const hit=([a,b,c,d])=>(a<9370 && c>9230 && b<4000 && d>2400)
    || (a<11661.6 && c>9370 && b<3827.3 && d>3572.7)
  for (const p of [...floor.units,...floor.closures]) assert.equal(ids.includes('floor/'+p.id),hit(p.rect),p.id)
  assert.deepEqual(ids.filter(i=>i.startsWith('internal-wall/')).sort(),
    ['internal-wall/bed3-L-north','internal-wall/bed3-north-main','internal-wall/wet-spine'])
  const edited=closedBoxHeads(split,{...boxTrial,doorInset:11})
  assert.deepEqual(edited.contacts,s.contacts)
  assert.notDeepEqual(edited.service.ends,s.service.ends)
  for (const family of ['units','closures']) {
    const foreign={...floor[family][0],id:'foreign',rect:[9231,2600,9240,2620]}
    assert.throws(()=>closedBoxHeads({...split,precastFloor:{...floor,[family]:[...floor[family],foreign]}}),/foreign/i)
  }
  const copy=split.geometry.upperWalls.find(w=>w.id==='bed3-north-main')
  assert.throws(()=>closedBoxHeads({...split,geometry:{...split.geometry,upperWalls:[...split.geometry.upperWalls,{...copy,id:'foreign'}]}}),/foreign/i)
})

test('either hold the WC fractions or transfer them once, preserving per-origin first moments', () => {
  const h=closedBoxHeads(split), t=closedBoxHeads(split,boxTrial,true)
  assert.deepEqual(h.contacts.wc.map(l=>[l.left,l.right]),[[9230,9295],[9295,9300],[9230,9300]])
  const expect=[[.4017975,.1545375],[.042200625,.0118875],[.90272,0]]
  h.disputed.forEach((l,i)=>{
    near(l.permanentKn,expect[i][0])
    near(l.variableKn,expect[i][1])
    assert.equal(l.status,'unlocated-cut')
  })
  for (const k of ['permanentKn','variableKn']) {
    const sum=rows=>rows.reduce((s,q)=>s+q[k],0)
    near(sum(t.service.ends)-sum(h.service.ends),sum(h.disputed))
    near(t.audit.source[k],h.audit.source[k])
  }
  near(t.service.ends[0].permanentKn,11.37457944)
  near(t.service.ends[1].permanentKn,15.40502256)
  near(t.service.freeG,.51707408)
  near(t.service.freeQ,.01710083)
  assert.ok(t.audit.maximumAbsoluteResidualKnOrKnm<1e-9)
  const shifts=[null,-25,0,25]
  const count=shifts.flatMap(a=>shifts.filter(b=>a===null || b===null || 3690+a<=3710+b)).length
  assert.equal(count,13)
  for (const side of h.erection.platedCap) assert.equal(side.disjointStates,count**2)
  for (const side of h.erection.platedBox) assert.equal(side.disjointStates,64)
})
