/** Local trial only. Continuous swept spaces are conditional on a supported,
 * level transfer bench. No manufactured fixture, fixing or load test. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {prepareCurrentDesignCompile} from './current-design/compile.js'
import {compileStudyBayTrial,readStudyBayTrialReferenceCase} from './current-design/assemblies/study-bay-trial.js'
import {readLightingComponents} from './current-design/assemblies/study-lighting.js'

const saved=JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8'))
const source=readStudyBayTrialReferenceCase()
const failed={...source,parameters:{...source.parameters,fingerThicknessMm:40}}
const room=await prepareCurrentDesignCompile(saved.design).studyRoomKit({
  schema:'ias-study-room-kit-case/1',units:'mm',...saved.stages.studyRoomKit,wallBayTrial:failed
},saved.stages.distributedFloor)
const original=room.bayTrial!
const south=room.roomAssembly.walls.find(w=>w.id==='south')!
const crew=readLightingComponents().circuitDesign.installation
const {armRadiusMm:arm,lowBodyHeightMm:height}=crew.firstLighting
const [palmX,palmY,palmZ]=crew.hands.lowerPalmSizeMm
// Häfele Architectural Hardware p143, satin single D pull 903.09.260.
// The drawing fixes diameter and centres. Projection is a comparison input.
const bar=16, centres=225, trialProjection=60, throat=trialProjection-bar
function compare(clear=throat) {
  return compileStudyBayTrial(room.kit,room.roomAssembly,{...failed,parameters:{...failed.parameters,
    pullProjectionMm:clear+bar,pullHeadDepthMm:bar}},original.source.methodGitBlob!)
}
const trial=compare()
const p=trial.request.parameters, face=trial.selected!, g=trial.geometry!, checks=trial.checks!
const [left,bottom,right,top]=face.trialFaceXZMm
const centre=(left+right)/2, back=g.padFrontYMm, front=back+p.thicknessMm
const [, ,bayEnd]=face.allocationXZMm, next=south.pieces.find(part=>part.box[0]===bayEnd&&part.box[1]===face.allocationXZMm[1])!
const moveEast=(next.box[0]+next.box[2])/2-centre + p.landWidthMm/2
const radius=p.bodyRadiusMm+p.bodySettingMm, shoulderZ=crew.lowShoulderMm
const stanceY=g.bodyCentreXYMm[1]+p.drawMm
const transitY=g.bodyCentreXYMm[1]
const lateralStep=Math.min(...room.kit.bands.filter(b=>b[1]<stanceY+radius&&b[3]>transitY-radius).map(b=>b[2]))-radius-p.bodySettingMm-centre
const sides=[-1,1]
const halfWidth=(checks.widthMm+checks.widthGrowthMm)/2
const mouth=face.finishYMm
const gripZ=g.pulls[0].centreXZMm[1]
const shelfRear=mouth+p.bodySettingMm
const shelfFront=mouth+130
const tongueOffset=p.landCentreOffsetMm-p.landWidthMm-10
const guide=10
const gateX=bayEnd+guide
const gateZ=(g.retainers[0].centreXZMm[1]+gripZ)/2
const drawnBack=back+p.drawMm, drawnFront=face.coreYMm+checks.faceMaximumFromCoreMm+p.drawMm

type Point=[number,number,number]
type Box=[number,number,number,number,number,number]
const box=([x,y,z]:Point,a:number,b:number,c:number):Box=>[x-a/2,y-b/2,z-c/2,x+a/2,y+b/2,z+c/2]
const hull=(a:Box,b:Box):Box=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.min(a[2],b[2]),
  Math.max(a[3],b[3]),Math.max(a[4],b[4]),Math.max(a[5],b[5])]
const separate=(a:Box,b:Box)=>[0,1,2].some(i=>a[i+3]<=b[i]||b[i+3]<=a[i])
function occupied(b:Box){
  assert.ok(b.every(Number.isFinite)&&b[2]>=0&&b[5]<room.kit.grilleKeepOut.box[1])
  const spans=room.kit.bands.filter(c=>c[1]<b[4]&&c[3]>b[1]).sort((a,c)=>a[1]-c[1])
  let to=b[1]
  for(const c of spans){
    assert.ok(c[1]<=to&&c[0]<=b[0]&&b[3]<=c[2], 'leaves room')
    to=c[3]
  }
  assert.ok(to>=b[4])
  for(const [name,[x,y,u,v]] of room.kit.occupied)assert.ok(separate(b,[x,y,0,u,v,height]),name)
}
const person=([x,y]:Point)=>box([x,y,height/2],2*radius,2*radius,height)
const shoulder=(s:Point,side:number):Point=>[s[0]+side*p.bodyRadiusMm/2,s[1],s[2]]
const reach=(s:Point,t:Point)=>Math.hypot(s[0]-t[0],s[1]-t[1],s[2]-t[2])
const palm=(t:Point)=>box(t,palmX,palmY,palmZ)
const axis=(t:Point)=>box(t,2*arm,2*arm,2*arm)
const forearm=(s:Point,t:Point,side:number)=>hull(axis(shoulder(s,side)),axis(t))
const seat:Point=[centre,stanceY,shoulderZ]
const fixtures:Box[]=[
  [bayEnd+guide,shelfRear,bottom,next.box[2]+50,shelfRear+guide,top+10],
  ...[bottom,top-60].map(z=>[bayEnd+guide,drawnFront+guide,z,next.box[2]+50,drawnFront+2*guide,z+60] as Box),
  [next.box[2]+40,shelfRear,bottom,next.box[2]+50,drawnFront+2*guide,top+10],
  [face.allocationXZMm[0],shelfRear,bottom-p.landThicknessMm,next.box[2]+50,shelfFront,bottom],
  [face.allocationXZMm[0],mouth+Math.max(...south.trims.map(t=>t.projectionMm))+p.bodySettingMm,0,next.box[2]+50,shelfFront,bottom-p.landThicknessMm]
]
function free(b:Box){
  occupied(b)
  for(const obstacle of fixtures)assert.ok(separate(b,obstacle),'fixture clash')
}
test('current compiler retains the fixed service control and the 27 mm grip rejection',()=>{
  assert.equal(face.pieceId,'GROUND/G-STUDY/room-kit/wall/south/4/0/0')
  assert.deepEqual(original.comparison!.mappedServiceAperturesBehindFace,[])
  assert.equal(original.checks!.fingerThroatMm,27)
  assert.ok(original.diagnostics.some(d=>d.code==='IAS_BAY_GRIP_INACCESSIBLE'))
  assert.equal(compare(39.9).state,'geometry-rejected')
  assert.equal(trial.state,'trial-geometry-only')
  assert.notEqual(original.source.digest,trial.source.digest)
  assert.equal(checks.fingerThroatMm,44)
  const rear=back-p.padSettingToleranceMm-face.coreYMm-checks.backingEndFromCoreMm
  assert.ok(Math.abs(rear-5.95)<1e-8&&rear<6) // reject an assumed 6 mm proud rear fixing
  assert.equal(trial.claims.installedAcceptance,false)
  assert.deepEqual(g.retainers.map(r=>r.id),['left-lower','left-upper','right-lower','right-upper','centre-datum'])
  assert.equal(g.pulls.length,2)
  assert.equal(g.lands.length,2)
  assert.equal(p.drawMm,40)
  assert.deepEqual([height,shoulderZ,arm,palmX,palmY,palmZ],[1200,600,30,80,80,60])
  assert.ok(crew.reachMm===p.maximumReachMm&&g.pulls.every(pull=>pull.centreXZMm[1]===gripZ))
  fixtures.forEach(occupied)
})

// The two additional tongues run between the original lands. Their rear ends
// are under the timber before release. At full draw the continuous bed carries
// both lines all the way to the east rest. Intersect affine bounds at both ends.
function bearing(offset=tongueOffset,level=0,missing=false) {
  assert.equal(level,0,'no step permitted in either direction')
  assert.ok(!missing&&checks.minimumAdverseLandContactMm>=p.minimumLandContactMm)
  const thin=p.thicknessMm-p.thicknessToleranceMm
  const minBack=back-p.padSettingToleranceMm
  const maxBack=back+p.padSettingToleranceMm+p.sleeveLengthMm+p.sleeveLengthToleranceMm-thin
  const tongueRear=face.coreYMm+p.landRearFromCoreMm
  const trim=south.trims.filter(t=>t.intervalMm[1]>left&&t.intervalMm[0]<right)
  assert.ok(trim.length&&trim.every(t=>bottom-p.landThicknessMm-p.landLevelToleranceMm>t.heightMm))
  assert.ok(tongueRear>face.coreYMm+checks.backingEndFromCoreMm)
  for(const side of sides){
    const x=centre+side*offset
    assert.ok(offset>p.landWidthMm/2&&offset+p.landWidthMm/2<halfWidth-checks.widthGrowthMm)
    for(const land of g.lands)assert.ok(Math.abs(land.centreXMm-x)>(land.widthMm+p.landWidthMm)/2,'land clash')
    assert.ok(tongueRear<=minBack&&maxBack+p.drawMm+thin<=shelfFront)
    assert.ok(minBack+p.drawMm>=shelfRear&&thin>=p.minimumLandContactMm)
    assert.ok(x-p.landWidthMm/2>=fixtures[4][0]&&x+moveEast+p.landWidthMm/2<=fixtures[4][3])
  }
}
test('the toes alone fail before 2 mm, independent flush bearings are necessary',()=>{
  assert.equal(checks.landOverlapMm,6.5)
  assert.ok(checks.landOverlapMm-2<p.minimumLandContactMm)
  assert.ok(checks.minimumAdverseLandContactMm-.5<p.minimumLandContactMm)
  bearing()
  assert.throws(()=>bearing(p.landCentreOffsetMm),/land clash/)
  assert.throws(()=>bearing(tongueOffset,.15),/no step/)
  assert.throws(()=>bearing(tongueOffset,-.15),/no step/)
  assert.throws(()=>bearing(tongueOffset,0,true))
})

type Pose={s:Point,dx:number,dy:number,release:number,other?:number,retreat?:number}
function grip(a:Pose,i:number) {
  const side=sides[i], [x,z]=g.pulls[i].centreXZMm
  const cx=x+a.dx, y=front+a.dy, release=i===1?a.other??a.release:a.release
  const handY=y+(a.retreat??0)
  const t:Point=[cx+side*(60+release),handY+throat+34,z]
  const wrist=palm(t)
  const finger=box([cx+side*(6+release),handY+throat-p.fingerThicknessMm/2,z],28,p.fingerThicknessMm,40)
  const post:Box=[cx-bar/2,y+throat,z-centres/2-bar/2,cx+bar/2,y+throat+bar,z+centres/2+bar/2]
  const returns=sides.map(side=>box([cx,y+(throat+bar)/2,z+side*centres/2],bar,throat+bar,bar))
  assert.ok(finger[4]>wrist[1]&&(side<0?finger[0]===wrist[3]:finger[3]===wrist[0]),'detached fingers')
  const hand=[wrist,finger,forearm(a.s,t,side)]
  return {post,returns,hand,t,cx}
}
const seated:Pose={s:seat,dx:0,dy:0,release:0}
const loose={...seated,release:24}
const lastHeld={...seated,other:24}
const drawn={...seated,dy:p.drawMm}
const ready={...drawn,s:[centre,transitY,shoulderZ] as Point}
const parked={...ready,dx:moveEast,s:[centre+lateralStep,transitY,shoulderZ] as Point}
function handStroke(a:Pose,b:Pose){
  const worker=hull(person(a.s),person(b.s))
  free(worker)
  const grips=sides.map((_,i)=>[grip(a,i),grip(b,i)])
  for(const [u,v] of grips){
    const hardware=[u.post,...u.returns]
    hardware.forEach((part,i)=>{
      const path=hull(part,[v.post,...v.returns][i])
      // The post feet attach to the recessed trial face, 1.5 inside the room datum.
      if(path[1]<mouth){
        assert.ok(path[1]>=front&&path[0]>=left&&path[3]<=right&&path[2]>=bottom&&path[5]<=top)
        path[1]=mouth
      }
      free(path)
    })
    for(const [i,h] of u.hand.entries()){
      const path=hull(h,v.hand[i])
      free(path)
      // Both hands stay south of the torso. This gap is affine even during retreat.
      if(i!==2)assert.ok(h[4]<person(a.s)[1]&&v.hand[i][4]<person(b.s)[1],'hand/body')
    }
  }
  // The arms rotate during the traverse. Split the segment, keeping all
  // fractions of every interval, in the moving panel frame for self checks.
  for(const [i] of grips.entries()){
    for(const [k,pose] of [a,b].entries()){
      const {t,hand}=grips[i][k]
      assert.ok(reach(pose.s,t)<=p.maximumReachMm)
      for(const x of [hand[1][0],hand[1][3]])for(const z of [hand[1][2],hand[1][5]])
        assert.ok(reach(pose.s,[x,hand[1][1],z])<=p.maximumReachMm,'finger reach')
    }
    const rel=(pose:Pose):Pose=>({...pose,dx:0,dy:0,s:[pose.s[0]-pose.dx,pose.s[1]-pose.dy,pose.s[2]]})
    const aa=rel(a),bb=rel(b),r=grip(aa,i),s=grip(bb,i)
    const armSlice=(pose:Pose,t:Point,f:number)=>axis(shoulder(pose.s,sides[i]).map((x,j)=>t[j]+f*(x-t[j])) as Point)
    const parts=[hull(r.hand[0],s.hand[0]),hull(r.hand[1],s.hand[1])]
    for(let n=0;n<32;n++){
      const slice=(pose:Pose,t:Point)=>hull(armSlice(pose,t,n/32),armSlice(pose,t,(n+1)/32))
      parts.push(hull(slice(aa,r.t),slice(bb,s.t)))
    }
    const opposite=grip(aa,1-i)
    for(const part of parts){
      assert.ok(part[1]>=front&&[r.post,...r.returns,opposite.post,...opposite.returns].every(o=>separate(part,o)),'pull clash')
    }
    if(!(a.retreat||b.retreat))assert.equal(r.hand[1][4],r.post[1])
  }
  // In world space the two moving arms remain on opposite sides of
  // the midpoint between the moving shoulder centre and grip centre.
  for(const pose of [a,b]){
    const l=grip(pose,0),r=grip(pose,1)
    assert.ok(Math.max(...l.hand.map(h=>h[3]))<Math.min(...r.hand.map(h=>h[0])),'two hands')
  }
}

test('pulls remain held through the 40 normal draw, level traverse and reverse',()=>{
  const path=[{...loose,retreat:60},loose,lastHeld,seated,drawn,ready,parked,
    {...parked,release:24,other:0}, // Insert the keeper here, with the right hand still on its pull.
    {...parked,release:24},{...parked,release:24,retreat:60,s:[parked.s[0],stanceY,shoulderZ] as Point}]
  for(const order of [path,[...path].reverse()]){
    for(const [i,a] of order.slice(0,-1).entries())handStroke(a,order[i+1])
  }
  assert.throws(()=>handStroke(ready,{...parked,s:ready.s}),/reach/)
  assert.throws(()=>handStroke(ready,{...parked,s:[centre+moveEast,transitY,shoulderZ]}),/leaves room/)
})

function transfer(distance=moveEast,shift=p.drawMm){
  const xmin=centre-halfWidth-p.setUncertaintyMm,xmax=centre+halfWidth+p.setUncertaintyMm
  assert.ok(xmin>face.allocationXZMm[0]&&xmax<bayEnd)
  const upper=top+p.longitudinalGrowthMm
  assert.ok(upper<face.allocationXZMm[3])
  const y=back-p.padSettingToleranceMm+shift
  assert.ok(y>mouth,'still recessed')
  free([xmin,mouth,bottom,xmax,drawnFront,upper])
  free([xmin,y,bottom,xmax+distance,face.coreYMm+checks.faceMaximumFromCoreMm+shift,upper])
  const west=xmin+distance,east=xmax+distance
  assert.ok(west>bayEnd&&east<fixtures[3][0],'rest limits')
  // Pin envelope remains clear of the access rectangle, even when closed.
  assert.ok(gateX-bar/2>bayEnd&&gateX+bar/2<west,'west keeper')
  for(const keeper of [fixtures[1],fixtures[2]]){
    assert.ok(keeper[2]<top&&keeper[5]>bottom&&keeper[0]<=west&&keeper[3]>=east)
  }
  return {west,east}
}
test('clear the original bay, enter the retaining cheeks and leave a stop corridor',()=>{
  const park=transfer()
  const secondWindow=south.reserves.find(w=>w.role==='retained-mineral-window-surround'&&w.box[0]===next.box[2])!
  assert.ok(park.east>secondWindow.box[0]&&top>secondWindow.box[1])
  assert.throws(()=>transfer(moveEast-p.landWidthMm/2),/west keeper/)
  assert.throws(()=>transfer(moveEast,20),/fixture clash/)
  assert.throws(()=>transfer(moveEast+30),/fixture clash/)
})

// The proposed west keeper needs a separate positive fixing. This tests
// a normal insertion corridor, not retention or one-handed operation.
function lockStroke(){
  const start=grip({...parked,release:24},0)
  const held=grip(parked,1)
  const at:Point=[gateX,shelfRear+guide+4*bar+palmY/2,gateZ]
  const out:Point=[at[0],at[1]+p.drawMm,at[2]]
  const stop:Box=[gateX-bar/2,shelfRear+guide,gateZ-bar/2,gateX+bar/2,out[1]-palmY/2,gateZ+bar/2]
  assert.ok(stop[1]<drawnBack&&stop[1]+p.drawMm>drawnFront)
  const paths=[stop,hull(palm(at),palm(out)),hull(palm(out),palm(start.t)),
    hull(forearm(parked.s,at,-1),forearm(parked.s,out,-1)),hull(forearm(parked.s,out,-1),start.hand[2])]
  for(const [i,path] of paths.entries()){
    free(path)
    if(i<3)assert.ok(separate(path,person(parked.s)))
    for(const o of [...held.hand,held.post,start.post,...start.returns,...held.returns])assert.ok(separate(path,o),'stop approach')
    assert.ok(path[0]>bayEnd||path[1]>drawnFront)
  }
  assert.ok(reach(parked.s,at)<p.maximumReachMm)
}
test('a west stop has an approach while the opposite pull stays held',lockStroke)

// A single axial stroke reserves the driver AND the measured loose stack.
// It gives no credit for hex-bit retention or catching a free sleeve.
function toolPass(standoff:number,stroke:number,restore=false){
  const operator:Point=[centre,standoff,shoulderZ]
  const toolRear=mouth+p.washerStackMm+p.washerStackToleranceMm+8+p.toolLengthMm
  const twoHands=grip(seated,0)
  const handles=sides.flatMap((_,i)=>{
    const h=grip(seated,i)
    return [h.post,...h.returns]
  })
  assert.ok(stroke>p.screwLengthMm+p.screwLengthToleranceMm+p.washerStackMm+p.washerStackToleranceMm)
  free(person(operator))
  const removal:string[]=[]
  for(const retainer of restore?[...g.retainers].reverse():g.retainers){
    const [x,z]=retainer.centreXZMm
    const tool:Box=[x-p.toolRadiusMm,mouth,z-p.toolRadiusMm,x+p.toolRadiusMm,toolRear+stroke,z+p.toolRadiusMm]
    const hand:Point=[x,toolRear-75/2,z], out:Point=[x,hand[1]+stroke,z]
    assert.ok(reach(operator,hand)<=p.maximumReachMm&&reach(operator,out)<=p.maximumReachMm)
    const last=retainer.id==='centre-datum',side=x<centre?-1:1
    const paths=[tool,hull(palm(hand),palm(out)),hull(forearm(operator,hand,side),forearm(operator,out,side))]
    for(const [i,path] of paths.entries()){
      free(path)
      if(i<2)assert.ok(separate(person(operator),path),'driver to body')
      for(const other of [...handles,...(last?twoHands.hand:[])])assert.ok(separate(path,other),'driver interference')
    }
    removal.push(retainer.id)
  }
  return removal
}
test('normal approach at each of five retainers keeps a hand free to hold the last pull',()=>{
  assert.throws(()=>toolPass(g.bodyCentreXYMm[1],30),/driver to body/)
  assert.throws(()=>toolPass(stanceY,20))
  const release=toolPass(stanceY,30)
  assert.equal(release.at(-1),'centre-datum')
  assert.deepEqual(toolPass(stanceY,30,true),[...release].reverse())
})
