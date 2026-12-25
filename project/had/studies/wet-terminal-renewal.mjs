import assert from 'node:assert/strict'
const finite=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const pos=n=>Number.isFinite(n)&&n>0
const rect=r=>finite(r,4)&&r.slice(2).every(pos)
const x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const sep=(a,b)=>{const x=Math.max(a[0]-x1(b),b[0]-x1(a)),y=Math.max(a[1]-y1(b),b[1]-y1(a));return x>0||y>0?Math.hypot(Math.max(x,0),Math.max(y,0)):Math.max(x,y)}
const overlap=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))
const distance=(p,b)=>Math.hypot(Math.max(b[0]-p[0],p[0]-x1(b),0),Math.max(b[1]-p[1],p[1]-y1(b),0))
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],x1(b)-x1(a),y1(b)-y1(a))
const union=rs=>[...rs].sort((a,b)=>a[0]-b[0]).reduce((u,r)=>{if(u.length&&u.at(-1)[1]>=r[0])u.at(-1)[1]=Math.max(u.at(-1)[1],r[1]);else u.push([...r]);return u},[])
export const wetTerminalRenewalSettings={
 units:'mm',house:[0,0,12000,12000],cargo:[14500,-1800,3450,1800],stage:[12250,1200,700,2020],stageFeet:[[12250,1200,100,100],[12850,1200,100,100],[12250,3120,100,100],[12850,3120,100,100]],
 dock:[12130,3400,2100,1950],receiver:[12500,6100,2000,1600],heatPump:[13000,2500,5500,4200],weatherFaceX:12090,foulStack:[12000,5475,450,300],
 wetPath:[[12650,700],[12650,5780]],turn:[12200,400,750,600],southTurn:{feederStartX:14500,feederY:600,elbowR:100,eastJointX:12850,eastTailCapProjection:50,eastCollarX:12900,eastCollarHalfLength:40,handledRadius:105,partSouth:75,sideTravel:330,removedBeforeDraw:true,independentRetainedTail:true,capturedSlideAndLift:true},firstRest:[12350,-4722,600,5100],restAxialSetting:10,walkwayRects:[],dryRects:[],
 gallery:{clearWidth:300,shellEach:30,settingEach:10,clearHeight:1100,rowPitch:220,firstSeat:160,rowHeight:190,channelClearWidth:230,nominalTrayDepthAtHigh:100,fallRatio:.01},
 carrier:{width:190,bodyOD:134,bodyCentreZ:96,flangeThickness:12,flangeInner:65,flangeOuter:95,shelfInner:75,shelfOuter:115,lipInner:75,lipOuter:115,lipUnderside:28,lipThickness:8,lateralSetting:10,verticalSettingEach:5,shoeOffsets:[250,1250,2250,3250,4250,4830],shoeLength:100,maxShoePitch:1000,maxEndOverhang:250},
 support:{segments:[{id:'independent-rest-rails',range:[-4705,400],kind:'first-rest'},{id:'captured-turn-bridge',range:[350,1025],kind:'removable-bridge'},{id:'independent-crossing-rails',range:[1000,5805],kind:'fixed-under-crossings'}],minimumBridgeBearing:25,stationaryTailCapture:true,stationaryOtherLegSupports:true,bridgeCapturedBeforeRelease:true,bridgeInstalledAfterElbowRemoval:true,installedAxialStop:true,restAxialStop:true,continuousPositiveAxialDrive:true,jointsY:[700,5550,5730,5780],legEnds:[{id:'heating-flow',northY:5780},{id:'dhw-hot',northY:5780},{id:'dhw-return',northY:5730},{id:'heating-return',northY:5550}]},
 terminal:{riserIds:['dhw-hot','dhw-return','heating-flow','heating-return'],lowerStemLocalTop:600,centres:[[12335,5880],[12650,5830],[12875,5880],[12650,5650]],jacketOD:134,settingEach:10,personRadius:300,oldMast:[12120,5400,200,650],exclusiveDockStance:[12650,5015],reachLimit:650},
 // Existing framed-bay comparison only, not an installed datum. Source-bound
 // consumers provide these exact pipe and spill structures from the prior receipt.
 drains:[],
 receiving:{primary:'wet-primary-reservation',relief:'wet-independent-relief-reservation',primaryDownstream:'held-wet-destination-A',reliefDownstream:'held-wet-destination-B',dryReceiver:'held-dry-destination',spill:'wet-spill-reservation',spillDownstream:'held-wet-destination-C',spillBlocked:false,spillSubmerged:false,warningVisibleFromDry:true,clearAccessOutsideWet:true,primaryBlocked:false,reliefBlocked:false,primarySubmerged:false,reliefSubmerged:false,commonBlockage:false,spillEntersDry:false},
 sourceActual:{grade:null,foundations:null,pipeAndFittings:null,actualLoadsAndSupport:null,captureAndDriveQualification:null,receivingAndTailwater:null,actualDrainageCapacity:null,actualSourcePressureAndInventory:null,terminalAccessAndClosure:null,excavationAndTemporaryWorks:null}
}

