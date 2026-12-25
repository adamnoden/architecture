// Pure bounded comparison; caller binds current occupied protection and aperture identities.
// No site, product, pressure, receiving or fitted-route admission is possible here.
export const detachedPavilionUtilitySettings = {
  units:'mm',house:[0,0,12000,12000],pavilion:[14500,0,3450,2100],cargo:[14500,-1800,3450,1800],
  protected:{heatPump:[13000,2500,5500,4200],utilityStage:[12250,1200,700,2020],dock:[12130,3400,2100,1950],
    eastReceiver:[12500,6100,2000,1600],eastSpill:[14500,6100,1500,1600]},
  // Width before independent settings; this is NOT a fitted or thermally qualified jacket.
  wet:{path:[[14500,700],[12800,700],[12800,5750]],width:340,setting:10,
    turn:[12500,400,600,600],northMast:[12120,5400,200,650],operator:{centre:[12650,5750],radius:300},
    pullClearance:100,turnClearance:25,restWidth:600,terminalLink:[[12800,5750],[12400,5750]],
    fanPath:[[12400,5750],[12550,5750],[12550,4600]],fanCentreZ:3400,fanHeight:260,fanWidth:320,
    transomZ:2425,portsY:[4335,4495,4705,4865],sleeveDiameter:110,sleeveSettingEach:10,doorHeight:2300,
    weatherFaceX:12090,springZ:2550,secondaryJacketODs:[74,67,84,84],exteriorPrimaryJacketOD:134},
  // Deliberate independent outer dry corridor; stop BEFORE any unknown house dry entry.
  dry:{path:[[17500,2100],[17500,2300],[19700,2300],[19700,-6500],[4500,-6500],[4500,-450]],
    width:220,setting:10,terminalProof:null},
  cold:{houseAxesX:[10080,10285],housePressureZ:[450,570],weatherFaceY:-90,utilityDuty:20,plantFamilyDuty:45,sharedDuty:65,
    houseIndoorCutsKept:true,comparison:{minDynamicBar:3.5,maxTotalGaugeBar:9,atmosphereMaxBar:1.1,densityLower:990,
      utilityApertureMm:6.5,plantApertureMm:10.2,apertureToleranceMm:0.1,oldReceiverLpm:101.180}},
  walkwayRects:null,
  actual:{sourceCurve:null,sourcePressureDatum:null,measuredMaxSource:null,jointSourceDistribution:null,
    exteriorGrade:null,groundwater:null,actualFoundations:null,crossingSection:null,frostAndLoss:null,
    wetPartsAndToolSweeps:null,pressureAndMaterialAcceptance:null,thermalTransition:null,dryEntryAndCable:null,
    actualIsolationAndDrain:null,positiveSupportAndRest:null,receiverAndWarning:null,storedInventory:null},
}
const valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const pos=n=>Number.isFinite(n)&&n>0
const rect=r=>valid(r,4)&&r.slice(2).every(pos)
const ex=r=>r[0]+r[2],ey=r=>r[1]+r[3]
const sep=(a,b)=>{
  const x=Math.max(a[0]-ex(b),b[0]-ex(a)),y=Math.max(a[1]-ey(b),b[1]-ey(a))
  return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)
}
const circleSep=(p,r,b)=>Math.hypot(Math.max(b[0]-p[0],0,p[0]-ex(b)),Math.max(b[1]-p[1],0,p[1]-ey(b)))-r
function runs(path,w){
  if(!pos(w)||path.length<2||!path.every(p=>valid(p,2)))throw Error('Invalid route')
  return path.slice(1).map((b,i)=>{
    const a=path[i],dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1])
    if((dx>0)===(dy>0))throw Error('Expected nonzero orthogonal runs')
    return {from:a,to:b,length:dx+dy,envelope:[Math.min(a[0],b[0])-w/2,Math.min(a[1],b[1])-w/2,dx+w,dy+w]}
  })
}
const routeSep=(a,b)=>Math.min(...a.flatMap(r=>b.map(s=>sep(r.envelope,s.envelope))))
const margins=(box,obstacles)=>Object.fromEntries(Object.entries(obstacles).map(([k,b])=>[k,sep(box,b)]))
const maxFlow=(d,c)=>Math.PI*(d/1000)**2/4*Math.sqrt(2*(c.maxTotalGaugeBar+c.atmosphereMaxBar)*1e5/c.densityLower)*60000
const selected=[
  ['provider','B0','source'],['B0','U-Lodge','utility'],['U-Lodge','U-house','utility-restriction'],
  ['U-house','utility-cold','utility-indoor-cut'],['B0','P-Lodge','plant-family'],
  ['P-Lodge','P-split','plant-family-restriction'],['P-split','P-house','house-cold-branch'],
  ['P-house','house-cold','house-indoor-cut'],['P-split','P-pavilion','pavilion-cold-branch'],
  ['P-pavilion','pavilion-cold','pavilion-local-cut']]
