import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const r = read('court-east-restraint-replay.json')
const { source: s, candidate: c, checks: k } = r
const grid = read('current-house-grid.json')
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a-b) <= tol, `${a} != ${b}`)
const plan = b => [b[0],b[1],b[3],b[4]]
const area = ([x0,y0,x1,y1]) => Math.max(0,x1-x0)*Math.max(0,y1-y0)
const ix = (a,b) => [Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]
const boxAt = (xy, wh) => [xy[0]-wh[0]/2,xy[1]-wh[1]/2,xy[0]+wh[0]/2,xy[1]+wh[1]/2]
const covered = (a,b) => near(area(ix(a,b)),area(a))
const cross = (u,v) => u[0]*v[1]-u[1]*v[0]
// Shoelace areas of triangles in the absolute drawing frame: independent of
// the native determinant/offset implementation. Signed outside values matter.
const doubleArea = (a,b,d) => cross(a,b)+cross(b,d)+cross(d,a)
const fractions = ([a,b,d],p) => [
  doubleArea(p,b,d),doubleArea(a,p,d),doubleArea(a,b,p),
].map(x=>x/doubleArea(a,b,d))
const t=c.tie.settingEachMm
const shifted = ([x,y]) => [[x-t,y-t],[x-t,y+t],[x+t,y-t],[x+t,y+t]]
const by = id => grid.heads.find(h=>h.id===id)
const headPts=[by('P30').xy,c.receiver.headCentreXYMm,by('P31').xy]
const axis=c.tie.axisXYMm
const beamRect=beam=>[beam.a[0],beam.a[1]-beam.width/2,beam.b[0],beam.b[1]+beam.width/2]

// A positive set of vertical reactions can balance a unit vertical action;
// full wrench checks below show why this is not an arbitrary-compression gate.
function checkBalance(pts, p, w, sign) {
  near(w.reduce((sum,v)=>sum+sign*v,0),sign)
  // Downward applied force and upward support reactions about P30,
  // with right-hand global moment signs. Reverse both for uplift.
  const [ox,oy]=pts[0]
  const mx=w.reduce((sum,v,i)=>sum+sign*v*(pts[i][1]-oy)/1000,0)-sign*(p[1]-oy)/1000
  const my=w.reduce((sum,v,i)=>sum-sign*v*(pts[i][0]-ox)/1000,0)+sign*(p[0]-ox)/1000
  near(mx,0);near(my,0)
}

test('cold-grid unit equilibrium independently balances every setting corner, with signed reversal',()=>{
  assert.deepEqual(k.unitProbe.lowerUnit.headIds,['P30','P37','P31'])
  const native=k.unitProbe.lowerUnit
  const w=fractions(headPts,axis)
  w.forEach((v,i)=>near(v,native.nominal.weights[i]))
  checkBalance(headPts,axis,w,1);checkBalance(headPts,axis,w,-1)
  let count=0
  const mins=[Infinity,Infinity,Infinity]
  for (const a of shifted(headPts[0])) for (const b of shifted(headPts[1]))
    for (const d of shifted(headPts[2])) for (const p of shifted(axis)) {
      count++
      const f=fractions([a,b,d],p)
      f.forEach((v,i)=>{assert.ok(v>0);mins[i]=Math.min(mins[i],v)})
      checkBalance([a,b,d],p,f,1);checkBalance([a,b,d],p,f,-1)
    }
  assert.equal(count,256);assert.equal(native.cornerCount,count)
  mins.forEach((v,i)=>near(v,native.minReactionKn[i]))
  near(mins[2],0.00684931506849315)
  assert.equal(native.signReversesForUplift,true)
  // A separate adverse applied couple defeats the nominal vertical-only
  // compression assumption: no actual signed roof action is needed to show it.
  const mx=0.04,my=0,N=1
  const dx=(axis[0]-headPts[0][0])/1000,dy=(axis[1]-headPts[0][1])/1000
  const rb=(N*dx+my)/((headPts[1][0]-headPts[0][0])/1000)
  const rc=(N*dy-mx)/((headPts[2][1]-headPts[0][1])/1000)
  assert.ok(rc<0)
  near(rc,-0.00410958904109589)
  const ra=N-rb-rc
  near(ra+rb+rc,N)
  near(rc*(headPts[2][1]-headPts[0][1])/1000-N*dy+mx,0)
  near(-rb*(headPts[1][0]-headPts[0][0])/1000+N*dx+my,0)
})

