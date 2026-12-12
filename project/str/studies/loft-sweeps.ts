import assert from 'node:assert/strict'
import { ringRoofHeightAtDistance } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import { fixedCradle } from './loft-cradle.js'
import { loftTrial } from './raised-loft-route.js'

type Basis=Parameters<typeof fixedCradle>[0]
type Result=ReturnType<typeof fixedCradle>
type Motion=ReturnType<Result['pose']>
type Box=readonly [number,number,number,number,number,number]
type Solid={id:string,box:Box}
const {min,max,hypot}=Math

/** Construct from the same transformed cut in global XYZ. Reserve the full
 * wall-to-rail depth and rectangular head of each arched opening. Model
 * the upper-floor walking edge and each step with downward waist allowance. */
export function routeSolids(b:Basis,r:Result) {
  const s=r.route,c=s.c,a=loftTrial
  const {deck,first,landing,west,east,yTurn,yNorth,stairSource:{guard,southHeader,groundCeiling}}=b
  const {y}=c,[l,h]=guard.wellX, rail=b.railProjection
  const solids:Solid[]=[]
  const walking=new Set<Solid>()
  function add(id:string,box:Box) {
    assert.ok(box.every(Number.isFinite) && [0,1,2].every(i=>box[i]<box[i+3]),'Invalid solid '+id)
    solids.push({id,box})
  }
  function walked(id:string,box:Box) {
    add(id,box)
    walking.add(solids[solids.length-1])
  }
  for (const w of c.openings) {
    const name=w.level+'-'+w.k
    add('frame-'+name,[220,w.s,w.sill,360,w.n,w.head])
    add('grille-'+name,[a.revealEnd-30,w.s,w.sill,a.revealEnd,w.n,w.head])
  }
  add('west bridge',[west,c.beam[0],a.bridgeBottom,west+100,c.beam[1],c.bridgeTop])
  for(const j of [c.beam[0],c.beam[1]-200]) add('bridge shoe '+j,[262.5,j,a.bridgeBottom-50,west+100,j+200,a.bridgeBottom])
  const reach=guard.stairRailSouthExtension
  add('west rail',[west,y-reach,0,west+rail,yNorth,deck+1100])
  add('east rail',[east-rail,y-reach,0,east,yNorth,deck+1100])
  add('north rail',[west,yNorth-rail,0,east,yNorth,deck+1100])
  add('well',[l,y-100,0,h,yTurn+100,deck+1100])
  for (const {id,rect:[x,y,j,k]} of c.firstGuards) add(id,[x,y,first,j,k,first+1100])
  for(const [i,[x,y,j,k]] of s.guards.entries()) add('loft guard '+i,[x,y,deck,j,k,deck+s.guardHeight])
  add('ground study south stop',[0,3150.5,0,east,b.yStart-b.handoff+18,first])
  add('first bedroom south stop',[0,3150.5,first,east,b.yStart-b.handoff+18,b.stockZ])
  const hx=southHeader.section.widthMm/2
  for(const [i,z] of [first,deck].entries()) {
    const bottom=i ? deck-a.loftFloor : groundCeiling
    walked('header '+i,[southHeader.a[0],c.header-hx,bottom,southHeader.b[0],c.header+hx,z])
    walked('nosings '+i,[west,y-a.setback,z-a.apron,east,y,z])
    const f=c.flights[i],mid=i?landing:first/2,start=i?first:0
    for(let n=0;n<b.steps-1;n++) {
      const heading=y+n*a.going, returning=yTurn-(n+1)*a.going
      const z1=start+(n+1)*f.rise,z2=mid+(n+1)*f.rise
      walked('out '+i+'/'+n,[west,heading,z1-f.waist,l,heading+a.going,z1])
      walked('back '+i+'/'+n,[h,returning,z2-f.waist,east,returning+a.going,z2])
    }
    walked('mid '+i,[west,yTurn,mid-f.waist,east,yNorth,mid])
  }
  walked('first approach',[west,3344.5,groundCeiling,east,y-a.setback,first])
  const [x,k,j,t]=s.bay,[tongueX,,,nose]=s.tongue
  walked('bay',[x,k,deck-a.loftFloor,j,t,deck])
  walked('tongue',[tongueX,t,deck-a.loftFloor,east,nose-a.setback,deck])
  for(const {id,box:[x,y,z,j,k,h]} of r.parts) add('stand '+id,[x,y,deck+z,j,k,deck+h])
  return {solids,walking}
}

/** Axis-aligned extrema over whole intervals, not point occupancy. Motions
 * between yaws are axial translations or a vertical descent at fixed XY.
 * Pitch clips and all hand, arm and centre coordinates are monotone on each
 * such leg. Split into strips to tighten the enclosure at changing levels.
 * A complete rotation disk covers each yaw, including intermediate poses. */
