import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const r=read('court-east-joined-base-replay.json'),{source:s,candidate:c,checks:k}=r
const prior=read('court-east-restraint-replay.json'),grid=read('current-house-grid.json')
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`)
const xy=b=>[b[0],b[1],b[3],b[4]]
const area=([x0,y0,x1,y1])=>Math.max(x1-x0,0)*Math.max(y1-y0,0)
const cut=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]
const center=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2]
const contains=(a,b)=>near(area(cut(a,b)),area(b))
const sum=rows=>rows.reduce((a,v)=>[a[0]+v.forceKn,a[1]+v.forceKn*v.atXYMm[0]/1000,a[2]+v.forceKn*v.atXYMm[1]/1000],[0,0,0])
const fmm=a=>[a.forceKn,...a.firstMomentsKnm]
const equal=(a,b)=>a.forEach((v,i)=>near(v,b[i]))
const arm=xy(c.main.box),stem=xy(c.stem.box),seats=Object.fromEntries(c.seats.map(v=>[v.id,xy(v.box)])),a=k.allocation
const all=[...a.selectedSlices,...a.retainedSlices]

test('native selected and retained slices conserve each origin and its old receiver',()=>{
  const pieces=new Map()
  for(const w of [s.envelope,s.eastEnvelope]){
    const routes=new Map(w.routes.map(v=>[v.pieceId,v]))
    for(const v of w.pieces){
      const route=routes.get(v.id)
      assert.ok(route);near(route.forceKn,v.forceKn);equal(route.atXYMm,v.atXYMm)
      pieces.set(v.id,{...v,wallId:w.id,receiverIds:[route.receiverId],routeKind:route.kind})
    }
  }
  for(const w of s.internalWalls.filter(x=>['rear-divider','rear-east'].includes(x.id))){
    for(const v of w.routes){
      const [lo,hi]=v.extentMm,[p,q]=w.coreMm
      const rect=w.alongAxis===0?[lo,p,hi,q]:[p,lo,q,hi], id=`${w.id}/${lo}..${hi}`
      pieces.set(id,{...v,id,rect,wallId:w.id,routeKind:v.kind})
    }
  }
  assert.equal(pieces.size,583)
  const grouped=new Map()
  for(const v of all) grouped.set(v.originId,[...(grouped.get(v.originId)??[]),v])
  assert.equal(grouped.size,pieces.size)
  for(const [id,src] of pieces){
    const rows=grouped.get(id)
    assert.ok(rows,id)
    for(const v of rows){
      assert.equal(v.wallId,src.wallId);assert.equal(v.routeKind,src.routeKind)
      assert.deepEqual(v.receiverIds,src.receiverIds);contains(src.rect,v.rect)
    }
    // Geometry alone cannot justify nonuniform openings. Check original force
    // and two moments for every partition rather than trusting a pass boolean.
    near(rows.reduce((n,v)=>n+area(v.rect),0),area(src.rect))
    for(let i=0;i<rows.length;i++) for(let j=i+1;j<rows.length;j++) near(area(cut(rows[i].rect,rows[j].rect)),0)
    equal(sum(rows),sum([src]))
  }
  assert.deepEqual(a.wallRows.map(x=>x.id).sort(),['court-east','court-north','rear-divider','rear-east'])
  for(const w of a.wallRows){
    const selected=a.selectedSlices.filter(v=>v.wallId===w.id),retained=a.retainedSlices.filter(v=>v.wallId===w.id)
    equal(sum(selected),fmm(w.selected));equal(sum(retained),fmm(w.retained));equal(sum([...selected,...retained]),fmm(w.source))
  }
  const moved=new Map()
  for(const row of a.selectedSlices){
    const id=JSON.stringify([row.routeKind,row.receiverIds])
    moved.set(id,[...(moved.get(id)??[]),row])
  }
  assert.equal(moved.size,6)
  for(const row of a.dueToPreviousReceivers) equal(sum(moved.get(JSON.stringify([row.routeKind,row.receiverIds]))),fmm(row.selected))
  const oldPortal=a.dueToPreviousReceivers.find(x=>x.receiverIds[0]==='portal-court').selected.forceKn
  const oldP1=a.dueToPreviousReceivers.find(x=>x.receiverIds[0]==='east-gallery-north/P1').selected.forceKn
  near(oldPortal,.97867);near(oldP1,2.828595)
  near(k.equilibrium.reactions.find(x=>x.id==='west').forceKn-oldPortal,1.724056882793075)
  near(k.equilibrium.reactions.find(x=>x.id==='east').forceKn-oldP1,.698748117206925)
  assert.equal(a.nativeOriginConservation,true)
  assert.equal(a.fullGravityRerunAccepted,false)
})

test('joined full-width wall core coverage rejects both separation and duplicate physical masonry',()=>{
  const divider=s.internalWalls.find(w=>w.id==='rear-divider'),rear=s.internalWalls.find(w=>w.id==='rear-east')
  const dr=[divider.coreMm[0],divider.extentMm[0],divider.coreMm[1],divider.extentMm[1]]
  const rr=[rear.extentMm[0],rear.coreMm[0],rear.extentMm[1],rear.coreMm[1]]
  near(dr[1]-s.envelope.rectXYXYMm[3],15)
  assert.ok(dr[1]-s.envelope.rectXYXYMm[3]<2*c.relativeSettingMm)
  near(area(cut(xy(s.previousComparison.oldBridge.boxXYZXYZMm),dr)),700)
  const cn=cut(arm,s.envelope.rectXYXYMm),ce=cut(arm,s.eastEnvelope.rectXYXYMm)
  near(area(cn),88550);near(area(ce),2800)
  near(cn[3]-cn[1],140);near(ce[2]-ce[0],140)
  const internal=[cut(arm,dr),cut(stem,dr),cut(stem,rr)]
  near(area(internal[0])+area(internal[1]),250*140);near(area(internal[2]),160*215)
  const overlap=area(cut(internal[1],internal[2]))
  near(overlap,30100);near(overlap,a.internalCoreProjectionOverlapMm2);near(overlap*3100*22/1e9,2.05282)
  near(a.wallRows.find(v=>v.id==='court-north').selected.forceKn,area(cn)*3100*22/1e9)
  near(a.wallRows.find(v=>v.id==='court-east').selected.forceKn,area(ce)*3100*22/1e9)
  near(a.wallRows.find(v=>v.id==='rear-divider').selected.forceKn,250*divider.lineKnM/1000)
  near(a.wallRows.find(v=>v.id==='rear-east').selected.forceKn,160*rear.lineKnM/1000)
  assert.deepEqual(a.partialCore,[]);assert.deepEqual(a.unrelatedProjections,[])
  assert.equal(a.internalGrossBasisPreserved,true);assert.equal(a.physicalUnionMasonryQuantityAccepted,false)
})

test('finite slot seats fit nominally but opposing setting causes a real clash',()=>{
  near(area(cut(arm,stem)),0);near(area(arm)+area(stem),161550);near((area(arm)+area(stem))*40/1e9,.006462)
  near(Math.min(arm[2],stem[2])-Math.max(arm[0],stem[0]),180);near(arm[3],stem[1])
  near(area(seats.south)+area(seats.north),9262.5);near((area(seats.south)+area(seats.north))*290/1e9,.002686125)
  near(seats.south[3],seats.north[1]);near(seats.north[2]-seats.north[0],40);near(stem[3]-seats.north[3],10)
  contains(s.support.portalContactRect,seats.west);contains(s.support.hostRect,seats.east)
  contains(s.support.wallRect,seats.south);contains(s.support.wallRect,seats.north)
  assert.deepEqual(s.support.wallOpeningRangesMm,[])
  for(const id of ['south','north']) for(const h of s.support.wallOpeningRangesMm)
    assert.ok(seats[id][3]+10<=h[0]||seats[id][1]-10>=h[1])
  near(s.support.firstFflMm-c.main.box[5],10);near(s.support.firstFflMm-c.stem.box[5],10)
  near(k.geometry.upperBedReserveMm,10)
  near(seats.east[0]-s.previousComparison.opening[2],15);near(seats.south[1]-s.support.padRect[3],12.5)
  const stock=[...s.floorStock,{id:'pad',rect:s.support.padRect}]
  for(const id of ['south','north']){
    const foot=seats[id],overlaps=(b,dx,dy)=>area(cut([foot[0]+dx,foot[1]+dy,foot[2]+dx,foot[3]+dy],b.rect))
    for(const b of stock){
      near(overlaps(b,0,0),0)
      for(const dx of [-10,10]) for(const dy of [-10,10]) near(overlaps(b,dx,dy),0)
    }
    assert.ok(stock.some(b=>[-20,20].some(dx=>[-20,20].some(dy=>overlaps(b,dx,dy)>0))))
    assert.equal(k.geometry.seatChecks.find(v=>v.id===id).actualBedPressureAndStrengthAccepted,false)
  }
  const closure=s.floorStock.find(x=>x.id==='closure-38').rect
  near(closure[1]-seats.south[3],10) // zero spare despite 1.25 side reserve
  near(seats.north[0]-s.floorStock.find(x=>x.id==='over-loggia/P1').rect[2],11.25)
  assert.equal(k.geometry.opposingIndependentSettingAccepted,false)
  near(c.main.box[2]-s.previousComparison.cleat[5],70.4)
  near(c.main.box[2]-s.previousComparison.cleat[5]-s.support.camberAndSettingMm,20.4)
  assert.equal(k.geometry.wallTopTrialOnly,true)
  assert.equal(k.geometry.topCollectorAndFeetConnectionAccepted,false)
})

test('isolated gravity equilibrium balances independently but rejects full-face and fixed-axis shortcuts',()=>{
  const gn=88550*3100*22/1e9,ge=2800*3100*22/1e9,g=gn+ge
  const xx=(gn*7836.25+ge*8082.5)/g,yy=(gn*8082.5+ge*8002.5)/g
  const wx=center(seats.west)[0],ex=center(seats.east)[0],e=g*(xx-wx)/(ex-wx),w=g-e
  const gd=250*12.896/1000,gr=160*18.011/1000,gs=gd+gr
  const sx=(gd*7622.5+gr*7632.5)/gs,sy=(gd*8292.5+gr*8290)/gs
  const [snx,sny]=center(seats.south),[nnx,nny]=center(seats.north)
  const n=gs*(sy-sny)/(nny-sny),south=gs-n,px=(gs*sx-n*nnx)/south
  const own=[{id:'west',forceKn:w,atXYMm:[wx,yy]},{id:'east',forceKn:e,atXYMm:[ex,yy]},
    {id:'south',forceKn:south,atXYMm:[px,sny]},{id:'north',forceKn:n,atXYMm:[nnx,nny]}]
  for(const row of own){
    const v=k.equilibrium.reactions.find(x=>x.id===row.id)
    near(row.forceKn,v.forceKn);equal(row.atXYMm,v.atXYMm);assert.ok(row.forceKn>0)
  }
  equal(sum(own),[g+gs,(gn*7836.25+ge*8082.5+gd*7622.5+gr*7632.5)/1000,
    (gn*8082.5+ge*8002.5+gd*8292.5+gr*8290)/1000])
  const kern=(seats.south[2]-seats.south[0])/6
  near(px-snx,21.32889599826467);near(kern,17.5);assert.ok(px-snx>kern)
  near(south*1000/area(seats.south),.94606148674855);near(n*1000/area(seats.north),.39249179487179)
  // A no-tension triangular pressure law is a statics-only comparison:
  // its centroid is one-third of width from the loaded east edge.
  const d=seats.south[2]-px,depth=seats.south[3]-seats.south[1]
  for(const [distance,nominal] of [[d,true],[d-10,false]]){
    const width=3*distance,peak=2*south*1000/(depth*width)
    assert.ok(width>0&&width<=seats.south[2]-seats.south[0])
    near(width*depth*peak/2,south*1000)
    near(width/3,distance)
    near(peak,nominal?2.1245415006382773:3.1280515209301507)
  }
  const fixed=[4459.375,7540.625],wWest=w*(fixed[1]-wx)/(fixed[1]-fixed[0])
  assert.ok(wWest<0);near(wWest,-.01699483405018)
  const eAxes=prior.source.floor.host.bearings.map(b=>b.centreMm)
  assert.deepEqual(eAxes,[7736.25,9280]);near(fixed[1],prior.source.portal.end.reactionXYMm[0])
  const eLeft=e*(eAxes[1]-ex)/(eAxes[1]-eAxes[0])
  near(eLeft,2.784744566);near(e-eLeft,.742598551)
  const p30=grid.heads.find(h=>h.id==='P30'),lx=grid.girders['loggia-E'],rear=grid.crossBeams['rear-E']
  const cap=[p30.xy[0]-p30.capXY[0]/2,p30.xy[1]-p30.capXY[1]/2,p30.xy[0]+p30.capXY[0]/2,p30.xy[1]+p30.capXY[1]/2]
  const girder=[lx.datum-lx.width/2,lx.extent[0],lx.datum+lx.width/2,lx.extent[1]]
  const crossGirder=[rear.a[0],rear.a[1]-rear.width/2,rear.b[0],rear.b[1]+rear.width/2]
  contains(cap,seats.south);near(area(cut(cap,seats.north)),2500)
  contains(girder,seats.south);contains(girder,seats.north)
  assert.ok(area(cut(girder,crossGirder))>0)
  near(-gs*(sy-p30.xy[1])/1000,-1.4734424);near(gs*(sx-p30.xy[0])/1000,.7767732)
  assert.equal(p30.siteResistance,null) // no capacity inferred from plan contact
  assert.equal(k.equilibrium.fullFaceCompressionShortcutPass,false)
  assert.equal(k.equilibrium.actualStiffnessBearingAndCoupleResistanceAccepted,false)
  assert.ok(k.equilibrium.contact.every(x=>x.actualPressureDistributionAccepted===false))
  assert.equal(r.evidence.actualStructuralAdequacyAccepted,false)
  assert.equal(r.evidence.actualPhysicalMasonryOwnershipAccepted,false)
  assert.equal(r.evidence.constructionRelease,false)
  assert.equal(r.evidence.sourceLedgerIdentityWithdrawnForCandidate,s.nativeGravityIdentity)
  assert.equal(r.receipts.every(v=>v.evidence==='comparison-only'),true)
  assert.deepEqual(s.previousComparison.unchangedTieReceiverReceipt,prior.receipts.find(v=>v.stage==='receiver'))
  near(k.control.permanentKn,5.43895625)
})