const viaPavilion=[...selected.filter(e=>!['house-cold-branch','house-indoor-cut'].includes(e[2])),
  ['pavilion-cold','P-house','fifth-crossing'],['P-house','house-cold','house-indoor-cut']]
function reachable(edges,closed){
  const seen=new Set(['provider'])
  for(let changed=true;changed;){
    const n=seen.size
    for(const [a,b,k] of edges)if(seen.has(a)&&![a,b,k].some(v=>closed.includes(v)))seen.add(b)
    changed=seen.size!==n
  }
  return ['utility-cold','house-cold','pavilion-cold'].filter(n=>seen.has(n))
}
const states=edges=>Object.fromEntries([['all-open',[]],['pavilion-isolated',['P-pavilion']],['house-isolated',['P-house']],
  ['utility-isolated',['U-Lodge']],['plant-family-isolated',['P-Lodge']],['source-isolated',['B0']]].map(([k,c])=>[k,reachable(edges,c)]))

export function compareDetachedPavilionUtilities(s=detachedPavilionUtilitySettings){
  const {wet,dry,cold,protected:p,house,pavilion,cargo}=s
  if(s.units!=='mm'||![house,pavilion,cargo,wet.turn,wet.northMast,...Object.values(p)].every(rect))throw Error('Invalid geometry')
  if(!Object.values(s.actual).every(x=>x===null)||dry.terminalProof!==null)throw Error('Actual evidence needs qualified source, not a setting')
  if(![wet.width,wet.setting,wet.restWidth,wet.pullClearance,wet.turnClearance,wet.operator.radius,dry.width,dry.setting].every(pos))throw Error('Invalid envelope')
  const wetWidth=wet.width+2*wet.setting,wetRuns=runs(wet.path,wetWidth),terminalRuns=runs(wet.terminalLink,wetWidth)
  if(wetRuns.length!==2)throw Error('Expected two straight runs')
  const long=wetRuns[1],x=long.from[0],sy=long.from[1],ny=long.to[1]
  if(x!==long.to[0]||sy>=ny||String(long.to)!==String(terminalRuns[0].from))throw Error('Invalid north spool or disconnected terminal')
  const originalSouthRest=[x-wet.restWidth/2,sy-long.length-wet.pullClearance,wet.restWidth,long.length]
  const extraClearance=Math.max(wet.pullClearance,sy-wet.turn[1]+wet.turnClearance)
  const southRest=[x-wet.restWidth/2,sy-long.length-extraClearance,wet.restWidth,long.length]
  const southSweep=[southRest[0],southRest[1],southRest[2],sy-southRest[1]+wetWidth/2]
  const northRest=[x-wet.restWidth/2,ny+wet.pullClearance,wet.restWidth,long.length]
  const northSweep=[northRest[0],ny-wetWidth/2,northRest[2],long.length+wet.pullClearance+wetWidth/2]
  const dryRuns=runs(dry.path,dry.width+2*dry.setting)
  const pathGap=(rs,b)=>Math.min(...rs.map(r=>sep(r.envelope,b)))
  const routeObstacleMargins=Object.fromEntries(Object.entries(p).map(([k,b])=>[k,wetRuns.map(r=>sep(r.envelope,b))]))
  const centrelineCross=b=>x>=b[0]&&x<=ex(b)?Math.max(0,Math.min(ny,ey(b))-Math.max(sy,b[1])):0
  const southMargins=margins(southSweep,p),northMargins=margins(northSweep,p)
  const walk=s.walkwayRects
  if(walk!==null&&(!walk.length||!walk.every(rect)))throw Error('Invalid or empty walkway')
  const walkGap=b=>walk===null?null:Math.min(...walk.map(r=>sep(b,r)))
  const routeWalkGap=rs=>walk===null?null:Math.min(...rs.map(r=>walkGap(r.envelope)))
  const walkway={wetPlan:routeWalkGap(wetRuns),dryPlan:routeWalkGap(dryRuns),southPull:walkGap(southSweep),northPull:walkGap(northSweep),
    turn:walkGap(wet.turn),northMast:walkGap(wet.northMast),carrier:false,sharedStructure:false,verticalCrossingQualified:false}
  const body=wet.operator
  if(!valid(body.centre,2))throw Error('Invalid operator')
  const bodyMargins={mast:circleSep(body.centre,body.radius,wet.northMast),wall:body.centre[0]-body.radius-wet.weatherFaceX,
    ...Object.fromEntries(['dock','heatPump','eastReceiver'].map(k=>[k,circleSep(body.centre,body.radius,p[k])]))}
  const endMargins={turnToStage:sep(wet.turn,p.utilityStage),turnToHouse:sep(wet.turn,house),turnToPavilion:sep(wet.turn,pavilion),
    turnToCargo:sep(wet.turn,cargo),mastToDock:sep(wet.northMast,p.dock),mastToReceiver:sep(wet.northMast,p.eastReceiver),
    mastToWeather:wet.northMast[0]-wet.weatherFaceX,mastToHeatPump:sep(wet.northMast,p.heatPump)}
  const fanRuns=runs(wet.fanPath,wet.fanWidth+2*wet.setting),fanEnd=wet.fanPath.at(-1)
  const corner=Math.hypot(wet.fanWidth/2+wet.setting,wet.fanWidth/2+wet.setting)
  if(wet.portsY.length!==4||wet.secondaryJacketODs.length!==4)throw Error('Four wet legs required')
  const ports=['dhw-hot','dhw-return','heating-flow-secondary','heating-return-secondary'].map((id,i)=>({id,
    centre:[12000,wet.portsY[i],wet.transomZ],jacketOD:wet.secondaryJacketODs[i],
    rawRadialAfterSetting:(wet.sleeveDiameter-wet.secondaryJacketODs[i])/2-wet.sleeveSettingEach}))
  const dryWetGap=routeSep([...wetRuns,...terminalRuns],dryRuns)
  const dryRestGap=pathGap(dryRuns,southSweep)
  const dryCargoGap=pathGap(dryRuns,cargo)
  const c=cold.comparison,maxU=maxFlow(c.utilityApertureMm+c.apertureToleranceMm,c),maxP=maxFlow(c.plantApertureMm+c.apertureToleranceMm,c)
  const coldStates=states(selected),alternatives=states(viaPavilion)
  return {scope:'Independent conditional grade-separated reservation only; no actual fitted route or site',
    topology:{selected:'Split before pavilion wet machinery; keep direct house cold and indoor cuts',
      nodesAndEdges:selected,existingHousePressureAxes:cold.houseAxesX.map((a,i)=>[a,cold.weatherFaceY,cold.housePressureZ[i]]),
      axisScope:'Retained comparative under-sill faces; actual provider location and complete geographic branch routes remain held.',
      independentHouseIndoorCutsRequired:cold.houseIndoorCutsKept,selectedInterbuildingWetLegs:4,
      dutyLpm:{utility:cold.utilityDuty,plantFamily:cold.plantFamilyDuty,shared:cold.sharedDuty,
        arithmeticConsistent:cold.utilityDuty+cold.plantFamilyDuty===cold.sharedDuty,
        actualHousePavilionSplit:null,explanation:'45 L/min combined family demand, not 45 duplicated per branch'},
      states:coldStates,alternative:{description:'Common cold feed through pavilion then back to house; fifth crossing',
        interbuildingWetLegs:5,states:alternatives,rejected:!alternatives['pavilion-isolated'].includes('house-cold')},
      sourcePressure:{actualSourceCurve:null,actualDatum:null,actualMax:null,accepted:false,
        historicalComparisonOnly:{minDynamicBar:c.minDynamicBar,maxTotalGaugeBar:c.maxTotalGaugeBar,
          utilityUpperLpm:maxU,plantFamilyUpperLpm:maxP,pairedUpperLpm:maxU+maxP,oldReceiverLpm:c.oldReceiverLpm,
          oldPlantReceiverShortfallLpm:maxP-c.oldReceiverLpm,oldPlantReceiverRejected:maxP>c.oldReceiverLpm,
          basis:'Cd ≤1, largest historical aperture, 10.1 bar absolute vs zero absolute; density 990, unmeasured source envelope, not site capacity'}},
      eachWetLegRequires:['independent pavilion-side cut','independent indoor cut','positive zero-energy/pressure/temperature proof',
        'individual safe drain and retained end blank','do not isolate directly sensing relief'],
      dryBranchRequires:['independent isolation','zero-energy and auto-restart prevention','separate protected route and supports']},
    wet:{widthBeforeSetting:wet.width,effectiveWidth:wetWidth,runs:wetRuns,terminalRuns,protectedIntersections:routeObstacleMargins,
      heatPumpPlanClear:routeObstacleMargins.heatPump.every(x=>x>0),
      crossings:[{id:'Utility stage',centrelineLength:centrelineCross(p.utilityStage),actualVerticalClearance:null,coverAndFoundationProof:false},
        {id:'retained dock',centrelineLength:centrelineCross(p.dock),actualVerticalClearance:null,coverAndFoundationProof:false},
        {id:'pedestrian approach',planClearance:walkway.wetPlan,actualVerticalClearance:null,carrier:false,coverAndFoundationProof:false}],
      northPocket:p.eastReceiver[1]-ey(p.dock),stageDockGap:p.dock[1]-ey(p.utilityStage),
      chamberBetweenStageAndDockReserve:p.dock[1]-ey(p.utilityStage)-wet.turn[3],
      northPocketMastReserve:p.eastReceiver[1]-ey(p.dock)-wet.northMast[3],turnChamber:wet.turn,northMast:wet.northMast,
      operator:body,operatorBodyMargins:bodyMargins,endpointMargins:endMargins,
      southPull:{length:long.length,necessaryDraw:long.length+extraClearance,sweep:southSweep,firstRest:southRest,
        oldDraw:{necessaryDraw:long.length+wet.pullClearance,firstRest:originalSouthRest,
          turnReserve:sep(originalSouthRest,wet.turn),rejected:sep(originalSouthRest,wet.turn)<=0},
        addedDraw:extraClearance-wet.pullClearance,firstRestToRetainedTurn:sep(southRest,wet.turn),
        protectedMargins:southMargins,walkwayClearance:walkway.southPull,cargoClearance:sep(southSweep,cargo),
        declaredPlanClear:Object.values(southMargins).every(x=>x>0)&&walkway.southPull!==null&&walkway.southPull>0&&sep(southRest,wet.turn)>=wet.turnClearance,
        actualBodyToolSupport:null,actualSiteProof:false},
      northPull:{sweep:northSweep,firstRest:northRest,protectedMargins:northMargins,
        rejected:Object.values(northMargins).some(x=>x<=0)},
      fan:{runs:fanRuns,centreZ:wet.fanCentreZ,lowerBandZ:wet.fanCentreZ-wet.fanHeight/2-wet.setting,
        endAxis:fanEnd,endNearWeatherReserve:fanEnd[0]-wet.weatherFaceX-corner,endNearHPReserve:p.heatPump[0]-fanEnd[0]-corner,
        ports,lowestPortReserveToDoorHead:wet.transomZ-wet.sleeveDiameter/2-wet.sleeveSettingEach-wet.doorHeight,
        portReserveToSpring:wet.springZ-wet.transomZ-wet.sleeveDiameter/2-wet.sleeveSettingEach,
        exteriorPrimaryRawFit:wet.exteriorPrimaryJacketOD<=wet.sleeveDiameter,
        actualMastTransition:false,actualFanDown:false,actualFittedSpools:false,actualAccessAndRest:false,actualWetReceiving:false,
        explanation:'Short terminal silhouette only; independent supports, fan-down, tool sweeps, local thermal transition and overhead containment remain held. No masonry/RC penetration.'},
      renewal:['Isolate one leg at both ends; prevent restart and prove zero pressure/temperature/energy.',
        'Drain to qualified independent receiver; cap retained siblings and preserve directly sensing relief.',
        'Open both endpoint chambers from separate dry work fields; establish independent captured support before releasing any joint.',
        'Withdraw the whole joint-free straight north spool south through reserved lane; no inaccessible intermediate union below Utility stage/dock; place on independent rated first rest.',
        'Return, recapture, remake supported joints, inspect covers/thermal/weather closes and pass qualified pressure/leak proof.'],
      completeRouteProved:false},
    dry:{runs:dryRuns,nearestWetClearance:dryWetGap,southRestClearance:dryRestGap,cargoClearance:dryCargoGap,
      protectedMargins:Object.fromEntries(Object.entries(p).map(([k,b])=>[k,pathGap(dryRuns,b)])),
      terminal:dry.path.at(-1),actualEntryAndCable:null,actualSupport:false,commonReceiver:false},
    walkway,
    adverse:['source pressure/datum absent','failed/missing aperture or bypass','stored inventory and failed nonreturn',
      'blocked primary independent relief','submerged receiving or common obstruction','loss of frost/heat power','wet jet into electrical route',
      'crossing foundation/cover not accessible','blocked dry retreat or wet service access','no captured support or first rest',
      'pavement/cover/load failure'].map(caseId=>({caseId,accepted:false,credit:'WITHHELD'})),
    explicitHolds:Object.keys(s.actual),siteAccepted:false,physicalAccepted:false,completeRouteProved:false}
}
