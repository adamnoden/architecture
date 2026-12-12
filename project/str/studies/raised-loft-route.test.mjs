import test from 'node:test'
import assert from 'node:assert/strict'
import 'tsx/esm'
const { deriveNorthRoofFit }=await import('./north-roof-fit.ts')
const { raisedRoute,loftTrial }=await import('./raised-loft-route.ts')
const { ringRoofHeight }=await import('../../../compiler/reference-house/georgian/roof-surfaces.ts')

const b=await deriveNorthRoofFit()
const trial=(edit={},lift=1250)=>raisedRoute(b,lift,{...loftTrial,...edit})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
const d3=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const s=trial()

test('first reject the linked south header, sash, bridge and apron clashes',()=>{
  const {c}=s
  assert.deepEqual([c.header,c.mid,c.shift,c.y],[4637.5,7257.5,405,4837.5])
  assert.deepEqual(s.aperture,[429.5,4837.5,2817.5,8755.5])
  near(c.headerGap,62.7)
  near(c.tiltPenetration,258.07321084)
  near(c.firstContactDeg,4.41574391)
  assert.deepEqual([c.guardGap,c.revealGap],[10,9.5])
  near(c.bridgeAbove,75.85918366)
  near(c.bridgeBelow,180)
  assert.throws(()=>trial({headerOffset:100}),/Header projects/)
  assert.throws(()=>trial({revealEnd:422}),/Reveal/)
  assert.throws(()=>trial({mechanism:'tilt',wellWrap:false}),/Tilt/)
  assert.throws(()=>trial({bridgeBottom:4550}),/bridge/)
  assert.throws(()=>trial({bridgeBottom:4250}),/bridge/)
  assert.throws(()=>trial({loftFloor:700}),/Deck edge/)
  assert.throws(()=>trial({extraLip:41}),/Deck edge/)
  assert.throws(()=>trial({apron:160}),/Deck edge/)
  assert.throws(()=>trial({going:300}),/Landing/)
})

test('track both handlers, opposed grips, treads and all yaw intermediates',()=>{
  let previous,turns=0,peak=0
  const q=loftTrial, {roof}=s.profile
  for(let i=0;i<s.path.length-1;i++){
    const start=s.pose(i,0),end=s.pose(i,1)
    if (Math.abs(start.d-end.d)>1e-8) ++turns
    for(let k=0;k<=200;k++) {
      const p=s.pose(i,k/200),a=p.d*Math.PI/180
      const [u,v]=p.handlers
      if (!k && previous) for(let j=0;j<2;j++){
        near(d3(previous.handlers[j].centre,p.handlers[j].centre),0)
        for (let n=0;n<2;n++) for (const part of ['hands','shoulders'])
          near(d3(previous.handlers[j][part][n],p.handlers[j][part][n]),0)
      }
      assert.ok(d3(u.centre,v.centre)>=730-1e-7)
      for(const h of p.handlers){
        const [x,y]=h.centre
        assert.ok(h.floor.pitch>=h.floor.tread && h.floor.pitch-h.floor.tread<=190)
        // Independent plan check against the complete well rectangle,
        // including wrapped rail terminals and the 10 mm allowance.
        const clearance=Math.hypot(Math.max(0,1513.5-x,x-1733.5),Math.max(0,4727.5-y,y-7242.5))
        assert.ok(clearance>=300)
        assert.ok(ringRoofHeight(roof,x,y)-roof.buildDepth>h.floor.pitch+q.bodyHeight)
        for(const [j,hand] of h.hands.entries()){
          const shoulder=h.shoulders[j]
          const reach=d3(hand,shoulder)
          peak=Math.max(peak,reach)
          assert.ok(reach<=q.reach)
          near(Math.abs((hand[0]-p.x)*Math.sin(a)+(hand[1]-p.y)*Math.cos(a)),50)
          near(Math.abs((hand[0]-p.x)*Math.cos(a)-(hand[1]-p.y)*Math.sin(a)),200)
          near(hand[2]-p.z,780)
          assert.ok(hand[2]-h.floor.tread<=s.gripRange[1]+1e-7)
        }
      }
      for (const dx of [-385,385]) for (const dy of [-50,50]) {
        const x=p.x+dx*Math.cos(a)+dy*Math.sin(a),y=p.y-dx*Math.sin(a)+dy*Math.cos(a)
        assert.ok(ringRoofHeight(roof,x,y)-roof.buildDepth>p.z+2050+20)
        assert.ok(x<1513.5||x>1733.5||y<4727.5||y>7242.5)
      }
      previous=p
    }
  }
  assert.equal(turns,8)
  assert.ok(peak>580)
  near(s.reachNeed,593.56970947)
  near(s.fixtureReach,612.5)
  assert.throws(()=>trial({wellWrap:false}),/Team/)
  assert.throws(()=>trial({reach:600}),/Holder reach/)
  assert.throws(()=>trial({bodyRadius:315}),/Team/)
  assert.throws(()=>trial({going:NaN}),/Invalid/)
})

