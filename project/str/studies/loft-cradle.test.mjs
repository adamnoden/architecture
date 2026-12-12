import assert from 'node:assert/strict'
import test from 'node:test'
import 'tsx/esm'
const { deriveNorthRoofFit }=await import('./north-roof-fit.ts')
const { raisedRoute, loftTrial }=await import('./raised-loft-route.ts')
const { fixedCradle, fixedTrial }=await import('./loft-cradle.ts')

const b=await deriveNorthRoofFit()
const q=fixedTrial, a=loftTrial
const make=(edit={})=>fixedCradle(b,{...q,...edit})
const r=make()
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,`${x} versus ${y}`)
const distance=(x,y)=>Math.hypot(...x.map((p,i)=>p-y[i]))
const outside=([x,y],[u,v,,j,k])=>Math.hypot(Math.max(0,u-x,x-j),Math.max(0,v-y,y-k))

test('preserve the existing first guards and reject the old grille release and missing solids',()=>{
  assert.deepEqual(r.route.c.firstGuards[0].rect,[2817.5,4837.5,2867.5,8755.5])
  assert.deepEqual(r.route.c.firstGuards.at(-1).rect,[2747.5,4517.5,2867.5,4557.5])
  for(const drop of [false,true]){
    const guard=structuredClone(b.stairSource.guard)
    if(drop) delete guard.firstFloorGuards
    else guard.firstFloorGuards.at(-1)[1]=[2043,4030,120,40]
    assert.throws(()=>fixedCradle({...b,stairSource:{...b.stairSource,guard}}),/guards/)
  }
  assert.equal(r.route.c.releaseIntrusion,40.5)
  assert.equal(r.route.c.belowLanding,90)
  for(const field of ['loftFloor','bridgeDepth','apron'])
    assert.throws(()=>raisedRoute(b,1250,{...a,[field]:0}),/Invalid route/)
})

test('reach the fixed guides only after both workers turn, keep four grips through insertion and seat before withdrawing',()=>{
  const join=r.route.pose(r.entry-1,1)
  let last=join
  for(let i=0;i<r.path.length-1;i++) for(let k=0;k<=200;k++){
    const p=r.pose(i,k/200)
    const {x,y,z}=p
    if(!k) close(distance([last.x,last.y,last.z],[x,y,z]),0)
    for(const [n,h] of p.handlers.entries()){
      if(!k) close(distance(last.handlers[n].centre,h.centre),0)
      for(const part of r.parts) assert.ok(outside(h.centre,part.box)>=a.bodyRadius+q.partLoss+q.placement)
      for(const [j,hand] of h.hands.entries()){
        const shoulder=h.shoulders[j]
        if(!k) close(distance(last.handlers[n].hands[j],hand),0)
        assert.ok(distance(shoulder,hand)<=a.reach)
        if (i<5) close(distance(hand,[x,y,z+a.gripAboveBase]),Math.hypot(200,50))
        else {
          close(z,b.deck+q.plate)
          assert.ok((hand[1]-y)*(n===0?-1:1)>=50)
        }
        for(let l=0;l<=4;l++){
          const [xx,yy,zz]=hand.map((v,k)=>v+(shoulder[k]-v)*l/4)
          for(const {box} of r.parts){
            const vertical=Math.max(0,b.deck+box[2]-zz,zz-b.deck-box[5])
            assert.ok(Math.hypot(outside([xx,yy],box),vertical)>q.handRadius+a.verticalError)
          }
        }
      }
    }
    last=p
  }
  for(const fraction of [0,0.5,1]){
    const {hands,bed}=r.handoff(fraction)
    const cuts=[...hands,bed]
    close(cuts.reduce((sum,h)=>sum+h.n,0),27.7*9.81)
    for(const axis of ['x','y']) close(cuts.reduce((sum,h)=>sum+h.n*(h[axis]-bed[axis]),0),0)
    if(fraction===1) assert.ok(hands.every(h=>h.n===0))
  }
  assert.throws(()=>r.handoff(1.1))
  close(r.margins.throat,6.64218768)
  close(r.reach,578.12195945)
  assert.throws(()=>make({skewDeg:2}),/Fixed part/)
  assert.throws(()=>make({upper:1300}),/Fixed part/)
  assert.throws(()=>make({offset:390}),/Fixed part/)
  assert.throws(()=>make({low:820}),/Fixed part/)
  assert.throws(()=>make({post:0}),/Missing/)
})

