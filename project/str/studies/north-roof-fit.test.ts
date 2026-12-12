import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { ringRoofHeight } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import { readCurrentCourtIntake, readSelected } from '../../rwt/studies/selected-water-event.mjs'

const input = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const close = (a: number, b: number) => assert.ok(Math.abs(a-b) < 1e-6, `${a} != ${b}`)

// Reauthor the independent seat dimensions from the X7300 inboard trial.
// Wallhead and sole are already absolute /10 elevations. No second storey shift.
const seat = { dx: -240.625, primaryWidth: 140, primaryDepth: 200, hipWidth: 140,
  heelLength: 100, receiverSide: 140, setting: 10, minimumWeb: 10,
  head: 6830, lowerBed: 10, receiver: 150, upperBed: 10, sole: 12 }

test('one occupied upper storey tests both north heels, the west return and the court collection edge', async () => {
  const c = prepareCurrentDesignCompile(readGeorgianDesignSnapshot()), q = await c.readSteelPrecastCase()
  const r = await c.steelPrecastCase({ ...q.comparison, settings: { ...q.comparison.settings,
    schema: 'str-steel-precast-settings/10', caseId: 'north-roof-fit-screen',
    serviceSpineSupport: 'masonry-ns-east', camberReserveMm: 25,
    rearEndPlate: input('project/str/studies/rear-endplate-inputs.json'),
    upperWallEdits: input('project/str/studies/upper-wall-termination-inputs.json'),
    upperEnvelopeCore: input('project/str/studies/upper-envelope-core-inputs.json') } })
  const g = r.wholeFloorGravity
  assert.ok(g.status === 'computed-boundary-ledger' && g.upperEnvelopeCoreStock && g.envelopeReceiverPaths)
  const stock = g.upperEnvelopeCoreStock, paths = g.envelopeReceiverPaths
  const source = readSelected(), current = readCurrentCourtIntake()
  const had = input(source.path).model, intake = input(current.path)
  const serviceMethod = new URL('../../rwt/studies/joined-service-routes.mjs', import.meta.url)
  const { serviceRoutes } = await import(serviceMethod.href)
  const { record: service } = serviceRoutes()
  const gutter = input('project/rwt/studies/live-receiver-renewal.json').profiles.A
  assert.equal(intake.sourceBlobs[source.path], source.blob)
  assert.deepEqual(service.source, { path: current.path, blob: current.blob })
  const layers: [string,number][] = had.roofDevelopment.normalLayers
  const { pitch, overhang, ridgeInset, eavesDatum } = had.roofDevelopment
  const [court, courtY, width, depth] = r.geometry.courtXYWHMm, shell = had.shell
  assert.deepEqual([court, courtY, width, depth], had.court)
  assert.ok(court === courtY && width === depth && width + 2*court === shell && ridgeInset*2 === court)
  const { firstFflMm: first, eavesMm: control, atticDatumMm: deck } = r.vertical
  const shift = first - had.sections.firstFFL
  close(deck, had.sections.atticDatum + shift)
  close(control, eavesDatum + shift)
  const [west, yStart, w, run] = had.stairGuard.finishedAperture
  const east = west + w, yTurn = yStart + r.stair.goingMm * (r.stair.risers/2 - 1)
  const [xOut, xBack] = r.stair.flightCentreXMm
  close(west, r.stair.finishedWestEdgeMm)
  close(east, xBack + r.stair.finishedFlightWidthBeforeRailMm/2)
  close(xOut, west + r.stair.finishedFlightWidthBeforeRailMm/2)
  close(yStart, r.stair.footprintXYWHMm[1])
  close(yTurn, had.stairGuard.treadGeometry.midlandingNose[0])
  const bedroom = r.geometry.upperWalls.find(wall => wall.id === 'bed2-L-north')!
  const handoff = yStart - bedroom.core[1] - bedroom.faceFinish[1]
  const window = r.geometry.upperEnvelopeCoreSource!.firstArches.find(a => a.id === 'west-window-2')!
  assert.deepEqual([window.wall, window.centre, window.width, window.sill, window.head], ['outer-west',7400,1000,750,2850])
  const landing = (first + deck)/2
  assert.ok(window.centre + window.width/2 > yTurn && window.centre - window.width/2 < yStart + run
    && first + window.sill < landing && landing < first + window.head)
  close(handoff,1088)
  close(landing,5525)
  assert.ok(handoff < 1100)
  const [northCourt, northGarden] = ['court', 'garden'].map(side => {
    const id = 'portal-' + side
    const [padX,y] = g.locatedPadInterfaces.find(p => p.padId === id + '/east')!.reactionXYMm
    const x = padX + seat.dx, half = seat.receiverSide/2
    // Disjoint stock pieces only. Trace the entire receiver area to the same portal.
    const area = stock.walls.flatMap(wall => wall.pieces.map(p => {
      const route = paths.find(f => f.pieceId === p.id && f.wallId === wall.id)
      if (route?.receiverId !== id || route.kind !== 'finite-steel-plan-contact') return 0
      const [a,b,c,d] = p.rectXYXYMm
      return Math.max(0,Math.min(x+half,c)-Math.max(x-half,a))*Math.max(0,Math.min(y+half,d)-Math.max(y-half,b))
    })).reduce((a,b) => a+b, 0)
    close(area, seat.receiverSide**2)
    return { x,y }
  })
  assert.deepEqual([northCourt,northGarden], [{x:7300,y:8082.5},{x:7300,y:11667.5}])
  const sole = seat.head + seat.lowerBed + seat.receiver + seat.upperBed + seat.sole
  const normal = layers.reduce((d,[id,t]) => d + (id === 'primary' ? seat.primaryDepth : t),0)
  assert.deepEqual(layers.map(([id])=>id), ['primary','lowerBoards','metalAVCL','bareCellularGlass','breather','ventCounterrail','openBoards','zinc'])
  const lowerDripNormal = layers.slice(layers.findIndex(([id]) => id === 'breather')+1).reduce((d,[,t])=>d+t,0)
  const rise = (normal-had.roofDevelopment.totalNormal)/Math.cos(pitch*Math.PI/180)
  const { primaryQ, secondaryQ } = intake.frame.capture
  const { straight, reach } = service.roof
  const [near, far] = straight.endWet
  const seam = straight.bays[2].p[0]
  assert.ok(seam > primaryQ && seam < shell-secondaryQ)
  assert.deepEqual(reach.gutter, [court-gutter.q[1],court-gutter.q[0]])
  assert.ok(gutter.modules.at(-1).p[0] < northCourt.x && northCourt.x < gutter.modules.at(-1).p[1])
  const nose = (q: number) => shell - q - northCourt.x - seat.primaryWidth/2 - seat.hipWidth/Math.SQRT2 - seat.setting
  function trial(pitchDeg: number, lift: number) {
    const rad = pitchDeg*Math.PI/180, eaves = control + lift
    const roof = { shell, courtInset: court, ridgeInset, overhang, pitchDeg, eaves, buildDepth: normal/Math.cos(rad) }
    const under = (x: number,y: number) => ringRoofHeight(roof,x,y) - roof.buildDepth
    const heelfoot = ({x,y}: {x:number,y:number}, side: number) =>
      under(x, y + side*(seat.heelLength/2 + seat.setting)) - sole - seat.minimumWeb
    // Both widths on this return lie west of the court. Y4432.5–8755.5 never
    // changes the nearest face, so the upper nose and midlanding give exact cuts.
    assert.ok(yStart > east && shell-yStart-run > east)
    const primary = ringRoofHeight(roof,seam,primaryQ)
    const secondary = ringRoofHeight(roof,seam,secondaryQ) - lowerDripNormal/Math.cos(rad)
    // Capture the same end section used by the RWT straight exchange, away
    // from the corner primary. Keep the tool and tray fixed in ground Z.
    const tool = reach.shoeRange[1] + reach.returnLeg + Math.sqrt(175**2 - (reach.inletAxis[0]+150-secondaryQ-10)**2)
    return { pitchDeg, eaves, ridge: ringRoofHeight(roof,shell/2,ridgeInset), vertical: roof.buildDepth,
      addedWallM2: lift*4*(shell+width)/1e6, peakClear: under(shell/2,ridgeInset)-deck,
      seat: [heelfoot(northCourt,-1),heelfoot(northGarden,1)],
      gutterBackGap: under(northCourt.x,shell-reach.gutter[0])-gutter.back,
      noseBottom: under(northCourt.x,shell-court-overhang),
      turnClear: under(west,yTurn)-landing,
      walkClear: under(east,yStart)-deck,
      cartonReserve: under(xBack+770/2,yStart)-deck-2050-300,
      primary, secondary, toolGap: secondary-10-tool, secondaryOverCrest: secondary-straight.crest }
  }
  const cases = [trial(pitch,0),trial(pitch,rise),trial(50,900),trial(50,1250)]
  const [retained, limited, raised, taller] = cases

  // Test a continuous new head on the two complete disjoint envelope rings.
  // Charge above the source's stock budget once at internal T intersections.
  // No full height extension of the interior partitions or free arch transfer.
  const envelope = r.geometry.upperEnvelopeCoreSource!
  const stockZ = first + stock.heightBudgetMm
  for (const a of envelope.firstArches) assert.ok(first + a.head < stockZ)
  for (const p of envelope.firstPorts) assert.ok(first + p.localZMm + p.radiusMm < stockZ)
  const area = ([x,y,u,v]: readonly number[]) => (u-x)*(v-y)
  const ring = stock.walls.reduce((a,w) => a + area(w.rectXYXYMm),0)
  const intersections = stock.overlapDomains.reduce((a,p)=>a+p.areaMm2,0)
  const pieces = stock.walls.flatMap(w => w.pieces)
  close(ring, pieces.reduce((a,p)=>a+area(p.rectXYXYMm),0) + intersections)
  const portalAreas = ['portal-court','portal-garden'].map(id =>
    pieces.reduce((a,p) => {
      const route = paths.find(f=>f.pieceId === p.id && f.wallId === p.wallId)
      return route?.receiverId === id && route.kind === 'finite-steel-plan-contact' ? a+area(p.rectXYXYMm) : a
    },0))
  function wallHead(v: typeof raised, head: number) {
    const extra = head-stockZ, dz = head-seat.head
    assert.ok(extra > 0)
    const charge = (mm2: number) => mm2*extra*stock.weightKnM3/1e9
    const newSole = sole + dz
    const face = v.eaves-v.vertical
    return { head, newSole, webAfterSetting: Math.min(...v.seat) + seat.minimumWeb - dz,
      additionalKn: charge(ring), overJunctionsKn: charge(intersections), portalProjectionKn: portalAreas.map(charge),
      wallKnPerM: charge(1000*envelope.coreWidthMm),
      // Signed unit pressure on the new panel between two REQUIRED lines of lateral support.
      // No welded or masonry fixity. Each edge receives half the uniform action.
      eachRestraintKnPerMPerKpa: extra/2000,
      faceBelowHead: head-face, closureAtCore: face + (northCourt.y-(shell-court)-seat.receiverSide/2)*Math.tan(v.pitchDeg*Math.PI/180)-head }
  }
  const alternateHeads = [wallHead(raised,7505),wallHead(taller,7855)]
  const jamb = envelope.firstArches.find(a=>a.id==='court-north-1')!
  const minX = jamb.centre + jamb.width/2 + seat.receiverSide/2 + seat.setting
  const maxX = northCourt.x + nose(secondaryQ)
  close(minX,7280)
  close(maxX-minX,-3.994949)
  for (const h of alternateHeads) {
    close(h.webAfterSetting,22.115075)
    assert.ok(h.faceBelowHead > 0 && h.closureAtCore > 0)
  }
  assert.ok(wallHead(taller,7880).webAfterSetting < 0)
  close(alternateHeads[0].additionalKn,115.5308)
  close(alternateHeads[1].additionalKn,182.3668)
  close(alternateHeads[1].overJunctionsKn,4.338565)
  close(alternateHeads[1].eachRestraintKnPerMPerKpa,0.4775)
  close(alternateHeads[1].faceBelowHead,120.637779)
  close(alternateHeads[1].closureAtCore,192.197539)
  for (const f of alternateHeads[1].portalProjectionKn) close(f,9.338945)
  close(normal,620.7)
  close(sole,7012)
  close(rise,132.4053502755)
  close(retained.ridge,r.vertical.ridgeMm)
  for (const side of [0,1]) {
    close(retained.seat[side],-129.797837)
    close(limited.seat[side],2.607513)
    close(raised.seat[side],687.115075)
  }
  close(limited.peakClear,638.442450)
  close(limited.gutterBackGap,110.907910)
  close(raised.walkClear,1841.549242)
  close(raised.cartonReserve,-315.386676)
  close(taller.cartonReserve,34.613324)
  close(taller.addedWallM2,77.5)
  assert.ok(raised.turnClear > 2000 && raised.peakClear > 2000 && raised.walkClear < 2000)
  // A 350 lift is a complete-shell change. No downstand to the original
  // receiver is assumed viable merely because space opens up above it.
  close(taller.ridge-raised.ridge,350)
  close(taller.seat[0]-raised.seat[0],350)
  const offsets = [court+overhang,primaryQ,secondaryQ]
  assert.deepEqual(offsets.map(q=>Math.min(q-near,far-q)),[-25,50,40])
  close(nose(offsets[0]),71.005051)
  close(nose(primaryQ),-3.994949)
  close(nose(secondaryQ),-23.994949)
  close(limited.primary,7454.170744)
  close(limited.secondary,7362.422261)
  close(limited.toolGap,267.422261)
  close(limited.secondaryOverCrest,377.422261)

  // Only the horizontal runoff areas transfer. The height, discharge
  // momentum, wind and wetting performance of the previous edge do not.
  const rain = input('project/rwt/studies/selected-water-event.json').duty.syntheticRainfallMmPerHour
  const sky = ((shell-2*primaryQ)/1000)**2, total = ((shell-2*ridgeInset)/1000)**2
  // One outer and one inward face under separate signed 1 kPa unit
  // normal pressures. Retain each force component without cancellation.
  const outer = ((shell+2*overhang)/1000)**2
  const pressure = (degrees: number) => {
    const a = degrees*Math.PI/180
    const face = (planM2: number) => ({ vertical: planM2, horizontal: planM2*Math.tan(a) })
    return { outside: face((outer-total)/4), inside: face((total-sky)/4), coveringM2: (outer-sky)/Math.cos(a) }
  }
  const low = pressure(pitch), high = pressure(raised.pitchDeg)
  close(high.coveringM2-low.coveringM2,65.616167)
  close(low.outside.horizontal,10.922965)
  close(high.outside.horizontal,27.916083)
  close(low.inside.horizontal,5.987390)
  close(high.inside.horizontal,15.302116)
  close(high.inside.vertical,low.inside.vertical)
  close(high.outside.vertical,low.outside.vertical)
  for (const row of cases) {
    assert.ok(row.secondaryOverCrest > 0 && row.toolGap > 0)
    close(row.primary - gutter.bottom,row.eaves-(primaryQ-court)*Math.tan(row.pitchDeg*Math.PI/180)-gutter.bottom)
  }
  close(limited.primary-gutter.bottom,864.170744)
  close(taller.primary-gutter.bottom,1782.267762)
  const inward = (total-sky)*rain/3600, courtFlow = sky*rain/3600
  const { duty, longBackup } = intake.incoming
  close(inward,service.roof.tributary.roofDuty)
  close(courtFlow,service.roof.tributary.directCourt)
  close(inward+courtFlow,duty)
  const [ordinary,long] = intake.basket.cases
  close(ordinary.flow,duty)
  close(long.flow,longBackup)
  close(service.ground.normal.nominalClean40,4.8599005)
  assert.ok(service.ground.normal.nominalClean40 > duty)
  close(intake.inlet.cases.find((v: {length:number})=>v.length===200).pairedEdgeHighAndShort-duty,0.026249)
  close(service.ground.concentrated.uniformHigh,1.00898431)
  close(ordinary.halfObstructedReserve,3.71799044)
  close(long.halfObstructedReserve,-12.46197869)
  close(service.ground.failedBasket.firstSideOvertopping,-180.1775)
  assert.ok(service.ground.concentrated.uniformHigh < duty)
  assert.ok(ordinary.halfObstructedReserve > 0 && long.halfObstructedReserve < 0)
  assert.ok(service.ground.failedBasket.firstSideOvertopping < service.ground.sourceStage)
  assert.equal(service.disposition.complete,false)
})
