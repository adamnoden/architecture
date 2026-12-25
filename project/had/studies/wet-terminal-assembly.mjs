// Independent finite-envelope account for the 620 mm retained Utility removal.
// Segment to AABB minimum uses piecewise quadratics (not just sample points).
import assert from 'node:assert/strict'
const finite3 = p => p.length===3 && p.every(Number.isFinite)
export function segmentBoxGap(a,b,box,radius=0) {
  assert(finite3(a)&&finite3(b)&&box.length===6&&box.every(Number.isFinite)&&box.slice(3).every(d=>d>0)&&radius>=0)
  const d=b.map((v,i)=>v-a[i]),hi=box.slice(3).map((v,i)=>box[i]+v)
  const cuts=[0,1]
  for(let i=0;i<3;i++) if(d[i]!==0) for(const e of [box[i],hi[i]]) {
    const t=(e-a[i])/d[i]
    if(t>0&&t<1) cuts.push(t)
  }
  cuts.sort((a,b)=>a-b)
  const value=t=>Math.hypot(...a.map((v,i)=>Math.max(box[i]-(v+t*d[i]),v+t*d[i]-hi[i],0)))
  let best=Math.min(...cuts.map(value))
  for(let j=1;j<cuts.length;j++){
    const lo=cuts[j-1],up=cuts[j],mid=(lo+up)/2
    let q=0,p=0
    for(let i=0;i<3;i++){
      const m=a[i]+mid*d[i],edge=m<box[i]?box[i]:m>hi[i]?hi[i]:null
      if(edge!==null){q+=d[i]*d[i];p+=d[i]*(a[i]-edge)}
    }
    if(q>0)best=Math.min(best,value(Math.max(lo,Math.min(up,-p/q))))
  }
  return best-radius
}
export function tubeBoxGap(points,box,radius) {
  assert(points.length>=2)
  return Math.min(...points.slice(1).map((b,i)=>segmentBoxGap(points[i],b,box,radius)))
}
export function boxGap(a,b) {
  assert(a.length===6&&b.length===6)
  const v=a.slice(0,3).map((x,i)=>Math.max(x-b[i]-b[i+3],b[i]-x-a[i+3]))
  return v.every(x=>x<=0)?Math.max(...v):Math.hypot(...v.map(x=>Math.max(x,0)))
}
function unionTranslation(p,from,to) {
  return [...from.map((v,i)=>p[i]+Math.min(v,to[i])),...p.slice(3).map((v,i)=>v+Math.abs(to[i]-from[i]))]
}
export function compareUtilityRemoval(wide, proposedTubes=[], proposedBoxes=[]) {
  assert.deepEqual(wide.package.slice(3),[620,610,700])
  assert.equal(wide.moves.length,4)
  const first=wide.moves[0]
  const actualStages=wide.moves.slice(1).map((move,i)=>unionTranslation(wide.package,wide.moves[i],move))
  assert.deepEqual(actualStages,wide.stages.map(v=>v.box),'620 mm moving envelope must exactly replay all three source translations')
  assert(wide.release.capturedHeadInitialTravelMM>0)
  const initial=unionTranslation(wide.package,[first[0],first[1],first[2]-wide.release.capturedHeadInitialTravelMM],first)
  const all=[{id:'initial-positive-capture-lift',box:initial,sourceClearance:null},
    ...actualStages.map((box,i)=>({id:'stage-'+(i+1),box,sourceClearance:wide.stages[i].clearanceMM}))]
  const comparisons=all.map(stage=>{
    const tubeMargins=Object.fromEntries(proposedTubes.map(t=>[t.id,tubeBoxGap(t.points,stage.box,t.radius)]))
    const boxMargins=Object.fromEntries(proposedBoxes.map(b=>[b.id,boxGap(b.box,stage.box)]))
    return {...stage,tubeMargins,boxMargins,minimumNewEnvelopeMargin:Math.min(Infinity,...Object.values(tubeMargins),...Object.values(boxMargins))}
  })
  const checked=proposedTubes.length+proposedBoxes.length>0
  const clear=checked&&comparisons.every(c=>c.minimumNewEnvelopeMargin>0)
  return {package:wide.package,initialTravel:wide.release.capturedHeadInitialTravelMM,stages:comparisons,
    sourcePriorStageClearances:wide.stages.map(s=>s.clearanceMM),
    stand:wide.release.stand,standMargins:wide.release.standMargins,sourceSoles:wide.release.contactedLegs,
    newEnvelopeCount:proposedTubes.length+proposedBoxes.length,
    comparedAllFourSweepsAgainstNewComponents:checked,newComponentsDoNotInvadeSweeps:clear,
    actualInstalledKit:null,actualInitialLiftSupportAndLoad:null,physicalRemovalAccepted:false,
    scope:'Recomputed complete source package translations plus conservative initial lift AABB. Prior local source clearances are not fresh physical fit or proof of installed contact.'}
}