export function sweepRoute(b:Basis,candidate:Result,extra:Solid[]=[]) {
  // Rebuild the named inventory from the live source and authored settings.
  // Never trust a supplied motion closure or a part count as a substitute.
  const r=fixedCradle(b,candidate.settings)
  const inventory=routeSolids(b,r)
  assert.deepEqual(routeSolids(b,candidate),inventory,'Incomplete or altered solid inventory')
  assert.deepEqual(candidate.route.path,r.route.path,'Altered route')
  assert.deepEqual(candidate.path,r.path,'Altered cradle path')
  for(const {box} of extra) assert.ok(box.length===6 && box.every(Number.isFinite) &&
    [0,1,2].every(i=>box[i]<box[i+3]),'Invalid foreign solid')
  const s=r.route,a=loftTrial,{carton:p,deck}=b
  const sole=inventory.solids.find(k=>k.id==='stand sole')!
  const solids=[...inventory.solids,...extra]
  const roof=s.profile.roof,L=roof.shell
  const occupied=[...solids,{id:'parked carton',box:[r.route.fixture.x-p.width/2,2150-r.topBound,
    deck+fixedSupport(),r.route.fixture.x+p.width/2,2150+r.topBound,deck+fixedSupport()+p.height] as Box}]
  function fixedSupport() {return r.parts.find(p=>p.id==='sole')!.box[5]}
  let checked=0,yaws=0,minRoof=Infinity
  let carryIntervals=0
  assert.ok(a.handlerOffset+a.bodyRadius>=hypot(a.handlerOffset,a.halfShoulder)+r.settings.handRadius)
  assert.ok(r.settings.partLoss+r.settings.placement<=a.edgeError)
  function test(name:string,box:Box,parked=false,seating=false) {
    const [x,y,z,j,k,h]=box
    const nearest=(a:number,b:number)=>min(L/2,b,L-a)
    const lo=min(x,y,L-j,L-k)-a.edgeError
    const hi=min(nearest(x,j),nearest(y,k))+a.edgeError
    const margin=min(ringRoofHeightAtDistance(roof,lo),ringRoofHeightAtDistance(roof,hi))-roof.buildDepth-h-a.verticalError
    minRoof=min(minRoof,margin)
    assert.ok(margin>0,'Roof obstruction '+name)
    for(const o of parked ? occupied:solids) {
      const [u,v,w,m,n,d]=o.box
      const gap=max(max(u-j,x-m,v-k,y-n)-a.edgeError,max(z-d,w-h)-a.verticalError)
      if (seating && o===sole) {
        assert.ok(x>=u && j<=m && y>=v && k<=n && z>=d,'Invalid seat descent')
      } else assert.ok(gap>0,name+' intersects '+o.id+' by '+(-gap))
    }
    ++checked
  }
  // Legs below the conservative 500 torso threshold remain gait territory.
  // Check all-height lateral barriers separately from walking surfaces.
  function body(name:string,x:number,y:number,j:number,k:number,z:number,h:number,parked=false) {
    test(name,[x,y,z+500,j,k,h+a.bodyHeight],parked)
    for(const o of solids) {
      if (inventory.walking.has(o)) continue
      const [u,v,w,m,n,d]=o.box
      assert.ok(max(max(u-j,x-m,v-k,y-n)-a.edgeError,max(z-d,w-h-a.bodyHeight)-a.verticalError)>0,
        name+' leg barrier '+o.id)
    }
  }
  function carry(name:string,A:Motion,B:Motion,seating:boolean) {
    ++carryIntervals
    if (Math.abs(A.d-B.d)>0.01) {
      ++yaws
      assert.ok(A.x===B.x && A.y===B.y && A.z===B.z && Math.abs(A.d-B.d)===90)
      const {x,y,z}=A,h=hypot(p.width,p.depth)/2,U=a.handlerOffset+a.bodyRadius
      test(name+' turning load',[x-h,y-h,z,x+h,y+h,z+p.height])
      body(name+' turning pair',x-U,y-U,x+U,y+U,z-p.lift,z-p.lift)
      return
    }
    assert.ok(A.x===B.x || A.y===B.y)
    const across=A.d%180===0
    const [u,v]=across?[p.width/2,p.depth/2]:[p.depth/2,p.width/2]
    test(name+' load',[min(A.x,B.x)-u,min(A.y,B.y)-v,min(A.z,B.z),
      max(A.x,B.x)+u,max(A.y,B.y)+v,max(A.z,B.z)+p.height],false,seating)
    for(const [i,m] of A.handlers.entries()) {
      const n=B.handlers[i],R=a.bodyRadius
      const [x,y]=m.centre,[j,k]=n.centre
      const z=m.shoulders[0][2]-a.shoulder,h=n.shoulders[0][2]-a.shoulder
      body(name+' handler '+i,min(x,j)-R,min(y,k)-R,max(x,j)+R,max(y,k)+R,min(z,h),max(z,h))
      const arm=[...m.hands,...n.hands,...m.shoulders,...n.shoulders]
      const lower=(i:number)=>min(...arm.map(p=>p[i]))-r.settings.handRadius, upper=(i:number)=>max(...arm.map(p=>p[i]))+r.settings.handRadius
      test(name+' arms '+i,[lower(0),lower(1),lower(2),upper(0),upper(1),upper(2)])
    }
  }
  const strips=32
  for(const [id,motion,count] of [['stair',s.pose,r.entry],['seat',r.pose,r.path.length-1]] as const) {
    for(let i=0;i<count;i++) {
      const A=motion(i,0),B=motion(i,1)
      const n=A.d===B.d ? strips : 1
      for(let j=0;j<n;j++) carry(id+i+'/'+j,motion(i,j/n),motion(i,(j+1)/n),id==='seat'&&i>=4)
    }
  }
  for(const [i,trip] of r.retreats.entries()) for(let j=0;j<trip.count;j++) for(let k=0;k<strips;k++) {
    const [x,y,z]=trip.at(j,k/strips),[u,v,w]=trip.at(j,(k+1)/strips)
    const R=a.bodyRadius
    body('return '+i+'/'+j,min(x,u)-R,min(y,v)-R,max(x,u)+R,max(y,v)+R,min(z,w),max(z,w),true)
  }
  return {solidCount:solids.length,checked,yaws,strips,minRoof,carryIntervals}
}
