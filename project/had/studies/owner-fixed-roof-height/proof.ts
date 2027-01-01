import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'
import { readGeorgianDesignSnapshot } from '../../../../compiler/reference-house/current-design/georgian-source.js'
import { compileCurrentDesignBundle, prepareCurrentDesignCompile } from '../../../../compiler/reference-house/current-design/compile.js'
import { ringRoofHeightAtDistance } from '../../../../compiler/reference-house/georgian/roof-surfaces.js'
import { createOwnerFixedRoofCandidate, localTrials, ownerHeights as levels } from './source.js'
import { createNorthCorridorCandidate } from '../north-corridor/source.js'

const root = new URL('../../../../', import.meta.url)
const path = {
  occupied: 'project/had/studies/water-replan.json',
  steel: 'project/str/studies/steel-precast-rear-endplate.json',
  fixedRoof: 'project/str/studies/steel-precast-fixed-roof.json',
  grid: 'project/str/studies/current-house-grid.json',
  heel: 'project/str/studies/east-heel.json',
  north: 'project/had/studies/north-corridor/source.ts',
  south: 'project/str/studies/stair-south-transfer.json',
  host: 'project/str/studies/finite-junctions.json',
  cleat: 'project/str/studies/north-loggia-seat-closure-inputs.json',
} as const
const files = [...Object.values(path),
  'compiler/reference-house/current-design/stair-route.ts',
  'compiler/reference-house/current-design/structural-steel-precast.ts',
  'compiler/reference-house/georgian/layout-revision.ts',
  'project/had/studies/owner-fixed-roof-height/source.ts',
  'project/had/studies/owner-fixed-roof-height/proof.ts']
function read(p: string) { return JSON.parse(readFileSync(new URL(p, root), 'utf8')) }
const blob = (p: string) => {
  const b = readFileSync(new URL(p, root))
  return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
}
type Rect = readonly number[]
const margins = (outer: Rect, inner: Rect) => [inner[0]-outer[0],inner[1]-outer[1],outer[2]-inner[2],outer[3]-inner[3]]
const square = (x: number,y: number,s: number) => [x-s/2,y-s/2,x+s/2,y+s/2]
const min = (a: readonly number[]) => Math.min(...a)
const near = (a: number,b: number) => assert.ok(Math.abs(a-b)<1e-7, `${a} != ${b}`)

