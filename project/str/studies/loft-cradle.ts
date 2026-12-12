import assert from 'node:assert/strict'
import { ringRoofHeight } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import { raisedRoute, loftTrial } from './raised-loft-route.js'

type Fit=Parameters<typeof raisedRoute>[0]
type Box=readonly [number,number,number,number,number,number]
const {min,max,abs,hypot}=Math

export const fixedTrial={
  start:3040, back:3960, post:50, end:4180, outrigger:1200, plate:50,
  mouth:140, cheek:15, low:500, upper:1550, crest:1700, offset:405,
  partLoss:5, placement:5, skewDeg:0.5, handRadius:80, panelKg:27.7,
  trialDensity:650, pushN:30,
}
type Trial=typeof fixedTrial

/** Lean about the longitudinal toe. The trailing corner reaches the
 * opposite low guide and the leading face meets the upper guide.
 * Contact forces use the two actual contact heights and the applied load.
 * Torques in N mm. No friction is credited inside the slot. */
function lean(depth:number,height:number,width:number,crest:number,weight:number,probe:number) {
  assert.ok(width>depth && crest>width && crest<height)
  let a=0,b=Math.PI/4
  for(let i=0;i<60;i++){
    const m=(a+b)/2
    if(depth*Math.cos(m)+crest*Math.tan(m)<width) a=m
    else b=m
  }
  const c=Math.cos(b),s=Math.sin(b)
  const toe=-width/2+depth*c, opposite=depth*s, lever=(height*s-depth*c)/2
  const rise=height*c, topEdge=toe+height*s, centroid=toe+lever
  const upper=(weight*lever+probe*(rise-opposite))/(crest-opposite)
  const lower=upper-probe
  return {angle:b*180/Math.PI,toe,opposite,lever,topEdge,centroid,rise,upper,lower,
    restoringNmm:-weight*lever,freeLeanDeg:Math.atan(depth/height)*180/Math.PI}
}

/** Cradle coordinates are absolute in plan, relative to the deck in Z.
 * Existing conditional holder and its final alignment are discarded. */
