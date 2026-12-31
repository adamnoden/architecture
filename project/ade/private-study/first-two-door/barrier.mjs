// Paste below inspect(json) in the exact joint-v2 headless witness.
// strictBed4Cut is pure geometry; only verifiedBed4Barrier is the production boundary.
function strictBed4Cut(g) {
 const fail=()=>{throw Error('Unsupported or incomplete stationary-leaf barrier geometry')}
 const arr=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
 const rect=v=>arr(v,4)&&v[2]>0&&v[3]>0
 if(!g||!rect(g.main)||!rect(g.pod)||!rect(g.bed)||!arr(g.hinge,2)||!arr(g.open,2)||!arr(g.rough,2)||!arr(g.frozen,2)||!Number.isFinite(g.radius)||g.radius!==325||!Array.isArray(g.targets)||g.targets.length!==2||g.targets.some(t=>!t||!rect(t.rect)||!arr(t.normal,2)||t.normal[0]!==0||t.normal[1]!==-1))fail()
 const R=g.radius,[mx,my,mw,md]=g.main,[px,py,pw,pd]=g.pod,[bx,by,bw,bd]=g.bed,[h,hy]=g.hinge,[ox,oy]=g.open,[L,U]=g.rough
 if(!(mx===px&&py+pd===my&&px+pw<mx+mw&&h===ox&&hy===my&&oy>hy&&U>L&&h===U&&oy-hy===U-L&&g.frozen[1]-R>my))fail()
 const starts=[L+R,U-R],rawY=[my+R,my+md-R],leafY=[hy-R,oy+R],bedY=[by-R,by+bd+R]
 const targets=g.targets.map(t=>({phase:t.phase,nearX:[t.rect[0]-R,t.rect[0]+R],farX:[t.rect[0]+t.rect[2]-R,t.rect[0]+t.rect[2]+R]}))
 if(targets[0].phase!=='installed'||targets[1].phase!=='loaded')fail()
 const targetX=Math.min(...targets.flatMap(t=>[t.nearX[0],t.farX[0]]))
 // This class of vertical cut lies in the main room, east of raw pod, and
 // strictly inside both obstacles' tangential Minkowski intervals.
 const xlo=Math.max(starts[1],h-R,bx-R,px+pw,mx)
 const xhi=Math.min(targetX,h+R,bx+bw+R,mx+mw)
 const lowerEnds=[leafY,bedY].sort((a,b)=>a[0]-b[0])
 const coverY=lowerEnds[0][0]<rawY[0]&&lowerEnds[1][0]<lowerEnds[0][1]&&Math.max(lowerEnds[0][1],lowerEnds[1][1])>rawY[1]
 const hasStarts=starts[1]>starts[0],hasRoom=rawY[1]>rawY[0]
 // Conservative strict epsilon: do not certify a near-contact interval.
 const e=1e-6,strictY=coverY&&rawY[0]-lowerEnds[0][0]>e&&lowerEnds[0][1]-lowerEnds[1][0]>e&&Math.max(lowerEnds[0][1],lowerEnds[1][1])-rawY[1]>e
 const found=hasStarts&&hasRoom&&strictY&&xhi-xlo>2*e
 const cutX=found?(xlo+xhi)/2:null
 return {status:'HOLD',proof:found?'STATIONARY_NOMINAL_BARRIER':'NO_STRICT_CUT',cutX,cutInterval:[xlo,xhi],rawY,leafY,bedY,virtualAlignedStartX:starts,frozenStart:g.frozen.slice(),frozenStartRawAlignment:Math.min(g.frozen[0]-starts[0],starts[1]-g.frozen[0]),targets,strictY,physicalClashProved:false,physicalAcceptance:false,actorRouteAccepted:false,fullLayoutAccepted:false,archivedReceiptReusable:false}
}
function verifiedBed4Barrier(json,expected,currentScene){
 // Run inside fresh private native process; currentScene is the exact active scene,
 // expected is the full same-state joint witness. No caller-provided proof geometry.
 const fresh=inspect(json)
 assert.deepEqual(fresh,expected,'Stale/substituted joint result')
 const draft=admit(JSON.parse(json));scope(draft)
 const scene=plan(draft,'FIRST',50)
 assert.deepEqual(scene,currentScene,'Stale or substituted FIRST scene')
 assert.equal(sha(key(scene)),fresh.sceneDigest)
 const path='project/had/studies/architectural-datum-comparison/development-rooms.ts'
 const method=fs.readFileSync(root+'source/development-rooms.ts')
 assert.equal(sha(method),ids[path],'Stale actor target method')
 const toExact=v=>{const rounded=Math.round(v*2)/2;assert.ok(Math.abs(v-rounded)<1e-6,'Unexpected native scene datum');return rounded}
 const xy=p=>p.map(toExact)
 const host=one(walls(draft),'FIRST/north-corridor-wall'),door0=door(draft,bId),sym=one(fresh.swing.checks.map(x=>({...x,id:x.door})),bId)
 assert.equal(door0.widthMm,1050);assert.deepEqual(door0.operation,{leaves:1,swing:'left',hinge:'high'})
 assert.equal(sym.leaf,1)
 const H=xy(sym.hinge),C=xy(sym.closedTip),O=xy(sym.openTip),span=fresh.bed4.span
 const hy=(host.band[0]+host.band[1])/2
 assert.deepEqual(H,[span[1],hy]);assert.deepEqual(C,[span[0],hy]);assert.deepEqual(O,[span[1],hy+door0.widthMm])
 const box=one(draft.storeys.FIRST.rooms,'FIRST/U-BED4').boxes.map(b=>[b.x,b.y,b.width,b.depth])
 assert.equal(box.length,2)
 const main=box.filter(b=>b[1]===hy),pod=box.filter(b=>b[1]+b[3]===hy)
 assert.equal(main.length,1);assert.equal(pod.length,1)
 const bed=one(rooms.furniture,'bed4'),emitter=one(rooms.emitters,'bed4-N'),actor=one(rooms.actorScreens,'bed4-N'),arrival=one(fresh.arrivals,'bed4-N')
 assert.equal(bed.room,'BED4');assert.equal(emitter.room,'BED4')
 assert.deepEqual(actor.installed.start,actor.loaded.start);assert.equal(actor.installed.radius,actor.loaded.radius)
 assert.deepEqual(arrival.start,actor.installed.start);assert.equal(arrival.radius,actor.installed.radius)
 assert.equal(arrival.start[1]-arrival.radius,host.band[1]);assert.equal(arrival.gap,fresh.bed4.fixedOriginActorGap)
 const geometry={main:main[0],pod:pod[0],bed:bed.plan,hinge:H,open:O,rough:span,frozen:arrival.start,radius:arrival.radius,targets:[{phase:'installed',rect:emitter.plan,normal:emitter.selected.normal},{phase:'loaded',rect:emitter.sweep,normal:emitter.selected.normal}]}
 const result=strictBed4Cut(geometry)
 assert.equal(result.frozenStartRawAlignment,arrival.gap)
 guardPins();assert.equal(sha(fs.readFileSync(root+'source/development-rooms.ts')),ids[path])
 return {...result,sourceReceiptSHA:fresh.sourceReceiptSHA,actorMethodSHA:ids[path],rawDigest:fresh.rawDigest,snapshotDigest:fresh.snapshotDigest,sceneDigest:fresh.sceneDigest,wallsDigest:fresh.wallsDigest,occupancyDigest:fresh.occupancyDigest,matDigest:fresh.matDigest,geometryDigest:sha(key(geometry)),geometry}
}
