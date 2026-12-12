import assert from 'node:assert/strict'
import { ringRoofHeight } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import type { deriveNorthRoofFit } from './north-roof-fit.js'

type Fit = Awaited<ReturnType<typeof deriveNorthRoofFit>>
type Position = readonly [number,number]
export const loftTrial = {
  going:255, setback:50, apron:40, loftFloor:300, extraLip:0, headerOffset:200, guard:90, edgeError:10, verticalError:20,
  mechanism:'fixed', revealEnd:410, wellWrap:true, bridgeBottom:4450, bridgeDepth:250,
  bodyRadius:300, bodyHeight:2000, handlerOffset:365, shoulder:1250, halfShoulder:200, gripAboveBase:780,
  reach:625, handError:20, baySouth:1425, bayDepth:1450, tongueGap:0, holderDepth:140, releaseOffset:397.5,
}
type Trial = typeof loftTrial
const centres = [1204,2043] as const
const minimum = Math.min

/** Both storeys take the same new tread, south apron and opening.
 * Check conflicts at the header, west wall and window before solving a route. */
function cut(b:Fit,q:Trial) {
  const {windows,grille,guard,facts,axes,southHeader,groundCeiling}=b.stairSource
  const {first,deck,yTurn,west,east,landing,steps}=b
  assert.deepEqual(axes,[4332.5,7257.5])
  assert.equal(southHeader.a[1],axes[0])
  assert.deepEqual(guard.finishedAperture,[west,b.yStart,east-west,b.yNorth-b.yStart])
  const y=yTurn-(steps-1)*q.going, shift=y-b.yStart
  // Transform both stair guards. The three entrance-void guards stay put.
  const original=[
    ['stair-east-edge',[2817.5,4432.5,50,4323]],['entry-void-west',[4835,429.5,50,2305.5]],
    ['entry-void-east',[7115,429.5,50,2305.5]],['entry-void-north',[4885,2735,2230,50]],
    ['stair-top-return',[2747.5,4112.5,120,40]],
  ] as const
  assert.deepEqual(guard.firstFloorGuards,original,'Changed first-floor guards')
  const firstGuards=original.map(([id,[x,a,w,d]])=>({id,rect:[x,id.startsWith('stair-') ? a+shift : a,
    x+w,id==='stair-top-return' ? a+d+shift : a+d]}))
  assert.ok(firstGuards.every(g=>g.rect[3]>g.rect[1] && g.rect[0]>east-b.railProjection+q.edgeError))
  const [header,mid]=[y-q.headerOffset,axes[1]]
  const rises=[first/(2*steps),(deck-first)/(2*steps)]
  const flights=rises.map(rise=>{
    const pitch=Math.atan(rise/q.going)
    assert.ok(pitch<=42*Math.PI/180 && rise>=150 && rise<=220 && q.going>=220 && q.going<=300
      && 2*rise+q.going>=550 && 2*rise+q.going<=700,'Stair proportions')
    return {rise,pitch:pitch*180/Math.PI,waist:rise+facts.waistNormalMm/Math.cos(pitch)+facts.finishDepthMm}
  })
  const thickEdge=y-q.setback+q.edgeError+q.extraLip
  const nib=minimum(...rises)-q.apron-q.verticalError
  assert.ok(thickEdge<y && nib>0 && deck-q.loftFloor>b.stockZ,'Deck edge enters stair or wall')
  const headerGap=y-header-southHeader.section.widthMm/2-q.edgeError
  assert.ok(headerGap>0,'Header projects beyond flight nose')
  const frame=grille.windowFrame.maximumCompleteRoomwardExtent
  assert.deepEqual([frame,...grille.guard.completeEW],[360,372.5,402.5])
  const guardGap=q.revealEnd-grille.guard.maximumDepth-frame-q.edgeError
  const revealGap=west-q.revealEnd-q.edgeError
  assert.ok(revealGap>0 && guardGap>0 && q.revealEnd>=grille.guard.completeEW[1],'Reveal hits stair or glazing')
  const openings=['GROUND','FIRST'].flatMap((level,i)=>[1,2].map(k=>{
    const w=windows[level].find((a:{id:string})=>a.id==='west-window-'+k)
    const [s,n]=[w.centre-w.width/2,w.centre+w.width/2]
    const sill=i*first+w.sill, head=i*first+w.head
    assert.deepEqual([s,n],k===1?[4100,5100]:[6900,7900])
    assert.ok(k===1 ? s<header && header<n : s<mid && mid<n)
    if (k===1) assert.ok((i===0 ? groundCeiling : deck-q.loftFloor)-q.verticalError>head,'Header over window')
    return {level,k,s,n,sill,head}
  }))
  const [near,far]=openings.slice(-2)
  const rad=20*Math.PI/180, pivot=far.sill+15+60, h=(far.head-far.sill)/2-75
  const tiltPenetration=(landing-pivot)*Math.tan(rad)-(west-frame)
  const firstTread=first+flights[1].rise
  assert.ok(far.s<yTurn && yTurn<far.n && landing>pivot && pivot+h*Math.cos(rad)>landing && tiltPenetration>0)
  assert.ok(y<near.n-75 && y>=near.s+75 && near.sill+75>firstTread && near.sill+75+h<firstTread+2000)
  if (q.mechanism!=='fixed') throw Error('Tilt intersects first tread user and midlanding')
  // Bridge inboard of the grille, supported only at new end shoes on solid jambs.
  const beam=[far.s-250,far.n+250]
  const upperFlightUnder=landing-(yTurn-beam[0])/q.going*flights[1].rise-flights[1].waist
  const bridgeTop=q.bridgeBottom+q.bridgeDepth
  const bridgeAbove=upperFlightUnder-bridgeTop-q.verticalError
  const bridgeBelow=q.bridgeBottom-first/2-b.carton.height-b.carton.lift-q.verticalError
  const shoeGap=minimum(far.s-beam[0]-200,beam[1]-far.n-200)-q.edgeError
  assert.ok(bridgeAbove>0 && bridgeBelow>0 && shoeGap>0,'Jamb bridge outside stacked gap')
  // Seated clearance cannot license the source removal motion.
  const release=grille.supportEnquiry
  assert.deepEqual(release.frontReleaseHeadZ,[1825,1875])
  const releaseIntrusion=q.revealEnd+release.firstPanelTranslationEast-west
  const belowLanding=first/2-grille.guard.bottom
  assert.ok(releaseIntrusion>0 && belowLanding>0 && release.legsY[1]>=yTurn && release.legsY[1]<b.yNorth)
  return {y,shift,firstGuards,releaseIntrusion,belowLanding,header,headerGap,mid,flights,nib,thickEdge,openings,revealGap,guardGap,tiltPenetration,
    firstContactDeg:Math.atan((west-frame)/(landing-pivot))*180/Math.PI,
    beam,bridgeAbove,bridgeBelow,shoeGap,bridgeTop}
}