export function fixedCradle(b:Fit,q:Trial=fixedTrial) {
  assert.ok(Object.keys(fixedTrial).every(k=>{
    const v=q[k as keyof Trial]
    return Number.isFinite(v)&&v>0
  }),'Missing cradle solid')
  const s=raisedRoute(b,1250), a=loftTrial, p=b.carton
  const {deck}=b, {x,y}=s.fixture, axis=s.lanes[1], R=a.bodyRadius, d=q.offset
  const half=q.mouth/2, side=half+q.cheek, err=q.partLoss+q.placement
  const [west,south,east,north]=s.bay
  const heel=q.back+q.post
  assert.ok(q.start<q.back && q.back<heel && heel<q.end && q.low>q.plate && q.crest>q.upper
    && q.upper>q.low && q.outrigger/2>side && q.partLoss<q.cheek,'Invalid cradle')
  const parts:{id:string,box:Box,kg:number}[]=[]
  const add=(id:string,box:Box)=>{
    const [u,v,z,j,k,h]=box
    assert.ok(u<j && v<k && z<h)
    parts.push({id,box,kg:(j-u)*(k-v)*(h-z)*q.trialDensity/1e9})
  }
  add('sole',[q.start,y-side,0,heel,y+side,q.plate])
  add('cross foot',[heel,y-q.outrigger/2,0,q.end,y+q.outrigger/2,q.plate])
  add('end post',[q.back,y-side,q.plate,heel,y+side,q.crest])
  for(const sign of [-1,1]){
    const u=y+sign*half,v=y+sign*side
    add('low '+sign,[q.start,min(u,v),q.plate,q.back,max(u,v),q.low])
    add('high '+sign,[q.start,min(u,v),q.upper,q.back,max(u,v),q.crest])
  }
  const under=(x:number,y:number)=>ringRoofHeight(s.profile.roof,x,y)-s.profile.vertical-deck
  const roofMargin=min(...parts.map(({box:[x,y,,j,k,h]})=>min(under(x,y),under(j,k))-h))-a.verticalError
  const footprint=min(south<y ? y-south : 0,north-y)-q.outrigger/2-err
  assert.ok(min(roofMargin,footprint,east-q.end-err,q.start-west-err)>0,'Stand meets deck guard or roof')

  // Turn completely before entering the open end. During insertion bound
  // carton skew separately from lateral centre error and part position.
  const initialX=axis+a.handlerOffset+R
  const yaw=q.skewDeg*Math.PI/180
  assert.ok(yaw<Math.atan(p.depth/p.width),'Unbounded approach skew')
  const projectedY=(p.width*Math.sin(yaw)+p.depth*Math.cos(yaw))/2
  const projectedX=(p.width*Math.cos(yaw)+p.depth*Math.sin(yaw))/2
  const margins={
    preturn:q.start-initialX-err, throat:half-projectedY-err,
    end:q.back-x-projectedX-err, seat:x-projectedX-q.start-err, lift:p.lift-q.plate-a.verticalError,
    low:q.plate+a.gripAboveBase-q.handRadius-q.low-a.verticalError,
    high:q.upper-a.shoulder-q.handRadius-a.verticalError,
    stop:q.back-x-max(R,a.halfShoulder+q.handRadius)-err,
    worker:d-R-side-err, guard:min(north-y,y-south)-d-R-err,
    withdrawal:q.start-axis-R-err,
  }
  assert.ok(min(...Object.values(margins))>0,'Fixed part intersects insertion, grip or retreat')
  const reach=hypot(d-p.depth/2+a.handError,a.shoulder-q.plate-a.gripAboveBase+a.handError)
  assert.ok(reach<a.reach,'Release out of reach')

  // Roll-only trial after square seating. Sweep both extremes of a
  // symmetric width and elevation departure. Reflected lean is identical.
  const force=q.panelKg*9.81
  const rolls=[-1,1].flatMap(side=>[-1,1].map(z=>{
    const width=q.mouth+side*2*q.partLoss, height=q.crest-q.plate+z*2*q.partLoss
    const v=lean(p.depth,p.height,width,height,force,q.pushN)
    assert.ok(v.opposite<q.low-q.plate-2*q.partLoss && v.rise>height)
    return {...v,width,height}
  }))
  // The dimensional carton specification does not locate its actual mass.
  // These are isolated perturbations of the toe moment, not the handover.
  function balanceAt(offset:number,height:number) {
    assert.ok(abs(offset)<p.depth/2 && height>0 && height<p.height)
    return min(...rolls.map(v=>{
      const rad=v.angle*Math.PI/180
      return force*((p.depth/2-offset)*Math.cos(rad)-height*Math.sin(rad))
    }))
  }
  const lowOnly=lean(p.depth,p.height,q.mouth,q.low-q.plate,force,q.pushN)
  const maxAngle=max(...rolls.map(v=>v.angle))*Math.PI/180
  // Include a common shift of the throat. The crest and bottom constrain
  // all intermediate positions, even before both opposite edges engage.
  const topBound=half+q.partLoss+(p.height-q.crest+q.plate+2*q.partLoss)*Math.tan(maxAngle)
  const bodyGap=d-R-q.placement-topBound
  assert.ok(bodyGap>0 && rolls.every(r=>r.restoringNmm>0 && r.upper>0 && r.lower>0),
    'No unloaded return or insufficient clearance under lean')

  // Convex hull of the narrow sole and wide rear cross-foot. Conservatively
  // count only the package against overturning and sliding. Empty frame
  // weight acts on the centreline and provides additional restoring moment.
  const stockKg=parts.reduce((a,p)=>a+p.kg,0)
  const stockX=parts.reduce((a,p)=>a+p.kg*(p.box[0]+p.box[3])/2,0)/stockKg
  const left=q.start+q.partLoss, right=heel+q.partLoss, dx=x-q.placement-left
  const halfSupport=side-q.partLoss+dx/(right-left)*(q.outrigger/2-side)
  assert.ok(left<stockX && stockX<q.end-q.partLoss && 0<dx && dx<right-left)
  // Even use the full top overhang for the centre, at full push height.
  const pushed=topBound+q.pushN*(q.plate+q.partLoss+p.height)/force
  const overturnMargin=halfSupport-pushed
  const frictionNeed=q.pushN/force
  const arm=max(...parts.filter(p=>p.id.startsWith('high ')).map(p=>(p.box[3]-p.box[0])/2000))
  const highSelfNm=parts.find(p=>p.id==='high 1')!.kg*9.81*arm
  const floorN=stockKg*9.81+force
  const railDemandN=max(...rolls.map(v=>v.upper))
  const rootDemandNm=railDemandN*(q.back-x+q.placement)/1000
  assert.ok(overturnMargin>0,'Lateral probe outside support polygon')

  assert.ok(d>=a.handlerOffset && x-q.start>p.width/2 && d-p.depth/2>q.handRadius
    && q.partLoss<q.plate && q.placement<q.mouth/2 && q.low+a.verticalError<q.upper)
  const entry=s.path.length-5
  assert.deepEqual(s.path[entry],[axis,y,180,deck+p.lift])
  const path=[
    [axis,180,a.handlerOffset,p.lift,0],
    [axis,90,a.handlerOffset,p.lift,0],
    [axis,0,a.handlerOffset,p.lift,0],
    [axis,0,d,p.lift,0],
    [x,0,d,p.lift,0],
    [x,0,d,q.plate,0],
    [x,0,d,q.plate,d-p.depth/2],
  ]
  // Four hands stay at the authored grips until the bottom is supported.
  // Then they move straight out through the slot to the shoulder line.
  function pose(i:number,t:number) {
    assert.ok(path[i+1] && 0<=t && t<=1)
    const [px,heading,offset,z,release]=path[i].map((v,k)=>v+t*(path[i+1][k]-v))
    const angle=heading*Math.PI/180, sn=Math.sin(angle),cs=Math.cos(angle)
    const at=(side:number,along:number,cross:number)=>[px+side*along*sn+cross*cs,y+side*along*cs-cross*sn]
    const handlers=[-1,1].map(sign=>({
      centre:at(sign,offset,0),
      hands:[-1,1].map(j=>[...at(sign,p.depth/2+release,j*a.halfShoulder),deck+z+a.gripAboveBase]),
      shoulders:[-1,1].map(j=>[...at(sign,offset,j*a.halfShoulder),deck+a.shoulder]),
    }))
    return {x:px,y,z:deck+z,d:heading,handlers}
  }
  // Switch the vertical cut only at the seated, still gripped pose.
  // Nominal symmetric reactions form an affine family throughout the
  // handover. No balancing guide force, impact or hand strength assumed.
  function handoff(fraction:number) {
    assert.ok(Number.isFinite(fraction) && fraction>=0 && fraction<=1)
    const at=pose(4,1)
    assert.ok(at.x===x && at.y===y && at.z===deck+q.plate)
    const hands=at.handlers.flatMap(h=>h.hands.map(([u,v])=>({x:u,y:v,n:force*(1-fraction)/4})))
    const bed={x,y,n:force*fraction}
    return {hands,bed}
  }
  const join=entry-1
  assert.deepEqual(s.path[join],[axis,s.c.y-300,180,deck+p.lift])
  // North handler clears the whole route and steps aside at ground level.
  // Only then does the south handler leave the now occupied bay.
  const retreats=[1,-1].map(sign=>{
    const approach=[[x,y+sign*d,deck],[axis,y+sign*d,deck],[axis,s.c.y-300,deck]]
    const ground=s.path[0]
    const count=2+join+(sign===1 ? 1:0)
    const at=(segment:number,t:number)=>{
      assert.ok(segment>=0 && segment<count && t>=0 && t<=1)
      if (segment<2) return approach[segment].map((v,i)=>v+t*(approach[segment+1][i]-v))
      if (segment===2+join) return [ground[0]+t*(2060-ground[0]),ground[1],0]
      const v=s.pose(join-(segment-2)-1,1-t)
      return [v.x,v.y,v.z-p.lift]
    }
    return {count,at}
  })
  // When the second handler descends the first waits east at ground.
  // Check that the first gate stays away from the descending western lane.
  const separation=min(2*d,x-axis,2060-s.lanes[0])-2*R-err
  assert.ok(separation>0 && s.heightMargin>0 && s.path[0][1]+R+err<s.c.y-100)
  return {route:s,settings:q,entry,parts,path,pose,handoff,retreats,stockKg,stockX,roofMargin,footprint,margins,reach,rolls,
    balanceAt,lowOnly,topBound,bodyGap,highSelfNm,floorN,halfSupport,pushed,overturnMargin,frictionNeed,railDemandN,rootDemandNm,separation,
    fixedToHouse:false,releaseProved:false,handlingProved:false,strengthAccepted:false}
}