test('both sequential retreat routes clear the occupied holder, guarded bay and connected tongue',()=>{
  assert.deepEqual(s.bay,[1450,1425,4650,2875])
  assert.deepEqual(s.tongue,[1717.5,2875,2817.5,4837.5])
  assert.equal(s.guards.length,7)
  assert.equal(s.handoff,1455)
  assert.equal(s.margin.retreat,17.5)
  const t=s.pose(s.path.length-2,1)
  assert.deepEqual([t.x,t.y,t.z],[3540,2150,7250])
  near(s.fixture.loadN,271.737)
  for(const [i,route] of s.retreatRoutes.entries()) {
    near(d3(route[0],t.handlers[1-i].centre),0)
    const [x,y]=route[0]
    assert.equal(Math.abs(y-2150)-s.fixture.depth/2-300-10,17.5)
    assert.ok(route[1][0]+300+10< x-s.fixture.width/2)
    assert.ok(route[2][0]-310>s.tongue[0] && route[2][0]+310<s.tongue[2])
  }
  assert.throws(()=>trial({holderDepth:190}),/Team/)
  assert.throws(()=>trial({bayDepth:1300,baySouth:1450}),/Team/)
  assert.throws(()=>trial({tongueGap:1}),/seam/)
  assert.throws(()=>trial({guard:0}),/guard/)
})

test('additional lift does not repair the rail-edge loss or the held drainage cases',()=>{
  const higher=trial({},1302)
  near(s.heightMargin,56.3246998)
  near(higher.heightMargin,108.3246998)
  near(s.freeRail,-71.19293461)
  near(higher.freeRail,-19.19293461)
  assert.equal(s.minFreeLift,1322)
  assert.equal(b.seat.primaryDepth,200)
  assert.equal(b.normal,620.7)
  assert.deepEqual(s.head,b.alternateHeads[1])
  for (const r of [s,higher]) {
    assert.equal(r.profile.pitchDeg,50)
    assert.ok(r.profile.secondaryOverCrest>0 && r.profile.toolGap>0)
    assert.equal(r.structureAccepted,false)
    assert.equal(r.physicalHandlingProved,false)
    assert.equal(r.adopted,false)
  }
  near(higher.head.additionalKn,192.29672)
  near(higher.profile.primary-s.profile.primary,52)
  near(higher.profile.secondary-s.profile.secondary,52)
  const {water}=b
  near(water.duty,3.60375)
  near(water.longBackup,4.43895)
  near(water.service.ground.normal.nominalClean40,4.8599005)
  near(water.long.halfObstructedReserve,-12.46197869)
  near(water.service.ground.failedBasket.firstSideOvertopping,-180.1775)
  assert.ok(water.service.ground.concentrated.uniformHigh<water.duty && b.maxX<b.minX)
})
