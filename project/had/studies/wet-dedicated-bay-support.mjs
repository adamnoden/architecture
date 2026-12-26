// Conditional opposed bearing reservation, not rated structural hardware.
import assert from 'node:assert/strict'
export const supportSettings={bay:[12153,-4715,2312,2880],setting:10,edge:35,
 x:[12335,13225],y:[-4430,-1980],size:200,stemX:12650,stationY:[-2300,-2850,-3400,-3950],
 duties:['dhw-hot','dhw-return','heating-flow','heating-return'],feederHalfWidth:190,feederAxisX:14000,
 releaseBodyAllowance:300,stationaryTailAllowanceEach:250,captureAllowanceEach:150}
const f=n=>+n.toFixed(6),end=(r,i)=>r[i]+r[i+2]
const gap=(a,b)=>{const dx=Math.max(a[0]-end(b,0),b[0]-end(a,0)),dy=Math.max(a[1]-end(b,1),b[1]-end(a,1));return dx>0&&dy>0?Math.hypot(dx,dy):Math.max(dx,dy)}
const inside=(r,b)=>Math.min(r[0]-b[0],r[1]-b[1],end(b,0)-end(r,0),end(b,1)-end(r,1))
export function compareWetDedicatedBaySupport(receipt,g,s=supportSettings){
 assert.equal(receipt.constraints.sourceTopology.selectedInterbuildingWetLegs,4)
 assert.deepEqual([...s.duties].sort(),receipt.fan.settings.branches.map(b=>b.id).sort())
 assert(s.x.length===2&&s.y.length===2&&s.stationY.length===4)
 const [x0,x1]=s.x,[y0,y1]=s.y,span=x1-x0,length=y1-y0
 assert(span>0&&length>0&&s.size>0&&s.setting>=0)
 const pads=s.y.flatMap(y=>s.x.map(x=>[x-s.size/2,y-s.size/2,s.size,s.size]))
 const usable=[s.bay[0]+s.edge,s.bay[1]+s.edge,s.bay[2]-2*s.edge,s.bay[3]-2*s.edge]
 const retained=[g.house,g.pavilionWorking,...Object.values(g.protectedPlan).filter(v=>Array.isArray(v)&&v.length===4),...g.walkwayBands,...g.walkwayPosts]
 const padChecks=pads.map((p,id)=>({id,plan:p,insideEdgeReserveMm:f(inside(p,usable)),independentRetainedMarginMm:f(Math.min(...retained.map(r=>gap(p,r)-2*s.setting))),
  feederMarginMm:f(Math.min(...s.stationY.map(y=>gap(p,[s.stemX,y-s.feederHalfWidth,s.feederAxisX-s.stemX,2*s.feederHalfWidth])-s.setting)))}))
 const stationLoadPoints=s.stationY.map((y,i)=>{
  // Unit downward load: simply supported crossmember and two longitudinal
  // spans. No rating, bending/torsion/bracing/lateral or thermal proof.
  const ux=(s.stemX-x0)/span,uy=(y-y0)/length,reactions=[(1-ux)*(1-uy),ux*(1-uy),(1-ux)*uy,ux*uy]
  return {id:s.duties[i],point:[s.stemX,y],insideAxesReserveMm:f(Math.min(s.stemX-x0,x1-s.stemX,y-y0,y1-y)),
   unitDownwardReactions:reactions.map(f),sum:f(reactions.reduce((a,b)=>a+b,0)),noNegativeUnitVerticalReaction:reactions.every(v=>v>=0),
   actualStationaryTailUpperRating:null,actualStationaryTailLowerRating:null,actualMovingCaptureRating:null}
 })
 const oldLengths=receipt.renewal.renewal.perLeg.map(({id,length})=>({id,length,requiredRestLengthMm:length+2*s.setting}))
 const diagonal=Math.hypot(s.bay[2],s.bay[3])
 return {schema:'had-wet-dedicated-bay-support/1',settings:s,pads,padChecks,transverseSpanMm:span,longitudinalSpanMm:length,stationLoadPoints,
  noCantileverVerticalUnitComparison:stationLoadPoints.every(p=>p.insideAxesReserveMm>0&&p.noNegativeUnitVerticalReaction&&p.sum===1),
  padReservationClear:padChecks.every(p=>p.insideEdgeReserveMm>0&&p.independentRetainedMarginMm>0&&p.feederMarginMm>0),
  requiredContinuousStraightMm:2*s.stationaryTailAllowanceEach+s.releaseBodyAllowance+2*s.captureAllowanceEach,
  catalogues:{source:'G108 exact Conex >B< Press P4330 p27 screen, not chosen fittings',
   union22:{code:'P4330 02200000',length:89,af:[31,41]},union15:{code:'P4330 01500000',length:78.5,af:[25,30.5]},matching32:null,
   bodyReservesMm:[f(s.releaseBodyAllowance-89),f(s.releaseBodyAllowance-78.5)],
   actualWrenchCounterholdPressAndPilotSweeps:null,actualLoadRatingAllFour:null},
  oldRest:{lengths:oldLengths,grossDiagonalMm:f(diagonal),fitsBayEvenOnDiagonal:oldLengths.every(v=>v.requiredRestLengthMm<=diagonal),oldRestRetiredForComparison:true,actualShorterSpoolOrExternalRest:null},
  sequence:['Isolate both ends independently, cool, drain, prove zero energy; retain relief.',
   'Capture both stationary tails positively on separately supported crossmembers.',
   'Engage independent moving capture and drive before releasing joints.',
   'Counterhold and withdraw to a supported first rest; cap and contain inventory.',
   'Reverse supported sequence; pressure-test and restore individually.'],
  actual:{foundation:null,frameAndBracing:null,thermalMovement:null,tailThrustAndInventory:null,stationaryCaptureRatings:null,movingCaptureRatings:null,tools:null,installedFittingAndSeals:null,positiveReceiver:null,pressureAndSupply:null,floodFrostAndGrade:null},
  independentStationaryAndMovingCaptureProved:false,completeRetentionProved:false,physicalAcceptance:false}
}