// Heading clockwise from north, carton bottom, both shoulder centres and
// four grip points follow one rigid path. Feet use the containing tread.
// Approach ramps are continuous from one going before the first riser.
type Pose = readonly [number,number,number,number]
function itinerary(b:Fit,q:Trial,c:ReturnType<typeof cut>,lanes:number[]) {
  const {y}=c, {yTurn,carton,first,deck}=b
  const {lift}=carton
  const [l,r]=lanes,[u,v]=centres
  const [south,north]=[4050,7949]
  const path:Pose[]=[[l,y-700,0,lift]]
  const ramps=new Map<number,{sign:number,origin:number,base:number,rise:number}>()
  const at=(x:number,y:number,d:number,z:number)=>path.push([x,y,d,z+lift])
  for (const i of [0,1]) {
    const base=i*first,mid=i===0?first/2:b.landing,top=i===0?first:deck
    const rise=c.flights[i].rise
    ramps.set(path.length-1,{sign:1,origin:y,base,rise})
    at(l,yTurn+300,0,mid)
    at(u,yTurn+300,0,mid)
    at(u,north,0,mid)
    at(u,north,90,mid)
    at(v,north,90,mid)
    at(v,north,180,mid)
    at(v,yTurn+300,180,mid)
    at(r,yTurn+300,180,mid)
    ramps.set(path.length-1,{sign:-1,origin:yTurn,base:mid,rise})
    at(r,y-300,180,top)
    if (i===0) {
      at(v,y-300,180,top)
      at(v,south,180,top)
      at(v,south,270,top)
      at(u,south,270,top)
      at(u,south,360,top)
      at(u,y-300,360,top)
      at(l,y-300,360,top)
    }
  }
  at(r,2150,180,deck)
  at(r,2150,90,deck)
  at(3540,2150,90,deck)
  at(3540,2150,0,deck)
  at(3540,2150,0,deck-lift)
  function pose(segment:number,t:number) {
    assert.ok(path[segment+1] && t>=0 && t<=1)
    let [x,y,d,z]=path[segment].map((a,i)=>a+t*(path[segment+1][i]-a))
    const turn=(path[segment+1][2]-path[segment][2]+540)%360-180
    d=path[segment][2]+t*turn
    const f=ramps.get(segment)
    const clip=(h:number)=>Math.max(0,minimum(b.steps,h))
    const pitch=(y:number)=>f ? clip(1+f.sign*(y-f.origin)/q.going) : 0
    if (f) z=f.base+pitch(y)*f.rise+lift
    const a=d*Math.PI/180,dx=Math.sin(a),dy=Math.cos(a)
    const deckLeg=segment>=path.length-6
    const level=deckLeg ? deck : z-lift
    const spacing=segment===path.length-2 ? q.handlerOffset+t*(q.releaseOffset-q.handlerOffset) : q.handlerOffset
    const handlers=[-1,1].map(side=>{
      const offset=side*spacing, p=x+dx*offset,s=y+dy*offset
      // A handler can still be on the adjacent tread during the lateral
      // shift. Bound its height separately from the carton ramp.
      const left=p<(b.west+b.east)/2
      const station=left ? clip(1+(s-c.y)/q.going) : b.steps+clip(1+(yTurn-s)/q.going)
      const options=c.flights.map(({rise},i)=>({pitch:i*first+station*rise,tread:i*first+Math.floor(station)*rise}))
      const [floor]=options.sort((a,b)=>Math.abs(a.pitch-level)-Math.abs(b.pitch-level))
      assert.ok(Math.abs(floor.pitch-level)<=q.releaseOffset*c.flights[0].rise/q.going+1e-8,'Handler changes level')
      const hands=[-1,1].map(hand=>{
        const shift=hand*q.halfShoulder
        return [x+dy*shift+side*dx*carton.depth/2,y-dx*shift+side*dy*carton.depth/2,z+q.gripAboveBase]
      })
      return {centre:[p,s],floor,hands,shoulders:hands.map(h=>[h[0]+side*dx*(spacing-carton.depth/2),
        h[1]+side*dy*(spacing-carton.depth/2),floor.pitch+q.shoulder])}
    })
    return {x,y,d,z,handlers}
  }
  return {path,pose}
}

