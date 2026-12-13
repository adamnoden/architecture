import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
const outDir=resolve(process.argv[2]??'')
assert.ok(process.argv[2],'provide the output directory')
import {ringRoofHeight,ringRoofHeightAtDistance,type RingRoofSource} from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import type {StairRouteGeometry,compileStairRoute} from '../../../../compiler/reference-house/current-design/stair-route.js'
type P=readonly [number,number]
type Box=readonly [number,number,number,number]
type StairResult=ReturnType<typeof compileStairRoute>
type Trial={id:string;x:number;y:number;width:number;rises:number;going:number;landingDepth:number;openingStartsY:number;raiseEaves:number;branchY:number;standingBox:Box;connectorDeck:Box;pitchDeg?:number}
type TrialDocument={schema:string;pinnedMain:string;nominalSourceId:string;nominalGeometrySha256:string;walkingEnvelopeMm:number;personWidthMm:number;undersideReserveMm:number;trials:Trial[]}
const read=(name:string)=>JSON.parse(readFileSync(join(outDir,name),'utf8'))
const write=(name:string,value:any)=>writeFileSync(join(outDir,name),JSON.stringify(value,null,2)+'\n')
const {baseline,lower,withheld}=read('basis.json') as {baseline:StairResult;lower:StairResult;withheld:readonly unknown[]}
const d:StairRouteGeometry=read('north200.json').stages.stairRoute.case
const t:TrialDocument=JSON.parse(readFileSync(new URL('trials.json',import.meta.url),'utf8'))
assert.equal(d.source.id,t.nominalSourceId)
assert.equal(d.source.geometryDigest,t.nominalGeometrySha256,'Pinned geometry changed: re-author or re-verify the candidate, do not reuse its asserted results')
assert.equal(t.schema,'had-straight-loft-trials/1')
const overlap=(a:Box,b:Box):Box|null=>{
  const x=Math.max(a[0],b[0]),y=Math.max(a[1],b[1]),xx=Math.min(a[0]+a[2],b[0]+b[2]),yy=Math.min(a[1]+a[3],b[1]+b[3])
  return xx>x&&yy>y ? [x,y,xx-x,yy-y]:null
}
const contains=(a:Box,x:number,y:number)=>x>=a[0]&&x<=a[0]+a[2]&&y>=a[1]&&y<=a[1]+a[3]
function covered(r:Box,solid:Box[]){
  const axes=(i:0|1)=>[r[i],r[i]+r[i+2],...solid.flatMap(b=>[b[i],b[i]+b[i+2]]).filter(x=>x>r[i]&&x<r[i]+r[i+2])].sort((a,b)=>a-b)
  const xs=axes(0),ys=axes(1)
  return xs.slice(1).every((x,i)=>ys.slice(1).every((y,j)=>solid.some(b=>contains(b,(x+xs[i])/2,(y+ys[j])/2))))
}
function sweep(a:P,b:P,half:number):Box {
  assert.ok(a[0]===b[0]||a[1]===b[1],'only axial study paths')
  return [Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,Math.abs(a[0]-b[0])+2*half,Math.abs(a[1]-b[1])+2*half]
}
function roofMinimum(box:Box,roof:RingRoofSource,walk:(y:number)=>number){
  // Existing ring height is piecewise affine: nearest side changes at hips, pitch flips at ridge.
  // The clipped box/hip/ridge intersections are a complete finite set of affine extrema.
  const [x,y,w,h]=box,n=roof.shell,k=roof.ridgeInset
  const lines=[[1,0,-x],[1,0,-x-w],[0,1,-y],[0,1,-y-h],[1,-1,0],[1,1,-n],[1,0,-n/2],[0,1,-n/2],[1,0,-k],[1,0,-n+k],[0,1,-k],[0,1,-n+k]]
  const pts:{xyMm:P;headroomMm:number}[]=[]
  for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
    const [a,b,c]=lines[i],[u,v,z]=lines[j],det=a*v-u*b
    if(det===0)continue
    const xx=(b*z-v*c)/det,yy=(c*u-z*a)/det
    if(!contains(box,xx,yy))continue
    pts.push({xyMm:[xx,yy],headroomMm:ringRoofHeight(roof,xx,yy)-roof.buildDepth-walk(yy)})
  }
  assert.ok(pts.length)
  return pts.sort((a,b)=>a.headroomMm-b.headroomMm)[0]
}
function solve(s:Trial){
  const {groundMm:G,firstMm:F,upperCeilingMm:C,storageDeckMm:L}=d.levels, zone=t.undersideReserveMm,H=t.walkingEnvelopeMm,body=t.personWidthMm/2
  const [x,y,w]=[s.x,s.y,s.width]
  assert.ok([x,y,w,s.rises,s.going,s.landingDepth,s.openingStartsY,s.raiseEaves,s.branchY,...s.standingBox,...s.connectorDeck].every(Number.isFinite))
  assert.ok(s.rises>=4&&Number.isInteger(s.rises)&&s.going>0&&w>=2*body&&s.landingDepth>=w&&s.connectorDeck[2]>0&&s.connectorDeck[3]>0)
  const rise=(L-F)/s.rises,run=(s.rises-1)*s.going,top=y+run,mid=x+w/2
  assert.ok(s.openingStartsY>y&&s.openingStartsY<top,'supported overhanging ceiling run')
  assert.ok(s.branchY-body>=top&&s.branchY+body<=top+s.landingDepth,'body fits between approach and landing end')
  const roof={...d.roof,eaves:d.roof.eaves+s.raiseEaves,pitchDeg:s.pitchDeg??d.roof.pitchDeg}
  const f=(yy:number)=>F+(1+(yy-y)/s.going)*rise
  const flight:Box=[x,y,w,run],opening:Box=[x,s.openingStartsY,w,top-s.openingStartsY],bottom:Box=[x,y-s.landingDepth,w,s.landingDepth],arrival:Box=[x,top,w,s.landingDepth]
  const loftRoute:[P,P]=[[mid,s.branchY],[s.standingBox[0]+s.standingBox[2]/2,s.branchY]]
  const link=sweep(...loftRoute,body)
  const deck:Box[]=[arrival,s.connectorDeck,s.standingBox]
  const ineligible=[d.shell.courtXYWHMm]
  const N=d.shell.sizeMm,E=d.shell.envelopeMm
  const domain=(b:Box)=>b[0]>=E&&b[1]>=E&&b[0]+b[2]<=N-E&&b[1]+b[3]<=N-E&&!ineligible.some(c=>overlap(b,c))
  const loftDeckPass=deck.every(b=>domain(b)&&!overlap(b,opening))&&covered(link,deck)
  const roofMin=roofMinimum(flight,roof,f),flatMin=C-f(s.openingStartsY)
  const galleryMin=[arrival,link,s.standingBox].map(b=>roofMinimum(b,roof,()=>L)).sort((a,b)=>a.headroomMm-b.headroomMm)[0]
  const bottomMin=Math.min(C-F,roofMinimum(bottom,roof,()=>F).headroomMm)
  const completeMin=Math.min(roofMin.headroomMm,flatMin,galleryMin.headroomMm,bottomMin)

  // The existing path is an ordinary compiled separate proposal. Compare both rise lines and landing below the new soffit, not bounding-box overlap alone.
  const ls=lower.stair,oy=ls.originXYMm[1],lg=ls.goingMm,rr=ls.riseMm
  const old=(i:number,yy:number)=>G+(i===0?1+(yy-oy)/lg:ls.risers/2+1+(oy+ls.runMm-yy)/lg)*rr
  const lowerOverlapResult=lower.section.cells.map(c=>({id:'lower-flight-'+c.flight,over:overlap(flight,c.xywhMm),z:(yy:number)=>old(c.flight,yy)}))
  lowerOverlapResult.push({id:'lower-midlanding',over:overlap(flight,lower.section.landing.xywhMm),z:()=>lower.section.landing.zMm})
  const stackedChecks=lowerOverlapResult.flatMap(o=>{
    if(!o.over)return[]
    const ends=[o.over[1],o.over[1]+o.over[3]]
    return[{id:o.id,overlapXYWHMm:o.over,clearanceMm:Math.min(...ends.map(yy=>f(yy)-zone-o.z(yy)))}]
  })
  const clearAboveLower=stackedChecks.every(o=>o.clearanceMm>=H)

  // Use the actual old open stair floor polygon and checked existing room paths.
  const exposed=d.aperture.rectanglesXYWHMm
  const startUpper=lower.occupation.routes.find(r=>r.id==='top-to-bed4-door')
  assert.ok(startUpper?.body?.pass,'missing checked baseline path to Bed 4')
  const sourceArrival=d.occupation.routes.find(r=>r.id==='top-to-bed4-door')
  assert.ok(sourceArrival,'missing source points at the lower arrival')
  const handoff=sourceArrival.pointsXYMm[0]
  const bridgeY=sourceArrival.pointsXYMm[1][1]
  const interRoute:P[]=[[handoff[0],handoff[1]-body],[handoff[0],bridgeY],[mid,bridgeY],[mid,y-body]]
  const routeRects=interRoute.slice(1).map((p,i)=>sweep(interRoute[i],p,body))
  const solid=lower.occupation.floorSolidsXYWHMm.FIRST
  const launchHits=[...routeRects,bottom].flatMap(a=>[...solid.filter(o=>overlap(a,o.rect)).map(o=>o.id),
    ...exposed.filter(b=>overlap(a,b)).map(()=>d.aperture.id),
    ...(overlap(a,d.shell.entranceVoidXYWHMm)?['FIRST/entrance-void']:[])])
  const flightWallHits=solid.flatMap(o=>{
    const hit=overlap(flight,o.rect)
    return hit&&f(hit[1])-zone<C?[o.id]:[]
  })
  const upperFlightDomainPass=domain(flight)&&domain(opening)&&flightWallHits.length===0
  const firstApproachPass=domain(bottom)&&routeRects.every(domain)&&!launchHits.length
  const blockedExistingPaths=d.occupation.routes.filter(r=>r.level==='FIRST').flatMap(r=>r.pointsXYMm.slice(1).flatMap((p:P,i:number)=>{
    const o=overlap(sweep(r.pointsXYMm[i],p,body),flight)
    if(!o)return []
    const reserve=Math.min(f(o[1]),f(o[1]+o[3]))-zone-F
    return reserve<H?[{id:r.id,segment:i,clearanceMm:reserve,overlapXYWHMm:o}]:[]
  }))
  const sourceDoor=d.openings.find(o=>o.id==='GROUND/front-door')
  const sourceDoorHost=d.walls.find(w=>w.id===sourceDoor?.hostId)
  const downstairs=lower.occupation.routes.find(r=>r.id==='front-to-stair-bottom')
  const sourceDownstairs=d.occupation.routes.find(r=>r.id===downstairs?.id)
  assert.ok(sourceDoor&&sourceDoorHost&&downstairs&&sourceDownstairs,'missing supported front opening or lower route')
  const downstairsPoints=sourceDownstairs.pointsXYMm
  // Extend the already checked inside route across its native wall opening. The legacy object
  // contains a finite assumed open leaf, frame/jamb and all nominal floor solids.
  const doorStart:P=[sourceDoor.centreMm,-body],doorRoute=sweep(doorStart,downstairsPoints[0],body)
  const groundSolids=lower.occupation.floorSolidsXYWHMm.GROUND
  const exitHits=groundSolids.filter(o=>overlap(doorRoute,o.rect)).map(o=>o.id)
  const exitOpeningPass=sourceDoorHost.id==='GROUND/outer-south'&&sourceDoor.widthMm>=2*body&&
    d.occupation.doorStates.find(o=>o.openingId===sourceDoor.id)?.state==='open'&&downstairs.body.pass&&!exitHits.length
  const diagnostics=[
    ...(!loftDeckPass?['LOFT_DECK_OR_OPENING_CONFLICT']:[]),...(completeMin<H?['LOFT_WALKING_HEADROOM_CONFLICT']:[]),
    ...(!upperFlightDomainPass?['FIRST_TO_LOFT_FLIGHT_DOMAIN_CONFLICT']:[]),...(!firstApproachPass?['FIRST_LANDING_OR_APPROACH_CONFLICT']:[]),...(!clearAboveLower?['UPPER_SOFFIT_CONFLICTS_WITH_LOWER_STAIR']:[]),
    ...(blockedExistingPaths.length?['FIRST_ROOM_ROUTE_SEVERED_BY_UPPER_STAIR']:[]),...(!exitOpeningPass?['FRONT_EXIT_TRACE_CONFLICT']:[]),
  ]
  const section={flight,opening,bottom,arrival,deck,roof,roofMin,flatMin,galleryMin,bottomMin,completeMin,stackedChecks,ridgeMm:ringRoofHeightAtDistance(roof,roof.ridgeInset),datumsMm:[G,F,C,L],rises:s.rises,riseMm:rise,goingMm:s.going,runMm:run,
    roofProfileDeltas:[[x,ringRoofHeight(roof,x,top)-roof.buildDepth],[x+w,ringRoofHeight(roof,x+w,top)-roof.buildDepth]],stairTreads:Array.from({length:s.rises},(_,i)=>[y+i*s.going,F+(1+i)*rise])}
  const plan={firstStairOpening:exposed,fromLower:interRoute,loftRoute,routeRects,loftDeck:deck,flight,opening,bottom,arrival,groundExit:[doorStart,...downstairsPoints],
    launchHits,flightWallHits,blockedExistingPaths,exitHits,frontExitId:sourceDoor.id,firstShell:d.shell,firstWalls:d.walls.filter(w=>w.level==='FIRST')}
  return {id:s.id,plan,section,geometryPass:diagnostics.length===0&&lower.headroom.walkingScreen,diagnostics,
    continuousGeometryWitness:{firstApproachPass,upperFlightDomainPass,clearAboveLower,loftDeckPass,exitOpeningPass},protectedEscape:false,existingHouseAdoption:false}
}
assert.equal(lower.headroom.walkingScreen,true)
const cases=t.trials.map(solve),roof=d.roof,L=d.levels.storageDeckMm
const retained={ridgeOnlyMm:ringRoofHeightAtDistance(roof,roof.ridgeInset)-roof.buildDepth-L,strip1100Mm:ringRoofHeightAtDistance(roof,roof.ridgeInset-550)-roof.buildDepth-L,ordinaryLowerBaselineMm:baseline.headroom.minimumMm,ordinaryLowerAlternativeMm:lower.headroom.minimumMm,ordinarySourceDigest:d.source.geometryDigest}
assert.deepEqual(cases.map(c=>c.geometryPass),[false,true,false,false,false,false,true])
assert.deepEqual(cases[3].diagnostics,['FIRST_ROOM_ROUTE_SEVERED_BY_UPPER_STAIR'])
assert.deepEqual(cases[4].diagnostics,['LOFT_WALKING_HEADROOM_CONFLICT'])
assert.deepEqual(cases[5].diagnostics,['LOFT_DECK_OR_OPENING_CONFLICT'])
assert.deepEqual(cases[1].section.stackedChecks,cases[2].section.stackedChecks)
assert.deepEqual(cases[1].plan.firstStairOpening,cases[4].plan.firstStairOpening)
assert.ok(cases.every(c=>c.protectedEscape===false&&c.existingHouseAdoption===false))
const neededRunToPitch=(_rise:number,d:number)=>Math.atan2(_rise,d)*180/Math.PI
const clearAtEavesMm=t.walkingEnvelopeMm+L+roof.buildDepth-roof.eaves
const pitchBound=(distance:number)=>({roofDistanceMm:distance,minimumPitchDeg:neededRunToPitch(clearAtEavesMm,distance),minimumRidgeMm:roof.eaves+clearAtEavesMm*roof.ridgeInset/distance})
const fixedEaves={forA:pitchBound(cases[0].section.roofMin.xyMm[0]),idealCentered1100Strip:pitchBound(roof.ridgeInset-550)}
const out={schema:'had-straight-loft-comparison/1',main:t.pinnedMain,retained,fixedEaves,source:d.source,withheld,cases}
write('results.json',out)
console.log(JSON.stringify({retained,fixedEaves,cases:cases.map(c=>({id:c.id,pass:c.geometryPass,min:c.section.completeMin,ridge:c.section.ridgeMm,flat:c.section.flatMin,gallery:c.section.galleryMin,roof:c.section.roofMin,launchHits:c.plan.launchHits,exitHits:c.plan.exitHits,approaches:c.continuousGeometryWitness,blocked:c.plan.blockedExistingPaths,stack:c.section.stackedChecks,diagnostics:c.diagnostics}))},null,2))