export async function proof() {
  const candidate = createOwnerFixedRoofCandidate(), north = createNorthCorridorCandidate()
  assert.deepEqual(candidate.storeys.GROUND,north.storeys.GROUND)
  assert.deepEqual({...candidate.storeys.FIRST,elevationMm:north.storeys.FIRST.elevationMm},north.storeys.FIRST)
  const bundle = await compileCurrentDesignBundle(candidate)
  assert.equal(bundle.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
  assert.equal(bundle.occupiedServices.status,'unavailable')
  assert.equal(bundle.selectedWaterEvent.status,'unavailable')
  assert.equal(bundle.stairCorrespondence,null)
  const native = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
  const retained = await native.readStairRouteCase()
  assert.equal(retained.levels.storageDeckMm,null)
  assert.equal(retained.loftOption,null)
  assert.equal(retained.levels.upperCeilingMm,levels.upperCeilingMm)
  const roof = retained.roof
  assert.deepEqual([roof.eaves,roof.pitchDeg,roof.ridgeInset,roof.overhang,roof.buildDepth],[6800,25,2125,200,300])
  const ridge = ringRoofHeightAtDistance(roof,roof.ridgeInset)
  const old = read(path.steel), savedRoof = read(path.fixedRoof), occupied = read(path.occupied).model
  const request = await native.readSteelPrecastCase()
  const steel = await native.steelPrecastCase({...request.comparison,settings:old.settings})
  assert.deepEqual(steel.source,old.source)
  assert.deepEqual(steel.section,old.section)
  assert.equal(steel.settings.firstFflMm,levels.firstMm)
  assert.equal(steel.settings.groundCeilingMm,levels.groundCeilingMm)
  assert.equal(savedRoof.retained.eavesMm,roof.eaves)
  const fixed = savedRoof.rows.find((r: {firstFflMm:number})=>r.firstFflMm===levels.firstMm)
  assert.ok(fixed)
  near(fixed.stackMarginMm,steel.section.ordinaryMarginMm)
  near(fixed.archClearanceMm,steel.section.archClearanceMm)

  // Occupied source and nominal plan have different aperture set-outs. Keep both.
  const s = steel.stair, a = localTrials.stair
  const oldY = occupied.stair[1], nominalY = retained.stair.originXYMm[1]
  const oldGuard = occupied.lowCillWindowGuard
  const finish = s.finishedWestEdgeMm
  const rail = oldGuard.handrail.existingEW[0]
  const stair = {
    sourceId: 'occupied-water-replan', occupiedOriginY:oldY, nominalOriginY:nominalY, originDifference:oldY-nominalY,
    footprint:occupied.stair, aperture:occupied.protectedRoofClosureDomains.rectangles.find((r: [string,number[]])=>r[0]==='stairVoid')[1].slice(2),
    risers:s.risers,riseMm:(levels.firstMm-levels.groundMm)/s.risers, goingMm:s.goingMm,
    representedArrivalHeadroom:levels.upperCeilingMm-levels.firstMm,
    nativeTrimmerClearance:s.finishedTrimmerClearanceMm, nativeMidlanding:s.landing.firstFflMm,
    independentTrial: {headerClearMm:a.headerTrialClearMm, midSteelGapMm:a.midSteelGapTrialMm,
      basis:'Reported bounded occupied section trial; not recomputed by this integration or adopted.'},
    guard:{...a.guard,heightMm:a.guard.top-a.guard.bottom,finishMarginMm:a.guard.movedX[0]-finish,
      railMarginMm:rail-a.guard.movedX[1], selected:false},
    fullRouteAccepted:false, installedGuardAccepted:false,
  }
  near(stair.originDifference,600); near(stair.riseMm,190)
  assert.deepEqual(stair.aperture,[2388,4323]); near(stair.guard.finishMarginMm,3); near(stair.guard.railMarginMm,17)

  const b = localTrials.study, south = read(path.south), oldJunction = read(path.host).study
  assert.deepEqual(oldJunction.axis,south.axis)
  const flange = [south.axis[0]-steel.settings.sections.edge.widthMm/2,south.pad[1],south.axis[0]+steel.settings.sections.edge.widthMm/2,south.pad[3]]
  const relative = 2*b.settingEach
  const flangePad = margins(b.pad,flange).map(x=>x-relative)
  const padHost = margins(b.host,b.pad).map(x=>x-relative)
  const finishWorst = Math.min(b.host[1]-b.finishedFaces[0],b.finishedFaces[1]-b.host[3])-relative
  const study = {sourceId:'occupied-steel-south-terminal',flange,pad:b.pad,host:b.host,finishedFaces:b.finishedFaces,
    flangePadMargins:flangePad,padHostMargins:padHost,finishWorstMm:finishWorst,
    grossUnderEdgeMm:steel.section.deepestSteelBottomMm-levels.groundCeilingMm,
    sourceHeadBedDepths:oldJunction.sourceDepths,
    headBedBondFireAirMovementAccepted:false,continuousLowerTransferAccepted:false}
  assert.ok(min(flangePad)>=1 && min(padHost)>=1 && finishWorst>=27)

  const c = localTrials.cleat, grid = read(path.grid), x=c.rodXY[0], y=c.rodXY[1]
  const previousPassage=read(path.cleat).successorPassages
  assert.deepEqual([x,c.diameter,c.setting],[previousPassage.eastXMm,previousPassage.grossWidthMm,previousPassage.settingEachMm])
  const beam = grid.crossBeams['court-NE'], girder = grid.girders['court-E']
  const beamRect = [beam.a[0],beam.a[1]-beam.width/2,beam.b[0],beam.b[1]+beam.width/2]
  const h = (id: string)=>grid.heads.find((r: {id:string})=>r.id===id)
  const p30=h('P30'), p37=h('P37'), p31=h('P31')
  const cap = [p30.xy[0]-p30.capXY[0]/2,p30.xy[1]-p30.capXY[1]/2,p30.xy[0]+p30.capXY[0]/2,p30.xy[1]+p30.capXY[1]/2]
  const panel = steel.precastFloor.units.find(r=>r.id==='east-gallery-north/P1')!
  const portal = steel.portalBearings.pads.find(r=>r.id==='portal-court/east')!
  const bearingEnd = panel.rect[0]+panel.bearings[0].nominalMm
  const outboardFinish = steel.portalBearings.walls.find(r=>r.id==='loggia-east-weather')!.candidateCoreMm[1]+27
  const opening = square(x,y,c.diameter+2*c.setting), extended = square(x,y,c.diameter+2*(c.setting+c.extraPanelSetting))
  const reserve = square(x,y,c.diameter+2*c.reserveEach)
  const weights = (xx:number,yy:number)=>{
    const wb=(xx-p30.xy[0])/(p37.xy[0]-p30.xy[0])
    const wc=(yy-p30.xy[1]-wb*(p37.xy[1]-p30.xy[1]))/(p31.xy[1]-p30.xy[1])
    return [1-wb-wc,wb,wc]
  }
  const cleat = { sourceId:'occupied-portal-court/east',rodXY:c.rodXY,beamRect,capRect:cap,opening,extended,reserve,
    beamMargins:margins(beamRect,reserve),capMargins:margins(cap,reserve),
    panelMargins:margins(panel.rect,opening),extendedPanelMargins:margins(panel.rect,extended),
    bearingMarginMm:opening[0]-bearingEnd,extendedBearingMarginMm:extended[0]-bearingEnd,
    dryFinishMarginMm:opening[0]-outboardFinish,beamEndToRodMm:x-portal.beamFootprint[2],
    grossBridgeHeightMm:steel.section.portalSteelTopMm-steel.section.plankEndTopMm,
    existingCourtEndCantileverMm:girder.extent[1]-p37.xy[1],beamZ:beam.z,
    unitDownwardMomentAboutP30Knm:[-(y-p30.xy[1])/1000,(x-p30.xy[0])/1000],
    threeHeadWeights:weights(x,y),minimumWeightAtSetting: min([-10,10].flatMap(dx=>[-10,10].flatMap(dy=>weights(x+dx,y+dy)))),
    twoHeadVerticalOnlyPossible:false,
    controls:{eastShift31Margin:margins(beamRect,square(x+31,y,c.diameter+2*c.reserveEach))[2],
      westShift2DryMargin: opening[0]-2-outboardFinish, enlargedOpeningBearingMargin:extended[0]-4-bearingEnd,
      adverseNEWeight:weights(x+30,y+30)[0]},
    strengthAccepted:false,anchorageAccepted:false,physicalDryRouteAccepted:false}
  near(min(cleat.beamMargins),30); near(cleat.capMargins[2],-120); near(cleat.extendedBearingMarginMm,3.75)
  assert.ok(cleat.threeHeadWeights.every(w=>w>0) && cleat.controls.adverseNEWeight<0)
  near(cleat.controls.eastShift31Margin,-1); near(cleat.controls.westShift2DryMargin,-.25); near(cleat.controls.enlargedOpeningBearingMargin,-.25)

  type Window = {id:string;wall:string;centre:number;width:number;sill:number;head:number;spring:number;radialRingTrial:number;kind:string}
  const windows=(occupied.archOpeningRegister.FIRST as Window[]).filter(w=>w.kind==='window').map(w=>({
    id:w.id,wall:w.wall,centre:w.centre,width:w.width,rawSillZ:occupied.sections.firstFFL+w.sill,
    rawHeadZ:occupied.sections.firstFFL+w.head,rawSpringZ:occupied.sections.firstFFL+w.spring,
    rawCrownZ:occupied.sections.firstFFL+w.head+w.radialRingTrial,
    localSill:occupied.sections.firstFFL+w.sill-levels.firstMm}))
  const d=localTrials.facade
  const facade = { sourceId:'occupied-arch-opening-register',windows,guardPlane:d.guardPlane,
    frameGapAfterUncertainty:d.guardPlane[0]-d.frameMax-d.uncertainty,
    guardTopOnlyAtAdjacentWalkableFfl:levels.firstMm+d.guardAboveWalkableFloor,
    crownMarginMm:levels.upperCeilingMm-Math.max(...windows.map(w=>w.rawCrownZ)),
    radiatorRelocationTrials:d.trialRadiators,
    radiatorTrialScope:'Coordinates reported for local review; complete emitter bodies, room operation, connections and product qualification not replayed by this wrapper.',
    shiftedBranchExcessMm:d.oldBranchLocal-(levels.upperCeilingMm-levels.firstMm),
    retainedBranchLocalMm:d.upperBranchRetainedGlobal-levels.firstMm,
    guardFixingsAndLoadsAccepted:false,actualRadiatorAndRoutingAccepted:false}
  assert.equal(windows.length,25); assert.deepEqual([400,500,600].map(z=>windows.filter(w=>w.localSill===z).length),[19,5,1])
  near(facade.crownMarginMm,35);near(facade.frameGapAfterUncertainty,7.5)

  const heel=read(path.heel), band=heel.exclusion
  const width=170, centre=(band.lo+band.hi)/2
  const retainedWeatherAtCore=heel.section.minWeather
  const roofHost={occupiedEaves:occupied.roofDevelopment.eavesDatum,occupiedNormalStack:occupied.roofDevelopment.totalNormal,
    occupiedVerticalStack:occupied.roofDevelopment.totalVertical,retainedWeatherAtCore,
    translatedWholeStackUnderside:retainedWeatherAtCore-occupied.roofDevelopment.totalVertical,
    ceilingDifference:retainedWeatherAtCore-occupied.roofDevelopment.totalVertical-levels.upperCeilingMm,
    finiteHeelBand:[band.lo,band.hi],heelStrip:[centre-width/2,centre+width/2],
    heelEdgeMarginAfter10:(band.hi-band.lo-width)/2-10,wide174Control:(band.hi-band.lo-174)/2-10,
    scope:'Distinct footprint elevation comparisons; not a solid collision or material diagnosis.',
    actualRoofLayerAndHeelAccepted:false}
  near(roofHost.heelEdgeMarginAfter10,1.5); near(roofHost.wide174Control,-.5)

  return {schema:'owner-fixed-roof-height-comparison/1',units:'mm',ownerSelectedLevels:levels,
    sources:{gitBlobs:Object.fromEntries(files.map(p=>[p,blob(p)])),nominalPlanDigest:bundle.source.planDigest,
      nominalPlanParentDigest:sha256SemanticFingerprint(north),retainedStairSource:retained.source,
      occupiedModelDigest:sha256SemanticFingerprint(occupied),steelSource:steel.source},
    nominal:{id:candidate.source.id,planScope:bundle.plans.status,roof,ridge,loft:null,
      occupiedServices:bundle.occupiedServices.status,water:bundle.selectedWaterEvent.status,stairCorrespondence:bundle.stairCorrespondence},
    steelFloorOnly:{section:steel.section,discardedRaisedRoof:steel.vertical,adoptRaisedRoof:false},
    occupiedTrial:{stair,study,cleat,facade,roofHost},
    joinsHeld:['Nominal corridor/occupied stair aperture source correspondence','Finished stair and supported trimmer','Study terminal head/bed/bond/fire/air/movement','Portal positive signed cleat and anchor capacity','Independent dry receiving and failure route','Complete roof layers and heel transfer','Window guards and fixings','Upper heating/service routing','Whole signed foundation path'],
    combinedPhysicalAcceptance:false,constructionApproval:false,canonicalHouseChanged:false}
}
type Result = Awaited<ReturnType<typeof proof>>
/** Comparison plate, not assembled or publication drawing. Every dimension is
 * emitted from the same receipt as the checks; separate panels have separate scales. */
function plate(r:Result){
  const p=r.occupiedTrial, z=(v:number)=>330-v/29
  const text=(x:number,y:number,value:string,size=12)=>`<text x="${x}" y="${y}" font-size="${size}">${value}</text>`
  const line=(x:number,y:number,xx:number,yy:number,stroke='#326b68')=>`<path d="M${x} ${y}L${xx} ${yy}" stroke="${stroke}" fill="none"/>`
  const rect=(x:number,y:number,w:number,h:number,fill:string,stroke='#326b68')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`
  const cp=p.cleat, sx=(x:number)=>450+(x-7200)/2.4, sy=(y:number)=>345-(y-7750)/2.4
  const planRect=(b:readonly number[],fill:string,stroke:string)=>rect(sx(b[0]),sy(b[3]),(b[2]-b[0])/2.4,(b[3]-b[1])/2.4,fill,stroke)
  const g=r.ownerSelectedLevels
  const rows= [[g.groundMm,'GF 0'],[g.groundCeilingMm,'Ceiling +3100'],[g.firstMm,'FFL +3800'],[g.upperCeilingMm,'Ceiling +6550']] as const
  const labels=[
    text(30,36,'OWNER HEIGHTS · RETAINED ROOF',20),text(30,55,'Nominal house section, not occupied assembly. No loft.'),
    line(40,z(r.nominal.roof.eaves),190,z(r.nominal.ridge)),line(190,z(r.nominal.ridge),340,z(r.nominal.roof.eaves)),
    ...rows.flatMap(([height,label])=>[line(40,z(height),340,z(height)),text(45,z(height)-5,label)]),
    text(150,z(1550),'3100 clear',14),text(150,z(5175),'2750 clear',14),
    text(430,36,'OCCUPIED · ANCHOR RESERVATION',20),text(430,55,'Separate plan source, not roof geometry.'),
    planRect(cp.capRect,'#f3e5cc','#9c7040'),planRect(cp.beamRect,'none','#326b68'),planRect(cp.reserve,'#cadbd2','#326b68'),
    planRect(cp.opening,'#fff','#4a4140'),
    text(450,357,'Historical cap (tan) / actual beam (outline)'),
    text(450,374,'Reserve: '+Math.min(...cp.beamMargins)+' mm to beam edge'),
    text(450,391,'Cap edge '+cp.capMargins[2]+' mm; anchor not proved'),
    text(30,373,'Occupied comparison only:',14),
    text(30,393,'25 retained raw windows; lowest sill '+Math.min(...p.facade.windows.map(w=>w.localSill))+' mm above FFL'),
    text(30,410,'Stair origin differs by '+p.stair.originDifference+' mm; local head / guard held'),
    text(30,427,'Study host minimum face finish '+p.study.finishWorstMm+' mm; bed and bond held'),
    text(30,444,'Roof host: full-layer join, cleat, guard, water, signed structure held.'),
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="850" height="470" viewBox="0 0 850 470"><rect width="850" height="470" fill="#fffdf9"/><g font-family="Georgia,serif" fill="#263934">${labels.join('')}</g></svg>\n`
}
const main = process.argv[1]===fileURLToPath(import.meta.url)
if(main){
  if(process.argv.includes('--design')) process.stdout.write(JSON.stringify(createOwnerFixedRoofCandidate())+'\n')
  else {
    const result=await proof(), content=JSON.stringify(result,null,2)+'\n', outfile=new URL('result.json',import.meta.url)
    const svg=plate(result), drawing=new URL('sections.svg',import.meta.url)
    if(process.argv.includes('--write')){writeFileSync(outfile,content);writeFileSync(drawing,svg)}
    else if(process.argv.includes('--check')){assert.equal(readFileSync(outfile,'utf8'),content);assert.equal(readFileSync(drawing,'utf8'),svg)}
    else process.stdout.write(content)
  }
}