test('relocated receiver checks the complete 52-head spacing set and common cap stock',()=>{
  assert.equal(grid.heads.length,52)
  assert.deepEqual(s.lower.heads,grid.heads)
  assert.deepEqual(s.lower.crossBeam,grid.crossBeams['court-NE'])
  assert.deepEqual(s.lower.courtGirder,grid.girders['court-E'])
  const old=by('P37'),p30=by('P30'), moved={...old,xy:c.receiver.headCentreXYMm}
  const heads=grid.heads.map(h=>h.id==='P37'?moved:h)
  const clearance=(a,b,pa=a.xy,pb=b.xy)=>Math.hypot(pa[0]-pb[0],pa[1]-pb[1])-(a.shaftDiameter+b.shaftDiameter)/2
  let globalMin=Infinity
  for(let i=0;i<heads.length;i++) for(let j=i+1;j<heads.length;j++) globalMin=Math.min(globalMin,clearance(heads[i],heads[j]))
  near(globalMin,150) // observed global geometry, not shaft installation qualification
  const newRows=k.receiver.headSeparation
  assert.equal(newRows.length,51)
  const others=heads.filter(h=>h.id!=='P37')
  const rows=new Map(newRows.map(x=>[x.id,x]))
  assert.equal(rows.size,51)
  let adverseMin=Infinity,nominalMin=Infinity
  for(const h of others){
    // For integral 10-setting offsets, all 16 rectangle vertices suffice
    // for these chosen head locations (all axis distances not less than 20).
    // If centres coincide in one coordinate, opposite vertices include zero relocation.
    const nom=clearance(h,moved)
    const adverse=Math.min(...shifted(h.xy).flatMap(a=>shifted(moved.xy).map(b=>clearance(h,moved,a,b))))
    near(nom,rows.get(h.id).shaftClearanceMm)
    near(adverse,rows.get(h.id).adverseShaftClearanceMm)
    nominalMin=Math.min(nominalMin,nom);adverseMin=Math.min(adverseMin,adverse)
  }
  near(nominalMin,170);near(adverseMin,150);near(adverseMin,k.receiver.minimumAdverseShaftClearanceMm)
  // The adjacent head pair before relocation must not be treated as
  // independent non-overlapping caps: calculate actual old and new union.
  const p30Cap=boxAt(p30.xy,p30.capXY),oldCap=boxAt(old.xy,old.capXY),newCap=boxAt(moved.xy,moved.capXY)
  const depth=old.capZ[1]-old.capZ[0]
  const intersection=ix(p30Cap,newCap)
  near(area(ix(p30Cap,oldCap)),41250);near(area(intersection),18000)
  near(k.receiver.capOverlapAreaMm2,18000)
  const oldUnion=area(p30Cap)+area(oldCap)-area(ix(p30Cap,oldCap)),union=area(p30Cap)+area(newCap)-area(intersection)
  near(oldUnion,708750);near(union,732000)
  near(oldUnion*depth/1e9,k.receiver.oldCapUnionVolumeM3);near(union*depth/1e9,k.receiver.capUnionVolumeM3)
  const extended=beamRect(k.receiver.shiftedCrossBeam)
  near(area(ix(extended,p30Cap))+area(ix(extended,newCap))-area(ix(extended,intersection)),area(extended))
  assert.deepEqual(k.receiver.shiftedCrossBeam.z,s.lower.crossBeam.z)
  assert.ok(k.receiver.shiftedCrossBeam.z[0]>=old.capZ[0]&&k.receiver.shiftedCrossBeam.z[1]<=old.capZ[1])
  covered(k.receiver.anchorReserveRect,newCap)
  near(k.receiver.shiftedCourtGirder.endCantilevers[1],0)
  near(moved.xy[0]-s.lower.courtGirder.datum,120)
  assert.equal(k.receiver.monolithicUnionRequired,true)
  assert.equal(k.receiver.siteResistanceAccepted,false)
  assert.equal(k.receiver.substructureContinuityQualified,false)
})

