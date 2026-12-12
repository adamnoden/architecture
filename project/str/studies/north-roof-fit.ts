import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { ringRoofHeight } from '../../../compiler/reference-house/georgian/roof-surfaces.js'
import { readCurrentCourtIntake, readSelected } from '../../rwt/studies/selected-water-event.mjs'

function verifiedJson(raw: Buffer, expected?: string) {
  if (expected) {
    const blob = createHash('sha1').update('blob ' + raw.length + '\0').update(raw).digest('hex')
    assert.equal(blob, expected, 'Changed roof interface. Reconcile the source before projection.')
  }
  return JSON.parse(raw.toString('utf8'))
}
const input = (path: string, expected?: string) => verifiedJson(readFileSync(path), expected)
const receiverBlob = 'cf3caf0d9ec0dffb06b712ef099e68dec804d47c'
export function readRoofGutter(raw: Buffer) {
  const profile = verifiedJson(raw, receiverBlob).profiles.A
  assert.ok([profile.front, profile.back, profile.bottom, ...profile.q].every(Number.isFinite))
  return profile
}
export function toolCrown(rise: number, radius: number, offset: number) {
  assert.ok([rise, radius, offset].every(Number.isFinite) && radius > 0 && Math.abs(offset) <= radius,
    'Tool outside circular return domain')
  return rise + Math.sqrt(radius**2-offset**2)
}
const close = (a: number, b: number) => assert.ok(Math.abs(a-b) < 1e-6, `${a} != ${b}`)

// Reauthor the independent seat dimensions from the X7300 inboard trial.
// Wallhead and sole are already absolute /10 elevations. No second storey shift.
const seat = { dx: -240.625, primaryWidth: 140, primaryDepth: 200, hipWidth: 140,
  heelLength: 100, receiverSide: 140, setting: 10, minimumWeb: 10,
  head: 6830, lowerBed: 10, receiver: 150, upperBed: 10, sole: 12 }

export async function deriveNorthRoofFit() {
  const gutter = readRoofGutter(readFileSync('project/rwt/studies/live-receiver-renewal.json'))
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
  const had = input(source.path,source.blob).model, intake = input(current.path,current.blob)
  const serviceMethod = new URL('../../rwt/studies/joined-service-routes.mjs', import.meta.url)
  const { serviceRoutes } = await import(serviceMethod.href)
  const { record: service } = serviceRoutes()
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
  const carton = { width: 770, depth: 100, height: 2050, lift: 300 }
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
  const railProjection: number = had.stairGuard.handrail.wallsideProjection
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
    const tool = toolCrown(reach.shoeRange[1] + reach.returnLeg, 175, reach.inletAxis[0]+150-secondaryQ-10)
    return { roof, pitchDeg, eaves, ridge: ringRoofHeight(roof,shell/2,ridgeInset), vertical: roof.buildDepth,
      addedWallM2: lift*4*(shell+width)/1e6, peakClear: under(shell/2,ridgeInset)-deck,
      seat: [heelfoot(northCourt,-1),heelfoot(northGarden,1)],
      gutterBackGap: under(northCourt.x,shell-reach.gutter[0])-gutter.back,
      noseBottom: under(northCourt.x,shell-court-overhang),
      turnClear: under(west,yTurn)-landing,
      walkClear: under(east,yStart)-deck,
      railEdgeClear: under(east-railProjection,yStart)-deck,
      cartonReserve: under(xBack+carton.width/2,yStart)-deck-carton.height-carton.lift,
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
  const offsets = [court+overhang,primaryQ,secondaryQ]
  // Only the horizontal runoff areas transfer. The height, discharge
  // momentum, wind and wetting performance of the previous edge do not.
  const eventPath = 'project/rwt/studies/selected-water-event.json'
  assert.ok(intake.sourceBlobs[eventPath])
  const rain = input(eventPath,intake.sourceBlobs[eventPath]).duty.syntheticRainfallMmPerHour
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
  const inward = (total-sky)*rain/3600, courtFlow = sky*rain/3600
  const { duty, longBackup } = intake.incoming
  const [ordinary,long] = intake.basket.cases
  const extraHead = wallHead(taller,7880)
  const pairedShort = intake.inlet.cases.find((v: {length:number}) => v.length === 200).pairedEdgeHighAndShort
  const raisedSuccessor = (lift:number) => {
    assert.ok(Number.isFinite(lift) && lift>=1250)
    const profile=trial(50,lift)
    return {profile,head:wallHead(profile,7855+lift-1250)}
  }
  return {
    raisedSuccessor,
    stairSource: { windows:had.openings, grille:had.lowCillWindowGuard, guard:had.stairGuard,
      void:had.void, facts:r.settings.stairConstruction, groundCeiling:r.settings.groundCeilingMm,
      axes:r.geometry.stair.bearingAxesYMm, southHeader:r.beams.find(b=>b.id==='stair-upper-header')! },
    source: { house: source.blob, water: current.blob, gutter: receiverBlob, event: intake.sourceBlobs[eventPath], floorCase: r.source.caseDigest },
    cases, seat, sole, normal, rise, low, high, stockZ, minX, maxX, alternateHeads, extraHead,
    originalRidge: r.vertical.ridgeMm, noseMargins: offsets.map(nose),
    shell, court, ridgeInset, overhang, primaryQ, secondaryQ, near, far, seam, offsets,
    first, deck, west, east, yStart, yTurn, xBack, carton, landing, handoff, northCourt, northGarden,
    window, railProjection, yNorth: yStart+run, going: r.stair.goingMm, steps: r.stair.risers/2,
    layers: layers.map(([id,t]) => ({ id, thickness: id === 'primary' ? seat.primaryDepth : t })),
    gutter: { bottom: gutter.bottom, back: gutter.back, front: gutter.front, limits: reach.gutter },
    straight: { endDry: straight.endDry, crest: straight.crest, stroke: straight.stroke },
    water: { inward, courtFlow, duty, longBackup, ordinary, long, pairedShort, service },
    completeBasis: false as const, permanentAccessRequired: true as const,
  }
}