export function raisedRoute(b:Fit,lift:number,q=loftTrial) {
  assert.ok(Object.keys(loftTrial).every(k=>{
    const v=q[k as keyof Trial]
    return typeof v===typeof loftTrial[k as keyof Trial] && (typeof v!=='number' || (Number.isFinite(v) && (v>0 || (v===0 && (k==='extraLip'||k==='tongueGap'||k==='guard')))))
  }),'Invalid route settings')
  const c=cut(b,q)
  const {guard,groundCeiling}=b.stairSource
  const {west,east,carton,railProjection,first,deck,yTurn}=b
  const {profile,head}=b.raisedSuccessor(lift)
  const {roof}=profile
  const e=q.edgeError, [l,r]=guard.wellX, d=q.handlerOffset
  const R=q.bodyRadius, radius=R+d, payload=Math.hypot(carton.width,carton.depth)/2
  const wrap=q.wellWrap?guard.midlandingUTurnRadius+guard.handrail.diameter/2:
    guard.stairRailSouthExtension+guard.handrail.diameter/2
  const minX=west+railProjection+e, maxX=east-railProjection-e
  const firstStop=b.yStart-b.handoff+18
  const handoff=c.y-firstStop-2*e
  const south=[firstStop+e,c.y-wrap-e], north=[yTurn+wrap+e,b.yNorth-railProjection-e]
  assert.ok(handoff>=1100 && north[1]-north[0]>=1100,'Landing below 1100')
  const lanes=[(minX+l-e)/2,(r+e+maxX)/2]
  const [L,H]=lanes,[u,v]=centres
  // Turn in place about two distinct pivots then translate across the flat.
  // Each rotating worker follows a semicircle pair of quarter arcs. During
  // lateral shifts, the panel clears the rail end before either lane changes.
  const radiusMargin=minimum(u-minX,maxX-v,4050-south[0],south[1]-4050,7949-north[0],north[1]-7949)-radius
  const shiftMargin=minimum(l-e-u,v-r-e)-R
  const straight=minimum(L-minX,maxX-H)-Math.max(R,carton.width/2)
  const endClear=300-wrap-e-carton.depth/2
  const bodyToPanel=d-R-carton.depth/2
  assert.ok(minimum(radiusMargin,shiftMargin,straight,endClear,bodyToPanel)>0 && radius>=payload,'Team or rail clash')
  const walk=minimum(profile.walkClear,profile.turnClear)-q.verticalError
  const pitch=minimum(...c.flights.map(f=>deck-first-f.waist))
  const stairSpace=minimum(pitch,groundCeiling,deck-q.loftFloor-first)
  const limit=carton.height+carton.lift+q.verticalError
  // The upper-west ascent ends below the turn. The upper return reaches
  // deck level. Over this complete stair rectangle the west face controls.
  assert.ok(b.shell-b.yNorth>east && c.y>east)
  const ceiling=(x:number,y:number)=>ringRoofHeight(roof,x,y)-roof.buildDepth
  const routed=minimum(ceiling(H+carton.width/2+e,c.y)-deck,profile.turnClear,stairSpace)-limit
  const freeRail=ceiling(east-railProjection,c.y)-deck-limit
  assert.ok(Math.abs(freeRail-profile.railEdgeClear+limit)<1e-7)
  const aperture=[west,c.y,east,b.yNorth]

  const dz=Math.max(...c.flights.map(f=>f.rise))
  const verticalShift=d*dz/q.going
  const grasp=q.gripAboveBase+carton.lift
  const gripRange=[minimum(grasp-verticalShift,q.gripAboveBase),grasp+verticalShift+dz]
  const drop=Math.max(...gripRange.map(h=>Math.abs(h-q.shoulder)))
  const reachNeed=Math.hypot(d-carton.depth/2+q.handError,drop+q.handError)
  const treadGap=carton.lift-dz*carton.depth/(2*q.going)-q.verticalError
  assert.ok(q.halfShoulder<R && q.halfShoulder<carton.width/2 && q.reach>=reachNeed && treadGap>0,'Grip or tread conflict')
  const bay=[1450,q.baySouth,4650,q.baySouth+q.bayDepth] as const
  const tongue=[east-1100,bay[3]+q.tongueGap,east,c.y] as const
  const [a,s,h,n]=bay, [w,,j]=tongue, g=q.guard
  const guards=[
    [a-g,s-g,a,n+g],[h,s-g,h+g,n+g],[a,s-g,h,s],
    [a,n,w-g,n+g],[j+g,n,h,n+g],[w-g,n,w,c.y],[j,n,j+g,c.y],
  ]
  assert.ok(g>=railProjection && guards.every(([a,b,c,d])=>c>a && d>b) && h+g+e<b.stairSource.void[0]
    && n+g+e<b.court && j+g+e<b.court && tongue[1]===n && c.y-n>1100,'Deck seam, void or guard')
  const bayMargin=minimum(H-a,h-3540,2150-s,n-2150)-radius-e
  const throatMargin=minimum(H-w,j-H)-carton.width/2-e
  const hold=q.releaseOffset, holderWidth=850, finalAisle=minimum(n-2150,2150-s)-hold-R-e
  const retreat=minimum(finalAisle,hold-R-q.holderDepth/2-e,3540-holderWidth/2-H-R-e)
  assert.ok(q.holderDepth>carton.depth+2*e && minimum(bayMargin,throatMargin,retreat)>0,'Team, guard or exit lost')
  // Both quarter turns are inside the bay. At these x/y, d = min(x,y).
  // The ring underside minimum over a rectangle occurs at an endpoint
  // of this distance interval, including the inward side of the ridge.
  function reserve(rect:readonly number[],z:number) {
    const [a,b,c,d]=rect
    return minimum(ceiling(a,b),ceiling(c,d))-deck-z-q.verticalError
  }
  assert.ok(2*q.halfShoulder<carton.width && q.bodyHeight>=q.shoulder && q.bodyRadius>=q.halfShoulder
    && d<=hold && hold-e>q.holderDepth/2+R && n<firstStop && s>0,'Invalid handler or bay')
  const walkingBay=reserve(bay,q.bodyHeight), walkingTongue=reserve(tongue,q.bodyHeight)
  const panelBay=reserve([H-payload-e,2150-payload-e,3540+payload+e,2150+payload+e],carton.height+carton.lift)
  const tongueCarry=reserve([H-carton.width/2-e,n,H+carton.width/2+e,c.y],carton.height+carton.lift)
  const landingAbove=minimum(walk,walkingBay,walkingTongue)
  const heightMargin=minimum(landingAbove,routed,panelBay,tongueCarry)
  const minFreeLift=Math.ceil(lift-freeRail)
  const fixtureReach=Math.hypot(hold-carton.depth/2+q.handError,q.shoulder-q.gripAboveBase+q.handError)
  assert.ok(fixtureReach<=q.reach,'Holder reach')
  // First and second storey entry strips are fixed, including the 18 mm
  // baseboard and the recessed Study frame. Clip no part of the traced team.
  assert.ok(c.y-700-radius>firstStop+e && u<r && v>l && n+radius<4050 && q.going<=300)
  assert.ok(minimum(...c.flights.map(f=>deck-first-f.waist-q.bodyRadius*f.rise/q.going))
    >q.bodyHeight+q.verticalError,'Handler head meets upper stair')
  const fixture={x:3540,y:2150,width:holderWidth,depth:q.holderDepth,stopHeight:600,loadN:27.70*9.81}
  assert.ok(fixture.stopHeight<q.gripAboveBase && fixture.width>carton.width+2*e)
  const path=itinerary(b,q,c,lanes)
  const retreatRoutes=[1,-1].map(side=>[[3540,2150+side*hold],[H,2150+side*hold],[H,c.y]] as Position[])
  return {lift,profile,head,c,aperture,lanes,handoff,guardHeight:1100,fixture,guards,bay,tongue,retreatRoutes,
    margin:{radiusMargin,shiftMargin,straight,endClear,bodyToPanel,bayMargin,throatMargin,retreat},
    gripRange,reachNeed,fixtureReach,treadGap,pitch,stairSpace,walk,routed,freeRail,minFreeLift,
    walkingBay,walkingTongue,panelBay,tongueCarry,heightMargin,...path,
    structureAccepted:false,physicalHandlingProved:false,adopted:false}
}
