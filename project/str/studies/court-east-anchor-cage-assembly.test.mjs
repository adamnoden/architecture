import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'

const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url)))
const L=read('./court-east-anchor-cage-layout.json')
const R=read('./court-east-restraint-replay.json').checks.receiver
const stock=read('./court-east-anchor-cage-replay.json').source.roomStock
const A=L.anchor, ring=L.ring, cage=L.bars.filter(b=>b.headId==='P37'), rel=Math.sqrt(3)
const box=b=>{const p=b.segments.flatMap(s=>[s.a,s.b]);return [0,1,2].flatMap(i=>[Math.min(...p.map(q=>q[i])),Math.max(...p.map(q=>q[i]))])}
const H22=cage.filter(b=>b.kind==='starter'), capLoops=cage.filter(b=>b.id.startsWith('P37-H12-cap-')), ductLoops=cage.filter(b=>b.id.startsWith('P37-H12-duct-edge-'))

test('preclosed broad rings admit vertical H22 shanks but south-half late assembly is blocked',()=>{
 let min=Infinity
 for(const loop of capLoops){
  const [xmin,xmax,ymin,ymax,zmin,zmax]=box(loop);assert.equal(zmin,zmax)
  // Each shank incl. monotonic +X offset remains on the straight portions,
  // outside both rounded-corner sweeps; heads finish above these loops.
  for(const b of H22){
   const [x0,x1,y0,y1]=box(b)
   assert.ok(x0>xmin+36&&x1<xmax-36&&y0===y1)
   min=Math.min(min,Math.abs(y0-ymin),Math.abs(y0-ymax))
   assert.ok(ring.barHeads.find(h=>h.barId===b.id).zMm[0]>zmax)
  }
  assert.ok(H22.some(b=>box(b)[2]<ymin)) // late south-half sweep crosses these rods
 }
 assert.ok(min-11-6-rel>12)
})
test('positive H8 bend/cover margin and finite H12 side-entry past enlarged ends',()=>{
 assert.equal(200-ring.trialRadiusMm-ring.hoopCentrelineOffsetMm-4-L.shaftSetting.radialMm-1,41)
 assert.ok(ring.hoopCentrelineOffsetMm/Math.sqrt(1+ring.slope**2)-11-4-rel>1)
 const maxEast=Math.max(...ductLoops.map(q=>box(q)[1]))
 for(const loop of ductLoops) for(const h of ring.barHeads){
  const z=box(loop)[4], dx=Math.max(0,h.xyMm[0]-h.diameterMm/2-maxEast), dz=Math.max(0,h.zMm[0]-z,z-h.zMm[1])
  assert.ok(Math.hypot(dx,dz)-6-rel>0)
 }
})
test('common cap union essential; independent room and neck setting retained',()=>{
 const e=R.proposedHeadRect,w=R.existingP30Rect
 assert.ok(w[2]>e[0])
 const common=[w[0],Math.max(e[1],w[1]),e[2],Math.min(e[3],w[3])]
 const bounds=cage.filter(b=>b.diameterMm===12).map(box)
 let m=Infinity
 for(const [xmin,xmax,ymin,ymax,zmin,zmax] of bounds)m=Math.min(m,xmin-common[0],common[2]-xmax,ymin-common[1],common[3]-ymax,zmin+750,-180-zmax)
 assert.ok(m-6-20>=40)
 assert.ok(Math.min(...bounds.map(b=>b[0]-e[0]))-6-20<40)
 const west=stock.find(q=>q.id==='loggia-east-weather').rect,rear=stock.find(q=>q.id==='rear-east').rect
 assert.equal(rear[1]-A.plateBoxXYZXYZMm[4]-20,1)
 assert.equal(rear[1]-A.upperDuctBoxXYZXYZMm[4]-20,3)
 assert.equal(A.upperDuctBoxXYZXYZMm[0]-west[2]-20,1.75)
 const n=A.lowerDuctBoxXYZXYZMm,c=A.axisXYMm
 assert.equal(Math.min(c[0]-n[0],n[3]-c[0],c[1]-n[1],n[4]-c[1])-A.rodDiameterMm/2-20,2.5)
})
test('simpler uniform straight ring cannot retain the same eight finite heads and independent duct cover',()=>{
 const diameter=ring.barHeads[0].diameterMm, centre=8070, angle=Math.PI/8
 const minRadius=diameter/(2*Math.sin(angle))
 const maxRadius=(centre-A.upperDuctBoxXYZXYZMm[3]-diameter/2-40-20)/Math.cos(angle)
 assert.ok(minRadius-maxRadius>5.3)
})
test('authored cage layout and source-fed A3 section reproduce exactly',()=>{
 for(const file of ['court-east-anchor-cage-layout.py','court-east-anchor-cage-section.py']){
  const c=spawnSync('python',[fileURLToPath(new URL(file,import.meta.url)),'--check'],{encoding:'utf8'})
  assert.equal(c.status,0,c.stderr)
 }
})