// The gallery effective footprint includes its own setting; expand the retained
// pipe axis plan by its body radius, then charge independent retained setting
// and free separation vertically. This is a conservative interval of every
// point that could touch in plan, not an assumption that axes cross at one Y.
function drainageCrossings(drains,galleryPlan,retainedSetting=10,freeGap=25){
 const inputs=Array.isArray(drains)?drains:[...drains.pipes,{id:'independent-spill',z:[Math.min(drains.spill.outsideZ[0],drains.spill.firstExitZ),drains.spill.outsideZ[1]],y:drains.spill.y,scope:'Conservative full exterior interval including the first exit; exact crossing Z is not source-owned.'}]
 const xg=[galleryPlan[0],x1(galleryPlan)],yg=[galleryPlan[1],y1(galleryPlan)]
 return inputs.map(d=>{
  let retainedZ,crossedY,axisZ=null,bodyRadius=null
  const vertices=d.doglegPlanVertices??d.vertices,ends=d.outsideCenterlineEndpoints
  if(vertices){
   bodyRadius=(d.formedOD??d.diameter)/2
   assert.ok(pos(bodyRadius)&&vertices.every(v=>finite(v,2)))
   const endpointZ=ends?ends.map(a=>a[2]):d.axisZ
   assert.ok(finite(endpointZ,2))
   const lengths=vertices.slice(1).map((b,i)=>Math.hypot(b[0]-vertices[i][0],b[1]-vertices[i][1]))
   const len=lengths.reduce((a,b)=>a+b,0)
   let station=0;const zs=[],ys=[]
   for(let i=0;i<lengths.length;i++){
    const a=vertices[i],b=vertices[i+1],v=lengths[i],dx=b[0]-a[0],dy=b[1]-a[1]
    let lo=0,hi=1
    for(const [q,dq,[e0,e1]] of [[a[0],dx,xg],[a[1],dy,yg]]){
     const lower=e0-bodyRadius,upper=e1+bodyRadius
     if(dq===0){if(q<lower||q>upper){lo=1;hi=0}}
     else {const t0=(lower-q)/dq,t1=(upper-q)/dq;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1))}
    }
    if(lo<=hi)for(const t of [lo,hi]){
     zs.push(endpointZ[0]+(endpointZ[1]-endpointZ[0])*(station+v*t)/len);ys.push(a[1]+dy*t)
    }
    station+=v
   }
   assert(zs.length,'Retained crossing must be compared against its actual crossing span')
   axisZ=[Math.min(...zs),Math.max(...zs)]
   retainedZ=[axisZ[0]-bodyRadius,axisZ[1]+bodyRadius]
   crossedY=[Math.min(...ys)-bodyRadius,Math.max(...ys)+bodyRadius]
  }else{
   retainedZ=d.outsideZ??d.z;crossedY=d.y??null
   assert.ok(finite(retainedZ,2)&&retainedZ[1]>retainedZ[0])
  }
  return {id:d.id,scope:d.scope??'Retained source crossing interval; not installed datum',axisZ,retainedZ,crossedY,bodyRadius,retainedSetting,freeGap,requiredGalleryTopAtMost:retainedZ[0]-retainedSetting-freeGap,requiredGalleryBottomAtLeast:retainedZ[1]+retainedSetting+freeGap,actualSeparation:null}
 })
}
export function compareWetTerminalRenewal(input=wetTerminalRenewalSettings){
 const s={...wetTerminalRenewalSettings,...input}
 for(const k of ['gallery','carrier','support','terminal','receiving','sourceActual','southTurn'])s[k]={...wetTerminalRenewalSettings[k],...input[k]}
 const {gallery:g,carrier:c,support:p,terminal:t,receiving:r,southTurn:st}=s
 assert.equal(s.units,'mm')
 assert.ok([s.house,s.cargo,s.stage,s.dock,s.receiver,s.heatPump,s.foulStack,s.turn,s.firstRest,...s.stageFeet,...s.walkwayRects,...s.dryRects].every(rect))
 assert.ok(s.wetPath.length>=2&&s.wetPath.every(v=>finite(v,2)))
 assert.ok(Object.values(s.sourceActual).every(v=>v===null),'Actual site evidence cannot be invented')
 assert.ok([g.clearWidth,g.shellEach,g.settingEach,g.clearHeight,g.rowPitch,g.firstSeat,g.rowHeight,g.channelClearWidth,g.nominalTrayDepthAtHigh,g.fallRatio,c.width,c.bodyOD,c.bodyCentreZ,c.flangeThickness,c.flangeInner,c.flangeOuter,c.shelfInner,c.shelfOuter,c.lipInner,c.lipOuter,c.lipUnderside,c.lipThickness,c.lateralSetting,c.verticalSettingEach,c.shoeLength,c.maxShoePitch,c.maxEndOverhang,p.minimumBridgeBearing,t.jacketOD,t.settingEach,t.personRadius].every(pos))
 const [south,north]=s.wetPath.slice(-2),x=south[0],yS=south[1],yN=north[1],L=yN-yS
 assert.equal(x,north[0]);assert.ok(L>0)
 const diagnostics=[],reject=(bad,code)=>{if(bad)diagnostics.push(code)}
 const W=g.clearWidth+2*g.shellEach+2*g.settingEach,H=g.clearHeight+2*g.shellEach+2*g.settingEach
 const galleryPlan=[x-W/2,yS,W,L],movingW=c.width+2*c.lateralSetting,movingBelowCrossings=[x-movingW/2,yS,movingW,L]
 const oldAxisPlan=[12800-180,yS,360,L],oldWideRestPlan=[x-300,yS,600,L]
 const stageFootMargins=s.stageFeet.map(b=>sep(galleryPlan,b)),oldAxisOverlap=s.stageFeet.map(b=>sep(oldAxisPlan,b))
 const movingFootMargins=s.stageFeet.map(b=>sep(movingBelowCrossings,b)),oldRestWidthCrossingMargins=s.stageFeet.map(b=>sep(oldWideRestPlan,b))
 const oldWideGalleryPlan=[12600-240,yS,480,L],oldWideGalleryFoulGap=sep(oldWideGalleryPlan,s.foulStack)
 const foulStackPlanGap=sep(galleryPlan,s.foulStack)
 const opposedObstacleSettingTrial={independentSettingEach:10,stageFootMarginsAfterSetting:stageFootMargins.map(v=>v-10),foulStackGapAfterSetting:foulStackPlanGap-10,clears:Math.min(...stageFootMargins,foulStackPlanGap)>10,scope:'Adverse independent obstacle setting, not known actual tolerance; contact invalidates clearance.'}
 const shellAdversePlan=[x-W/2-10,yS,W+20,L],shellAdverseFootMargins=s.stageFeet.map(b=>sep(shellAdversePlan,b))
 const trayFall=L*g.fallRatio,trayDepthAtLow=g.nominalTrayDepthAtHigh+trayFall
 const rows=Array.from({length:4},(_,i)=>({id:p.legEnds[i].id,seatZ:g.firstSeat+i*g.rowPitch,relativePipeCentreZ:(i-1.5)*g.rowPitch,pipeCentreAboveGalleryFloor:g.firstSeat+i*g.rowPitch+c.bodyCentreZ,clearSection:[-g.channelClearWidth/2,g.firstSeat+i*g.rowPitch,g.channelClearWidth,g.rowHeight]}))
 const topReserve=g.clearHeight-(rows.at(-1).seatZ+g.rowHeight),trayReserve=g.firstSeat-trayDepthAtLow,rowVerticalReserve=g.rowPitch-g.rowHeight-2*c.verticalSettingEach
 const channelDriftReserve=(g.channelClearWidth-movingW)/2,gallerySideReserve=(g.clearWidth-g.channelClearWidth)/2
 reject(stageFootMargins.some(v=>v<=0),'gallery-stage-foot-contact')
 reject(foulStackPlanGap<=0,'gallery-foul-stack-contact')
 reject(movingFootMargins.some(v=>v<=0),'moving-carrier-stage-foot-contact')
 reject(sep(galleryPlan,s.heatPump)<=0,'gallery-heat-pump-contact')
 reject(Math.min(topReserve,trayReserve,rowVerticalReserve,channelDriftReserve,gallerySideReserve)<=0,'gallery-section-fit')
 // True planar-cut elbow: east leg Y600, R100 tangent at X12750,
 // north tangent exactly Y700. A lower row cannot be lifted through upper rows.
 // First free both cut planes diagonally, shift south and west within the same
 // row, then lift only after its complete declared envelope clears every sibling.
 assert.ok([st.feederStartX,st.elbowR,st.eastJointX,st.eastTailCapProjection,st.eastCollarHalfLength,st.handledRadius,st.partSouth,st.sideTravel].every(pos))
 const elbowAxis=Array.from({length:25},(_,i)=>{const a=Math.PI/2*i/24;return [x+st.elbowR-st.elbowR*Math.sin(a),yS-st.elbowR*Math.cos(a)]})
 const elbowPlan=[x-st.handledRadius,st.feederY-st.handledRadius,st.eastJointX-(x-st.handledRadius),yS-(st.feederY-st.handledRadius)]
 const shift=(b,dx,dy)=>[b[0]+dx,b[1]+dy,b[2],b[3]]
 const partPlan=shift(elbowPlan,-10,-10),southShiftPlan=shift(elbowPlan,-10,-st.partSouth),liftPlan=shift(elbowPlan,-st.sideTravel,-st.partSouth)
 const elbowPlans=[elbowPlan,partPlan,southShiftPlan,liftPlan],elbowChamberReserve=Math.min(...elbowPlans.map(b=>inside(b,s.turn)))
 const liftSiblingGap=sep(elbowPlan,liftPlan),horizontalRowGap=g.rowPitch-2*st.handledRadius
 const collarPlan=[st.eastCollarX-st.eastCollarHalfLength,st.feederY-st.handledRadius,2*st.eastCollarHalfLength,2*st.handledRadius]
 const capWestX=st.eastJointX-st.eastTailCapProjection,capToDraw=capWestX-(x+movingW/2)
 const feederPlan=[st.eastJointX,st.feederY-W/2,st.feederStartX-st.eastJointX,W]
 const planInterference=box=>({walkwayMargins:s.walkwayRects.map(b=>sep(box,b)),dryMargins:s.dryRects.map(b=>sep(box,b)),cargoMargin:sep(box,s.cargo)})
 const interference={feeder:planInterference(feederPlan),turn:planInterference(s.turn),rest:planInterference(s.firstRest)}
 const feederWalkDryCargoClear=[interference.feeder,interference.turn].every(v=>[...v.walkwayMargins,...v.dryMargins,v.cargoMargin].every(n=>n>0))
 const southTurn={feederPlan,interference,feederWalkDryCargoClear,priorPavilionTie:[st.feederStartX,700],conditionalPavilionTie:[st.feederStartX,st.feederY],tieShiftY:st.feederY-700,actualPavilionWallFitting:null,feeder:[[st.feederStartX,st.feederY],[st.eastJointX,st.feederY]],arcPlan:elbowAxis,moduleCentreline:[[st.eastJointX,st.feederY],...elbowAxis],northSpool:[[x,yS],[x,yN]],installedPlan:elbowPlan,partPlan,southShiftPlan,liftPlan,elbowChamberReserve,liftSiblingGap,horizontalRowGap,collarPlan,collarChamberReserve:inside(collarPlan,s.turn),collarAxialGap:collarPlan[0]-st.eastJointX,capWestX,capToDraw,nominalRemovalEnvelope:2*st.handledRadius,initialCutPart:[10,10],removedBeforeDraw:st.removedBeforeDraw,
  independentRetainedTail:st.independentRetainedTail,capturedSlideAndLift:st.capturedSlideAndLift,actualJointAndToolEnvelope:null,actualCoverAndLiftingSupport:null,actualLoadedOperationProved:false}
 const southTurnFits=st.feederY===yS-st.elbowR&&st.eastJointX>=x+st.elbowR&&st.feederStartX>st.eastJointX&&st.partSouth>10&&st.sideTravel>10&&st.handledRadius>=movingW/2&&
 [elbowChamberReserve,liftSiblingGap,horizontalRowGap,southTurn.collarChamberReserve,southTurn.collarAxialGap,capToDraw].every(v=>v>0)&&st.removedBeforeDraw&&st.independentRetainedTail&&st.capturedSlideAndLift
 reject(!southTurnFits,'south-elbow-retention-or-removal')
 reject(!feederWalkDryCargoClear||interference.rest.cargoMargin<=0,'south-elbow-walk-dry-cargo-contact')
 southTurn.declaredPlanAndTierFit=southTurnFits
 const along=b=>Math.max(0,Math.min(yN,y1(b))-Math.max(yS,b[1]))
 const galleryFloor=rows[0].relativePipeCentreZ-rows[0].pipeCentreAboveGalleryFloor
 const roofLocalTop=galleryFloor+g.clearHeight+g.shellEach+g.settingEach
 assert.ok(t.riserIds.length===t.centres.length&&Number.isFinite(t.lowerStemLocalTop))
 const roofPenetrations={galleryEffectiveRoofLocalTop:roofLocalTop,lowerStemLocalTop:t.lowerStemLocalTop,
  riserPlans:t.centres.map((centre,i)=>{const planGap=distance(centre,galleryPlan)-(t.jacketOD/2+t.settingEach);return {id:t.riserIds[i],centre,planGap,piercesOrOverlapsRoof:planGap<=0&&t.lowerStemLocalTop>roofLocalTop}}),
  bendStartsInsideGallery:p.legEnds.filter(l=>l.northY<yN).map(l=>l.id),allFourEndClosureInterfacesHeld:true,
  actualSleevesAndRemovableCovers:null,actualIndependentDrainAndSeals:null,closedContainmentQualified:false}
 const crossing={southTurn,axisX:x,southY:yS,northY:yN,length:L,galleryPlan,movingBelowCrossings,oldAxisPlan,oldWideRestPlan,oldWideGalleryPlan,oldWideGalleryFoulGap,foulStackPlanGap,opposedObstacleSettingTrial,nominalPlanClear:Math.min(...stageFootMargins,foulStackPlanGap)>0,shellAdverseFoulGap:sep(shellAdversePlan,s.foulStack),stageFootMargins,oldAxisOverlap,movingFootMargins,oldRestWidthCrossingMargins,shellAdversePlan,shellAdverseFootMargins,stageCrossingLength:along(s.stage),dockCrossingLength:along(s.dock),heatPumpPlanGap:sep(galleryPlan,s.heatPump),
 section:{galleryFloorRelativeZ:rows[0].relativePipeCentreZ-rows[0].pipeCentreAboveGalleryFloor,galleryCeilingRelativeZ:rows[0].relativePipeCentreZ-rows[0].pipeCentreAboveGalleryFloor+g.clearHeight,effectiveGalleryWidth:W,effectiveGalleryHeight:H,clearWidth:g.clearWidth,clearHeight:g.clearHeight,channelClearWidth:g.channelClearWidth,movingEffectiveWidth:movingW,rows,topReserve,trayFall,trayDepthAtLow,trayReserve,rowVerticalReserve,channelDriftReserve,gallerySideReserve,relativeDatumOnly:true},
 drains:drainageCrossings(s.drains,galleryPlan),
 roofPenetrations,ordinaryExcavationAndFootingEnvelope:null,actualGrade:null,actualDockBearing:null,actualVerticalClearance:null,actualCrossingQualified:false}
 // Four independent rows; only one moving cassette occupies the captured path.
 const flange=[c.flangeInner,c.flangeOuter],shelf=[c.shelfInner,c.shelfOuter],lip=[c.lipInner,c.lipOuter],offsetPair=[-c.lateralSetting,c.lateralSetting]
 const worstOverlap=rail=>Math.min(...offsetPair.map(d=>overlap(flange.map(v=>v+d),rail)))
 const lowerEngagement=worstOverlap(shelf),upperEngagement=worstOverlap(lip),minimumVerticalPlay=c.lipUnderside-c.flangeThickness-2*c.verticalSettingEach,maximumVerticalPlay=c.lipUnderside-c.flangeThickness+2*c.verticalSettingEach
 const lipBox=[c.lipInner,c.lipUnderside,c.lipOuter-c.lipInner,c.lipThickness]
 const worstJacketLipGap=Math.min(...offsetPair.flatMap(a=>[-c.verticalSettingEach,c.verticalSettingEach].map(b=>distance([a,c.bodyCentreZ+b],lipBox)-c.bodyOD/2)))
 const jacketSideReserve=(c.width-c.bodyOD)/2-c.lateralSetting,jacketTopReserve=g.rowHeight-(c.bodyCentreZ+c.bodyOD/2+c.verticalSettingEach),jacketBottomReserve=c.bodyCentreZ-c.bodyOD/2-c.verticalSettingEach-c.flangeThickness
 reject(c.flangeOuter*2>c.width||c.shelfOuter*2>g.channelClearWidth||c.lipOuter*2>g.channelClearWidth,'capture-section-envelope')
 reject(Math.min(lowerEngagement,upperEngagement,minimumVerticalPlay,worstJacketLipGap,jacketSideReserve,jacketTopReserve,jacketBottomReserve)<=0,'capture-section-contact')
 assert.ok(c.shoeOffsets.length>=2&&c.shoeOffsets.every(pos))
 assert.ok(p.legEnds.length===4&&new Set(p.legEnds.map(l=>l.id)).size===4&&p.legEnds.every(l=>pos(l.northY-yS)&&l.northY<=yN)&&Math.max(...p.legEnds.map(l=>l.northY))===yN)
 const offsets=[...c.shoeOffsets].sort((a,b)=>a-b)
 assert.equal(new Set(offsets).size,offsets.length)
 const pitch=Math.max(...offsets.slice(1).map((o,i)=>o-offsets[i])),endOverhang=Math.max(offsets[0],L-offsets.at(-1))
 reject(offsets.at(-1)>=L||pitch>c.maxShoePitch||endOverhang>c.maxEndOverhang,'shoe-pitch-overhang')
 assert.ok(p.segments.every(v=>typeof v.id==='string'&&finite(v.range,2)&&v.range[0]<v.range[1]))
 assert.equal(new Set(p.segments.map(v=>v.id)).size,p.segments.length)
 const merged=union(p.segments.map(v=>v.range))
 const restEndY=y1(s.firstRest)-s.restAxialSetting,restStartY=restEndY-L,translation=yS-restStartY,installed=[x-c.width/2,yS,c.width,L],rest=[x-c.width/2,yS-translation,c.width,L]
 const restBody=inside([x-movingW/2,rest[1],movingW,L],s.firstRest),turnSeparation=sep(s.firstRest,s.turn)
 const restToWalk=s.walkwayRects.map(b=>sep(s.firstRest,b)),restToDry=s.dryRects.map(b=>sep(s.firstRest,b)),restToWalkAfterSetting=restToWalk.map(v=>v-25),restToDryAfterSetting=restToDry.map(v=>v-25),turnSeparationAfterSetting=turnSeparation-20
 reject(s.firstRest[3]<L+2*s.restAxialSetting||restBody<s.restAxialSetting||turnSeparationAfterSetting<=0||translation<=L,'south-first-rest-contact')
 reject([...restToWalkAfterSetting,...restToDryAfterSetting].some(v=>v<=0),'south-rest-dry-contact')
 // All shoe edge crossings of the support union partition the continuous draw.
 // Test endpoints and intervening midpoints; no gap is hidden by coarse samples.
 const critical=new Set([0,translation])
 for(const o of offsets)for(const [lo,hi] of merged)for(const b of [lo,hi])for(const e of [-c.shoeLength/2,c.shoeLength/2]){
  const z=yS+o+e-b;if(z>0&&z<translation)critical.add(z)
 }
 const endpoints=[...critical].sort((a,b)=>a-b),samples=[...endpoints,...endpoints.slice(1).map((v,i)=>(v+endpoints[i])/2)].sort((a,b)=>a-b)
 const states=samples.map(draw=>{
  const shoes=offsets.map(o=>{const interval=[yS+o-draw-c.shoeLength/2,yS+o-draw+c.shoeLength/2];return {interval,fullyBearing:merged.some(b=>interval[0]>=b[0]&&interval[1]<=b[1])}})
  return {draw,shoes,supportedCount:shoes.filter(v=>v.fullyBearing).length}
 })
 const minimumSupported=Math.min(...states.map(v=>v.supportedCount))
 const bridge=p.segments.find(v=>v.kind==='removable-bridge'),fixed=p.segments.find(v=>v.kind==='fixed-under-crossings'),restRails=p.segments.find(v=>v.kind==='first-rest')
 const overlapToRest=bridge&&restRails?overlap(bridge.range,restRails.range):0,overlapToFixed=bridge&&fixed?overlap(bridge.range,fixed.range):0
 const jointBelowProtected=p.jointsY.filter(y=>(y>=s.stage[1]&&y<=y1(s.stage))||(y>=s.dock[1]&&y<=y1(s.dock)))
 reject(!p.stationaryTailCapture||!p.stationaryOtherLegSupports||!p.bridgeCapturedBeforeRelease||!p.bridgeInstalledAfterElbowRemoval||!p.installedAxialStop||!p.restAxialStop||!p.continuousPositiveAxialDrive,'missing-positive-retention')
 reject(minimumSupported!==offsets.length||Math.min(overlapToRest,overlapToFixed)<p.minimumBridgeBearing,'interrupted-rail-bearing')
 reject(jointBelowProtected.length>0||!p.jointsY.includes(yS)||!p.jointsY.includes(yN),'inaccessible-joint')
 const capture={singleLegOnly:true,otherLegsRetained:true,shelf,lip,lowerEngagement,upperEngagement,minimumVerticalPlay,maximumVerticalPlay,worstJacketLipGap,jacketSideReserve,jacketTopReserve,jacketBottomReserve,shoePitch:pitch,endOverhang,declaredSectionEngaged:[lowerEngagement,upperEngagement,minimumVerticalPlay,worstJacketLipGap].every(v=>v>0),actualLoadAndCaptureRating:null}

 // Each shorter leg has its own tangent, shortened bearing rail and final shoe.
 // All finish at the common northern rest end. Check every critical translation.
 const perLeg=p.legEnds.map(leg=>{
  const length=leg.northY-yS,restEnd=restEndY,restStart=restEnd-length,draw=leg.northY-restEnd
  const rowOffsets=offsets.map((o,i)=>i===offsets.length-1?length-(L-offsets.at(-1)):o)
  const rowSegments=p.segments.map(v=>v.kind==='fixed-under-crossings'?{...v,range:[v.range[0],Math.min(v.range[1],leg.northY+25)]}:v)
  const rowUnion=union(rowSegments.map(v=>v.range)),critical=new Set([0,draw])
  for(const o of rowOffsets)for(const [lo,hi] of rowUnion)for(const end of [lo,hi])for(const e of [-c.shoeLength/2,c.shoeLength/2]){const d=yS+o+e-end;if(d>0&&d<draw)critical.add(d)}
  const cuts=[...critical].sort((a,b)=>a-b),trials=[...cuts,...cuts.slice(1).map((v,i)=>(v+cuts[i])/2)]
  const supported=trials.map(d=>rowOffsets.filter(o=>rowUnion.some(([lo,hi])=>yS+o-d-c.shoeLength/2>=lo&&yS+o-d+c.shoeLength/2<=hi)).length)
  const minimumSupported=Math.min(...supported),shoePitch=Math.max(...rowOffsets.slice(1).map((v,i)=>v-rowOffsets[i])),endOverhang=Math.max(rowOffsets[0],length-rowOffsets.at(-1))
  const restField=[x-movingW/2,restStart,movingW,length],restReserve=inside(restField,s.firstRest)
  const shoeOrder=rowOffsets.every((o,i)=>o-c.shoeLength/2>0&&o+c.shoeLength/2<length&&(i===0||o-rowOffsets[i-1]>=c.shoeLength))
  const declaredBearing=shoeOrder&&minimumSupported===rowOffsets.length&&shoePitch<=c.maxShoePitch&&endOverhang<=c.maxEndOverhang&&restReserve>=s.restAxialSetting&&p.jointsY.includes(leg.northY)
  return {id:leg.id,northY:leg.northY,length,draw,shoeOffsets:rowOffsets,shoePitch,endOverhang,minimumSupported,requiredSupports:rowOffsets.length,criticalTrials:trials.length,restField,restReserve,declaredBearing}
 })
 reject(perLeg.some(v=>!v.declaredBearing),'interrupted-individual-leg-bearing')
 const renewal={perLeg,installed,firstRest:rest,restField:s.firstRest,length:L,draw:translation,restBody,restAxialSetting:s.restAxialSetting,actualCapAndAxialToolEnvelope:null,turnSeparation,turnSeparationAfterSetting,restToWalk,restToDry,restToWalkAfterSetting,restToDryAfterSetting,supports:p.segments,mergedBearingRanges:merged,minimumSupported,requiredSupports:offsets.length,overlapToRest,overlapToFixed,contactStates:states,jointsY:p.jointsY,jointBelowProtected,
 actualEndTailSupports:null,actualDriveAndLoadedReactions:null,
 sequence:['isolate the subject leg at both ends; prove cold, zero energy and pressure; drain and cap retained ends','independently retain both stationary tails and the three sibling rows before parting any joint','capture stationary east tail; part selected elbow at both cuts, shift south then west within its row; lift only at side bay; cap retained tail before draw','capture independent turn bridge and rest rails before release','engage the restrained axial drive before releasing the installed stop; six shoes remain on captured rail throughout draw','engage rest stop before drive release; reverse under capture and reinstate/test all boundaries before reopening'],
 declaredContinuousBearing:perLeg.every(v=>v.declaredBearing)&&minimumSupported===offsets.length&&Math.min(overlapToRest,overlapToFixed)>=p.minimumBridgeBearing,actualLoadedOperationProved:false}
 // Bound every possible ordinary stance in the north pocket, not only a proposed mast.
 const rr=t.personRadius,lowX=s.weatherFaceX+rr,highX=s.heatPump[0]-rr,lowY=y1(s.dock)+rr
 const westOffset=Math.max(0,s.receiver[0]-lowX)
 const highY=westOffset>=rr?y1(s.receiver):s.receiver[1]-Math.sqrt(rr*rr-westOffset*westOffset)
 const foulUpper=Math.hypot(Math.max(0,highX-x1(s.foulStack),s.foulStack[0]-lowX),Math.max(0,highY-y1(s.foulStack),s.foulStack[1]-lowY))
 const radius=t.jacketOD/2+t.settingEach
 const terminalBodies=t.centres.map(site=>({centre:site,radius,margins:Object.fromEntries(Object.entries({dock:s.dock,receiver:s.receiver,heatPump:s.heatPump,foulStack:s.foulStack}).map(([k,b])=>[k,distance(site,b)-radius]))}))
 const siblingGap=Math.min(...t.centres.flatMap((a,i)=>t.centres.slice(i+1).map(b=>Math.hypot(a[0]-b[0],a[1]-b[1])-2*radius)))
 const terminalBodiesClear=terminalBodies.every(v=>Object.values(v.margins).every(x=>x>0))&&siblingGap>0
 reject(!terminalBodiesClear,'terminal-body-contact')
 reject(foulUpper<rr,'north-pocket-no-ordinary-dry-operator')
 // A separate temporary standing field on the dock uses the dock only in an
 // exclusive intervention; never use it simultaneously for cargo or as a carrier.
 const stance=t.exclusiveDockStance,actorR=rr+25,stanceRect=[stance[0]-actorR,stance[1]-actorR,actorR*2,actorR*2]
 const stanceReserve=inside(stanceRect,s.dock)
 const dockBestCentreNorth=y1(s.dock)-actorR
 const reachRows=t.centres.map(a=>({centre:a,nominalHorizontalReachToClosestJacket:Math.hypot(a[0]-stance[0],a[1]-stance[1])-t.jacketOD/2,
 bestPossibleDockReachLowerBound:Math.max(0,a[1]-dockBestCentreNorth-t.jacketOD/2)}))
 const bestReachShortfall=Math.max(...reachRows.map(v=>v.bestPossibleDockReachLowerBound-t.reachLimit))
 const exclusiveDock={stance,stanceRect,stanceReserve,reachLimit:t.reachLimit,reachRows,bestReachShortfall,
   minimumDockNorthExtension:Math.max(0,bestReachShortfall),extensionWouldMeetFoulY:y1(s.dock)+Math.max(0,bestReachShortfall)>s.foulStack[1],
   simultaneousCargo:false,actualEscapeAndStandingSupport:null,qualified:false}
 reject(stanceReserve<0||bestReachShortfall>0,'exclusive-dock-reach-incomplete')
 const terminal={bodies:terminalBodies,siblingGap,terminalBodiesClear,oldMastFoulGap:sep(t.oldMast,s.foulStack),dryOperator:{centreLimits:[lowX,highX,lowY,highY],foulDistanceUpperBound:foulUpper,radius:rr,necessaryReserveUpperBound:foulUpper-rr,ordinaryStanceRejected:foulUpper<rr,actualToolAndRemoteOperation:null},exclusiveDock,terminalFittedAndRenewable:false}
 const roleIds=[r.primary,r.relief,r.spill,r.primaryDownstream,r.reliefDownstream,r.spillDownstream,r.dryReceiver]
 const distinct=roleIds.every(v=>typeof v==='string'&&v.length>0)&&new Set(roleIds).size===7
 const primaryAvailable=!r.primaryBlocked&&!r.primarySubmerged&&!r.commonBlockage,reliefAvailable=!r.reliefBlocked&&!r.reliefSubmerged&&!r.commonBlockage
 const spillAvailable=!r.spillBlocked&&!r.spillSubmerged&&!r.commonBlockage
 const conditionalReceivingTopology=spillAvailable&&distinct&&r.warningVisibleFromDry&&r.clearAccessOutsideWet&&!r.spillEntersDry&&(primaryAvailable||reliefAvailable)
 reject(!distinct,'receiving-common-destination')
 reject(!r.warningVisibleFromDry||!r.clearAccessOutsideWet||r.spillEntersDry,'receiving-warning-or-dry-access-fails')
 reject(!primaryAvailable&&!reliefAvailable,'receiving-blocked-or-submerged')
 reject(!spillAvailable,'receiving-emergency-spill-unavailable')
 const receiving={conditionalRoles:r,distinct,physicalSeparationProved:false,primaryAvailable,reliefAvailable,spillAvailable,conditionalReceivingTopology,blockedPrimaryReliefStillAvailable:distinct&&reliefAvailable&&spillAvailable&&r.warningVisibleFromDry&&r.clearAccessOutsideWet&&!r.spillEntersDry,actualIndependentDestinations:null,actualHydraulicCapacity:null,actualTailwater:null,actualWarningVisibility:null,actualReceivingQualified:false}
 return {scope:'Bounded capture, plan and relative section; no actual grade, structural or physical qualification',crossing,capture,renewal,terminal,receiving,diagnostics,
 declaredCaptureProved:capture.declaredSectionEngaged&&renewal.declaredContinuousBearing&&!diagnostics.some(v=>['capture','shoe','missing-positive','interrupted','inaccessible','south-first','south-rest','south-elbow','gallery','moving-carrier'].some(k=>v.startsWith(k))),
 sourceActual:s.sourceActual,completeRouteProved:false,physicalAcceptance:false,operationalPermission:false}
}
