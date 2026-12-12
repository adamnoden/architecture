import assert from 'node:assert/strict'
import test from 'node:test'
import 'tsx/esm'
const {prepareCurrentDesignCompile}=await import('../../../compiler/reference-house/current-design/compile.ts')
const {readGeorgianDesignSnapshot}=await import('../../../compiler/reference-house/current-design/georgian-source.ts')
const {twinLines,twinInput,twinTerritory,twinPlacement}=await import('./twin-line-head.ts')
const c=prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q=await c.readSteelPrecastCase()
const settings={...q.comparison.settings,serviceSpineSupport:'masonry-ns-east-split'}
const split=await c.steelPrecastCase({...q.comparison,settings})
const a=twinLines(split),v=a.fit
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`)

test('19 disjoint swept volumes and real full pads, including both doors and concentric rings',()=>{
  assert.equal(v.solids.length,19)
  assert.deepEqual(v.ys,[3600,3800])
  assert.deepEqual(v.xs,[9262.5,9337.5])
  assert.deepEqual(v.doorPads,[[9230,2410,9370,2710],[9230,3690,9370,3990]])
  assert.deepEqual(v.eastPad,[11597.5,3550,11737.5,3850])
  assert.deepEqual([v.z,v.qz,v.rz,v.bz,v.bottom,v.padBase,v.eastBase],[3465,3445,3285,3275,3185,2975,3075])
  assert.deepEqual([v.soffit,v.pierSlack,v.plantDoorGap,v.railSolidGap],[15,36,46,150])
  near(v.plateEdge,2.3)
  near(v.serviceReserve,105.24242243215349)
  const check=(patch)=>twinTerritory(split,{...twinInput,...patch})
  assert.throws(()=>check({setting:6}),/Filler conflict/)
  assert.throws(()=>check({crossOffset:45}),/Door feet/)
  assert.throws(()=>twinTerritory({...split,settings:{...settings,padstoneLengthMm:337}}),/Bed enters opening/)
  assert.throws(()=>check({padDepth:300}),/arch ring/)
  assert.throws(()=>check({separation:208}),/outside plate/)
  assert.throws(()=>check({plate:36}),/Stack too deep/)
  assert.throws(()=>check({slot:28}),/Contact edge/)
  const geometry={...split.geometry,eastArchReceiver:{...split.geometry.eastArchReceiver,allOpeningsYMm:[[3853,5300]]}}
  assert.throws(()=>twinLines({...split,geometry,wholeFloorGravity:null}),/Bed enters opening/)
  const fake={...split.beams.find(m=>m.id==='service-spine-bridge'),id:'foreign'}
  assert.throws(()=>twinLines({...split,beams:[...split.beams,fake]}),/Adjacent steel/)
})

test('intersect all 43 units, closures and upper cores, then partition the three south transfers once',()=>{
  assert.equal(split.precastFloor.units.length,43)
  assert.equal(a.rows.length,25)
  const entries=a.contacts.entries
  assert.equal(entries.length,23)
  assert.equal(entries.filter(p=>p.originId.startsWith('floor/closure')).length,13)
  assert.equal(entries.filter(p=>p.originId.startsWith('internal-wall/')).length,3)
  const ids=['floor/south-east-front/P2','floor/closure-48','internal-wall/bed3-north-main']
  for(const [i,id] of ids.entries()){
    const line=a.contacts.wc.find(l=>l.originId===id)
    assert.equal(line.right-line.left,[65,5,70][i])
    const row=a.rows.find(l=>l.originId===id)
    near(row.permanentKn,[.4017975,.042200625,.90272][i])
    near(row.variableKn,[.1545375,.0118875,0][i])
    for(const key of ['permanentKn','variableKn']){
      const wc=cuts=>cuts.filter(l=>l.receiverId==='wc-north' && l.originId===id)
      const sum=(cuts,weight)=>wc(cuts).reduce((s,l)=>s+l[key]*weight(l),0)
      for(const weight of [()=>1,l=>l.atXYMm[0]/1000,l=>l.atXYMm[1]/1000])
        near(sum(split.wholeFloorGravity.terminalCuts,weight),sum(a.cuts,weight)+row[key]*weight(row))
    }
  }
  const f=split.precastFloor
  for(const key of ['closures','units']){
    const extra={...f[key][0],id:'unowned',rect:[9232,2501,9250,2511],reactions:[]}
    assert.throws(()=>twinLines({...split,precastFloor:{...f,[key]:[...f[key],extra]}}),/foreign plate contact/)
  }
  const upperWalls=split.geometry.upperWalls.filter(w=>w.id!=='wet-spine')
  assert.throws(()=>twinLines({...split,geometry:{...split.geometry,upperWalls}}),/contact inventory/)
  const closures=f.closures.filter(p=>p.id!=='closure-48')
  assert.throws(()=>twinLines({...split,precastFloor:{...f,closures}}),/contact inventory/)
})

test('one full ledger with both first moments, eight physical seats, and pad masses',()=>{
  const g=split.wholeFloorGravity, old=g.origins.filter(l=>['service-spine-bridge','plant-intermediate-bridge',
    'plant-intermediate-cap-west-tail','plant-intermediate-cap-east-tail'].some(id=>l.id==='steel/'+id))
  assert.equal(old.length,4)
  const add=ls=>ls.reduce((s,l)=>s+l.permanentKn,0)
  near(a.audit.source.permanentKn,g.audit.source.permanentKn-add(old)+add(a.steel.origins)+3*.21)
  near(a.audit.source.permanentKn,1144.2525397453635)
  near(a.audit.source.variableKn,g.audit.source.variableKn)
  for(const i of [0,1]) {
    near(a.audit.source.variableFirstMomentsKnm[i],g.audit.source.variableFirstMomentsKnm[i])
    near(a.audit.source.permanentFirstMomentsKnm[i],[7170.914296740517,6992.17962943418][i])
  }
  assert.ok(a.audit.maximumAbsoluteResidualKnOrKnm<1e-9)
  assert.equal(a.audit.perOrigin.length,g.origins.length-4+a.steel.origins.length+3)
  for (const [i,l] of a.loads.entries()) {
    const n=l.permanentKn+l.variableKn
    assert.ok(a.bounds[i][0]>0 && a.bounds[i][0]<=n && n<=a.bounds[i][1])
    near(l.meanMpa,n*1000/(i<4?2000:6000))
  }
  near(a.loads[2].meanMpa,11.119611626998893)
  near(a.together[0].permanentKn,.9929238)
  for(const [i,p] of a.underface.entries()){
    const start=[4,6,2][i]
    const loads=a.loads.slice(start,start+2)
    near(p.service.forceKn,loads.reduce((s,l)=>s+l.permanentKn+l.variableKn,.21)+(i===2?.9929238:0))
    near(p.service.bed.peakPressureMpa,[.5446544650065023,1.4107222033684519,1.157111439193054][i])
    assert.equal(p.factored.bed.resistanceAccepted,false)
    assert.equal(p.factored.bed.contactAreaMm2,42000)
  }
  assert.equal(a.accepted,false)
})

test('same 250 depth, shop-box elastic response only. Both badly partitioned controls fail',async()=>{
  for(const [i,m] of a.members.entries()){
    near(m.service.maximumDeflectionMm,[4.665945574925734,4.334151582838302,1.6462676832891456][i])
    near(m.elasticStressMpa,[184.86269262458,171.513359277945,125.31676545936][i])
    assert.ok(m.deflectionMargin>1 && m.elasticYieldMargin>80)
  }
  const depth=d=>twinLines(split,{...twinInput,railDepth:d,bridgeDepth:250-d}).members
  assert.ok(depth(135).slice(0,2).every(m=>m.deflectionMargin<0))
  assert.ok(depth(140)[0].deflectionMargin<0 && depth(141)[0].deflectionMargin<.01)
  assert.ok(depth(184)[2].deflectionMargin>0 && depth(185)[2].deflectionMargin<0)
  const heavy=twinLines(await c.steelPrecastCase({...q.comparison,settings:{...settings,imposedLoadKnM2:settings.imposedLoadKnM2+1}}))
  near(heavy.audit.source.permanentKn,a.audit.source.permanentKn)
  assert.ok(heavy.members.every((m,i)=>m.elasticStressMpa>a.members[i].elasticStressMpa))
  assert.ok(heavy.audit.maximumAbsoluteResidualKnOrKnm<1e-9)
})

test('absent, aligned and ±25. Distinguish overlapping planks from unconstrained load bounds',()=>{
  const e=twinPlacement(split)
  assert.deepEqual([e.choices,e.disjoint,e.withFixed],[16384,10816,3888])
  near(Math.min(...e.minima),.2716603232610715)
  near(Math.max(...e.maxima),9.42273168635218)
  assert.equal(e.assemblyProved,false)
  assert.equal(e.restraintProved,false)
  const p=e.pieces.find(p=>p.id==='east-south/P1').cases.find(x=>x.d===25)
  const b=e.pieces.find(p=>p.id==='east-plant-bath/P1').cases.find(x=>x.d===-25)
  assert.equal(p.rect[3]-b.rect[1],30)
  const bodies=split.stability.bodies.filter(p=>p.id!=='south-east-front/P2')
  assert.throws(()=>twinPlacement({...split,stability:{...split.stability,bodies}}),/Missing placement body/)
  const changed=structuredClone(split.stability.bodies)
  changed.find(p=>p.id==='east-gallery/P1').cases[2].compressionContacts=false
  assert.throws(()=>twinPlacement({...split,stability:{...split.stability,bodies:changed}}),/Unverified plank contact/)
})

test('unseated rail corners defeat simple compression even with favourable setting and full surviving rectangles',()=>{
  const e=twinPlacement(split)
  assert.deepEqual(e.missing.map(u=>u.adverse.id),['east-south/P1','east-plant-bath/P1','east-south/P2','east-plant-bath/P2'])
  for(const [i,u] of e.missing.entries())
    near(u.adverse.counterMomentKnm,[.611118265407,.43219783021,.612426894577,.439944722664][i])
  // Independent cross product about the outermost W-S to E-N edge,
  // expanded towards the missing E-S corner by the full setting.
  const seat=v.solids.filter(s=>s.id.startsWith('rail-bed'))
  const x=seat[0].swept[2],y=seat[0].swept[1],dx=seat[3].swept[2]-x,dy=seat[3].swept[1]-y
  const distance=(u,v)=>((u-x)*dy-(v-y)*dx)/Math.hypot(dx,dy)
  for(const i of [0,1,3]){
    const [u,v,j,k]=seat[i].swept
    for (const a of [u,j]) for (const b of [v,k]) assert.ok(distance(a,b)<=1e-10)
  }
  const p=e.pieces.find(s=>s.id==='east-south/P2').cases.find(c=>c.d===-25)
  const net=a.steel.rows.filter(l=>l.path==='cap'&&!l.originId.startsWith('twin/bed'))
    .reduce((s,l)=>{
      const t=l.originId.endsWith(' plate')?0:4
      return s+distance(l.atXYMm[0]-t,l.atXYMm[1]+t)*l.permanentKn
    },distance(...p.input.atXYMm)*p.input.permanentKn)
  near(net/1000,e.missing[2].adverse.counterMomentKnm)
})

test('rebuild both contacts from the shifted plank even when old compression and residual flags survive',()=>{
  for (const mutate of [
    (p,c)=>c.contacts.shift(), (p,c)=>c.reactions.shift(), (p,c)=>c.contacts[0].fromMm++,
    (p,c)=>c.contacts[0]=c.contacts[1], (p,c)=>c.reactions[0].supportId=c.reactions[1].supportId,
    (p,c)=>p.selfWeightKn=0, (p,c)=>c.centroidMm=0, (p,c)=>c.reactions[1].reactionKn=.1,
    (p,c)=>{c.reactions[0].reactionKn+=.1;c.reactions[1].reactionKn-=.1}
  ]) {
    const bodies=structuredClone(split.stability.bodies)
    const p=bodies.find(x=>x.id==='east-south/P2')
    mutate(p,p.cases.find(x=>x.shiftMm===-25))
    assert.throws(()=>twinPlacement({...split,stability:{...split.stability,bodies}}),/Stale|Unverified/)
  }
})

test('east-south seat loss still needs a counter-moment with freely placed plank end resultants',()=>{
  const e=twinPlacement(split)
  const W=(11656.6-10575)*(3690-302.5)*3.1e-6
  const minReaction=W*(1971.25-402.5)/(3665-402.5)
  const diagonal=((10575-9354)*200-(3665-3586)*2367.5)/Math.hypot(200,2367.5)/1000
  near(e.missing[2].adverse.relaxedLowerBoundKnm,minReaction*diagonal-.04063369446310121)
  for (const [i,m] of e.missing.entries())
    near(m.adverse.relaxedLowerBoundKnm,[.011844858929,-.127771495491,.090775562104,-.044770670096][i])
})