test('new floor unit retains plan bearing but actually disturbs its upper-wall stock; gravity route is separate',()=>{
  assert.equal(s.floor.host.type,'solid-precast')
  const host=s.floor.host.rect,op=c.opening.rectXYXYMm,recess=c.trough.rectXYXYMm
  const bearing=s.floor.host.bearings.find(b=>b.supportId==='loggia-east-weather')
  assert.equal(bearing.nominalMm,100);assert.equal(bearing.afterPositionLossMm,75)
  const nativeBearing=[host[0],host[1],host[0]+bearing.nominalMm,host[3]]
  covered(op,host);covered(recess,host)
  near(area(ix(op,nativeBearing)),0)
  near(k.opening.nominalBearingLossMm2,0)
  near(area(ix(recess,nativeBearing)),11000)
  near(k.clearances.bearingTopRecessAreaMm2,11000)
  near(area(ix(op,s.upperCoreRect)),12100)
  near(k.opening.upperCoreRemovedProjectionMm2,12100)
  near(area(ix(recess,s.upperCoreRect)),27362.5)
  const thickness=s.floor.plankZMm[1]-s.floor.plankZMm[0]
  const removed=area(op)*thickness+area(recess)*c.trough.depthMm-area(ix(op,recess))*c.trough.depthMm
  near(removed/1e9,0.0035646875)
  near(thickness-c.trough.depthMm,125);near(k.clearances.residualDepthMm,125)
  const finish=s.portal.end.wallCoreXMm[1]+s.finishDepthMm
  near(op[0]-finish-t,1.75)
  near(k.opening.clearanceToFinishAfterSettingMm,1.75)
  assert.equal(k.opening.upperWallTransferRequired,true)
  assert.equal(k.opening.upperWallTransferAccepted,false)
  assert.equal(k.opening.productCapacityAccepted,false)
  const {boxXYZXYZMm:b,westSeatBoxXYZXYZMm:w,eastSeatBoxXYZXYZMm:e}=c.gravityBridge
  covered(ix(recess,s.upperCoreRect),plan(b))
  const rearDivider=s.upperWallStock.find(w=>w.id==='FIRST/rear-divider')
  const rearEast=s.upperWallStock.find(w=>w.id==='FIRST/rear-east')
  near(area(ix(rearDivider.rect,plan(b))),700)
  near(rearDivider.rect[1]-s.upperCoreRect[3],15)
  assert.ok(rearDivider.rect[1]-s.upperCoreRect[3]<2*t)
  near(rearEast.rect[1]-plan(b)[3],10)
  covered(plan(w),s.portal.end.steelContactXYXYMm)
  covered(plan(e),host)
  near(area(ix(plan(w),plan(c.cleat.boxXYZXYZMm))),0)
  near(area(ix(plan(e),recess)),0)
  near(b[2]-c.cleat.boxXYZXYZMm[5],70.4)
  near(b[2]-c.cleat.boxXYZXYZMm[5]-s.floor.camberAndSettingMm,20.4)
  // Unit pressure resultant anywhere in the unsupported gap can use
  // both existing finite seats; no resistance or inventory assigned.
  const wx=(w[0]+w[3])/2,ex=(e[0]+e[3])/2
  for(const load of [w[3],axis[0],e[0]]) {
    const le=(load-wx)/(ex-wx),lw=1-le
    assert.ok(le>0&&lw>0);near(lw*wx+le*ex,load)
    if(load===axis[0]){
      near(lw,k.gravityBridge.unitReactionsKn[0]);near(le,k.gravityBridge.unitReactionsKn[1])
    }
  }
  assert.equal(k.gravityBridge.actualUpperWallTransferRecomputed,false)
  assert.equal(k.gravityBridge.gravityBridgeCapacityAccepted,false)
})

test('finite geometry does not manufacture engagement, capacity or construction evidence',()=>{
  const b=c.cleat.boxXYZXYZMm,d=c.cleat.diaphragmBoxXYZXYZMm
  near(b[0],s.portal.end.steelContactXYXYMm[2]);near(d[0],b[0])
  // Both geometries only meet the plane of the existing finite steel end.
  near(area(ix(plan(d),s.portal.end.steelContactXYXYMm)),0)
  near(d[2]-s.portal.end.padTopZMm,30)
  near(s.floor.host.rect[0]-d[3],43.75)
  near(b[2]-(s.floor.plankZMm[1]-c.trough.depthMm+s.floor.camberAndSettingMm),14.6)
  const dx=(axis[0]-b[0])/1000,dy=(axis[1]-s.portal.end.reactionXYMm[1])/1000
  near(k.unitProbe.localMomentKnm[0],-dy);near(k.unitProbe.localMomentKnm[1],dx)
  near(dx,0.2575);near((axis[0]-s.portal.end.reactionXYMm[0])/1000,0.339375)
  near(k.unitProbe.localMomentKnm[1]+k.unitProbe.balancingCoupleKnm[1],0)
  assert.equal(k.clearances.connectionCapacityAccepted,false)
  assert.equal(k.clearances.reducedDepthBearingQualified,false)
  assert.equal(k.clearances.completeAccessAndToolEnvelopeProved,false)
  assert.equal(k.unitProbe.actualForceMomentEnvelopeAccepted,false)
  assert.equal(k.unitProbe.lowerUnit.siteResistanceAccepted,false)
  assert.equal(r.evidence.architecturalSelectionAdopted,false)
  assert.equal(r.evidence.structuralAdequacyAccepted,false)
  assert.equal(r.evidence.constructionReadiness,false)
  assert.ok(r.receipts.every(x=>x.evidence==='comparison-only'))
  assert.ok(r.diagnostics.includes('COURT_EAST_UPPER_WALL_TRANSFER_UNRESOLVED'))
})