test('gravity must restore the panel before an operator is touched, and the lateral probe has separate force and moment balance',()=>{
  assert.ok(r.lowOnly.topEdge>q.offset-a.bodyRadius && r.lowOnly.restoringNmm<0)
  close(r.topBound,87.51163234)
  close(r.bodyGap,12.48836766)
  for (const s of r.rolls){
    const t=s.angle*Math.PI/180
    close(100*Math.cos(t)+s.height*Math.tan(t),s.width)
    close(s.upper-s.lower,q.pushN)
    close(s.upper*s.height-s.lower*s.opposite-q.pushN*s.rise,s.lever*27.7*9.81)
    assert.ok(s.angle<s.freeLeanDeg && s.restoringNmm>0)
  }
  close(r.balanceAt(0,1025),5084.7993819)
  assert.ok(r.balanceAt(18,1025)>0 && r.balanceAt(20,1025)<0)
  assert.ok(r.balanceAt(0,1638)>0 && r.balanceAt(0,1639)<0)
  close(r.stockKg,31.8695)
  close(r.floorN,584.376795)
  close(r.overturnMargin,20.24918487)
  close(r.frictionNeed,30/(27.7*9.81))
  assert.throws(()=>make({outrigger:900}),/polygon/)
  assert.throws(()=>make({pushN:35}),/polygon/)
  assert.ok(!r.fixedToHouse && !r.releaseProved && !r.handlingProved && !r.strengthAccepted)
})

test('each retreat starts at the released face and reaches a distinct ground position',()=>{
  const released=r.pose(5,1)
  const waiting=[released.handlers[0].centre,[2060,4137.5]]
  for(const [i,route] of r.retreats.entries()){
    let prev=[...released.handlers[1-i].centre,b.deck]
    for(let j=0;j<route.count;j++) for(let k=0;k<=100;k++){
      const p=route.at(j,k/100)
      if(!k) close(distance(prev,p),0)
      const xy=p.slice(0,2)
      if(p[2]+2000>=b.deck){
        for(const part of r.parts) assert.ok(outside(xy,part.box)>310)
      }
      if (Math.abs(p[2]-(i===0?b.deck:0))<2000) assert.ok(distance(xy,waiting[i])>610)
      if (p[2]>1800 && p[2]<4900) {
        for(const {rect:[u,v,j,k]} of r.route.c.firstGuards) assert.ok(outside(xy,[u,v,0,j,k])>=310)
      }
      prev=p
    }
    assert.deepEqual(prev,i===0?[2060,4137.5,0]:[1021.5,4137.5,0])
  }
})

test('interval enclosures reject an intermediate yaw strike, a release trap and a local overhead lip',async()=>{
  const {sweepRoute}=await import('./loft-sweeps.ts')
  const proof=sweepRoute(b,r)
  assert.equal(proof.solidCount,81)
  assert.equal(proof.checked,5616)
  assert.equal(proof.yaws,8)
  assert.equal(proof.carryIntervals,776)
  close(proof.minRoof,56.32469980)
  const yaw=[1650,8395,3250,1660,8405,3350]
  const gap=t=>Math.min(...r.route.pose(3,t).handlers.map(h=>outside(h.centre,yaw)))
  assert.ok(gap(0)>300 && gap(1)>300 && gap(.5)<300)
  const fail=box=>assert.throws(()=>sweepRoute(b,r,[{id:'inserted',box}]),/intersects inserted/)
  fail(yaw)
  fail([3330,2225,8070,3350,2235,8090])
  fail([2220,2960,9200,2230,2970,9250])
})

test('unknown low obstructions block regardless of name and missing solids cannot pass by omission',async()=>{
  const {sweepRoute}=await import('./loft-sweeps.ts')
  for (const id of ['foreign','guard','bay','stand sole']){
    for (const box of [[2200,3250,7250,2250,3300,7390],[2045,4125,0,2075,4150,100]]) {
      assert.throws(()=>sweepRoute(b,r,[{id,box}]),/leg barrier/)
    }
  }
  assert.throws(()=>sweepRoute(b,r,[{id:'nan',box:[0,0,0,1,1,NaN]}]),/Invalid foreign/)
  assert.throws(()=>sweepRoute(b,{...r,parts:r.parts.filter(p=>p.id!=='high 1')}),/inventory/)
  assert.throws(()=>sweepRoute(b,{...r,route:{...r.route,guards:r.route.guards.slice(1)}}),/inventory/)
  assert.throws(()=>sweepRoute(b,{...r,parts:[...r.parts.slice(0,-1),r.parts[0]]}),/inventory/)
})
