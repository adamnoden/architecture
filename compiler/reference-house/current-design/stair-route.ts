import { admitStairOccupation, compileStairOccupation, createNominalStairOccupationDefaults, type StairOccupationInput } from './assemblies/stair-route-occupation.js'
import { sha256SemanticFingerprint } from '../../core/identity.js'
import { returnStairToDrawingPrimitives } from '../../architectural-drawing/stair-drawing.js'
import { mm } from '../../units.js'
import { ringRoofHeight, ringRoofHeightAtDistance, type RingRoofSource } from '../georgian/roof-surfaces.js'
import type { CurrentDesignResolution } from './resolve.js'
import type { DrawingPrimitiveV2 } from '../../publication-drawing-v2/model.js'

type XY = readonly [number, number]
type Rect = readonly [number, number, number, number]
export interface StairRouteGeometry {
  readonly schema: 'current-stair-route-case/1'
  readonly id: string
  readonly units: 'mm'
  readonly datum: 'shell-south-west/source-ground-floor'
  readonly source: { readonly id: string; readonly basis: 'nominal' | 'occupied'; readonly geometryDigest: string; readonly references: Readonly<Record<string, string>> }
  readonly levels: { readonly groundMm: number; readonly firstMm: number; readonly groundCeilingMm: number; readonly upperCeilingMm: number; readonly storageDeckMm: number | null }
  readonly shell: { readonly sizeMm: number; readonly envelopeMm: number; readonly courtXYWHMm: Rect; readonly entranceVoidXYWHMm: Rect }
  readonly stair: { readonly id: string; readonly originXYMm: XY; readonly flightWidthMm: number; readonly wellGapMm: number; readonly landingDepthMm: number; readonly goingMm: number; readonly risers: number }
  readonly aperture: { readonly id: string; readonly rectanglesXYWHMm: readonly Rect[] }
  readonly walls: readonly { readonly id: string; readonly level: 'GROUND' | 'FIRST'; readonly a: XY; readonly b: XY; readonly thicknessMm: number }[]
  readonly openings: readonly { readonly id: string; readonly level: 'GROUND' | 'FIRST'; readonly hostId: string; readonly centreMm: number; readonly widthMm: number; readonly kind: 'door' | 'window'; readonly swing: 'left' | 'right'; readonly hinge: 'low' | 'high'; readonly leaves: 1 | 2 }[]
  readonly obstructions: readonly { readonly id: string; readonly xywhMm: Rect; readonly bottomMm: number; readonly topMm: number; readonly role: 'structure' | 'service' | 'guard' }[]
  readonly serviceReservations: readonly { readonly id:string; readonly level:'GROUND'|'FIRST'|'BOTH'; readonly xywhMm:Rect; readonly vertical:'unknown' }[]
  readonly servicePanels: readonly { readonly id:string; readonly level:'GROUND'|'FIRST'; readonly anchorXYMm:XY; readonly widthMm:number; readonly projectionDepth:'unknown'; readonly vertical:'unknown' }[]
  readonly occupation: StairOccupationInput
  readonly loftOption: null | { readonly stair: StairRouteGeometry['stair']; readonly aperture: StairRouteGeometry['aperture']; readonly eavesRiseMm: number; readonly routeBodyWidthMm: number; readonly upperArrivalDepthMm: number; readonly routePointsXYMm: readonly XY[] }
  readonly roof: RingRoofSource
  readonly screen: { readonly walkingHeightMm: number; readonly carryingHeightMm: number; readonly loftWidthMm: number; readonly loftHeightMm: number }
  readonly unresolved: readonly string[]
}
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
const positive = (n: unknown): n is number => finite(n) && n > 0
const rect = (v: unknown): v is Rect => Array.isArray(v) && v.length === 4 && v.every(finite) && v[2] > 0 && v[3] > 0
const xy = (v: unknown): v is XY => Array.isArray(v) && v.length === 2 && v.every(finite)
const required = (v: unknown, keys: readonly string[]) => object(v) && keys.every(k => Object.hasOwn(v, k))
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
export function admitStairRouteCase(input: unknown): StairRouteGeometry {
  if (!object(input) || input.schema !== 'current-stair-route-case/1' || input.units !== 'mm' || input.datum !== 'shell-south-west/source-ground-floor') throw new TypeError('Expected explicit versioned mm stair-route geometry')
  const v = input as unknown as StairRouteGeometry
  if (!v.id || !v.source || !['nominal', 'occupied'].includes(v.source.basis) || !v.source.id || !/^[0-9a-f]{64}$/.test(v.source.geometryDigest)
      || !object(v.source.references) || !Object.keys(v.source.references).length || Object.values(v.source.references).some(b => !/^[0-9a-f]{40}$/.test(b))) throw new TypeError('Stair route requires authenticated source references and explicit basis')
  if (!required(v.levels, ['groundMm','firstMm','groundCeilingMm','upperCeilingMm','storageDeckMm']) || !Object.entries(v.levels).every(([key, value]) =>
      finite(value) || (key === 'storageDeckMm' && value === null && v.loftOption === null)) || v.levels.firstMm <= v.levels.groundMm || v.levels.groundCeilingMm >= v.levels.firstMm || v.levels.upperCeilingMm <= v.levels.firstMm) throw new TypeError('Unsupported stair-route level datums')
  if (!v.shell || !positive(v.shell.sizeMm) || !positive(v.shell.envelopeMm) || !rect(v.shell.courtXYWHMm) || !rect(v.shell.entranceVoidXYWHMm)) throw new TypeError('Stair route requires finite shell, court and entrance-void geometry')
  const s = v.stair
  if (!s?.id || !xy(s.originXYMm) || ![s.flightWidthMm, s.wellGapMm, s.landingDepthMm, s.goingMm].every(positive) || !Number.isInteger(s.risers) || s.risers < 4 || s.risers % 2 || s.landingDepthMm < s.flightWidthMm) throw new TypeError('Supported stair route is an equal parallel two-flight return with a full-width landing')
  if (!v.aperture?.id || !Array.isArray(v.aperture.rectanglesXYWHMm) || !v.aperture.rectanglesXYWHMm.every(rect)) throw new TypeError('Missing explicit stair aperture rectangles (empty array deliberately represents no opening)')
  if (!Array.isArray(v.walls) || !Array.isArray(v.openings) || !Array.isArray(v.obstructions) || !Array.isArray(v.unresolved)) throw new TypeError('Missing stair-route contextual geometry')
  const ids = new Set<string>([s.id, v.aperture.id])
  for (const w of v.walls) {
    if (!w.id || ids.has(w.id) || !['GROUND', 'FIRST'].includes(w.level) || !xy(w.a) || !xy(w.b) || !positive(w.thicknessMm) || !((w.a[0] === w.b[0]) !== (w.a[1] === w.b[1]))) throw new TypeError('Stair-route walls require unique IDs and axial finite geometry')
    ids.add(w.id)
  }
  for (const o of v.openings) {
    if (!o.id || ids.has(o.id) || !v.walls.some(w => w.id === o.hostId && w.level === o.level) || !finite(o.centreMm) || !positive(o.widthMm) || !['door', 'window'].includes(o.kind) || !['left', 'right'].includes(o.swing) || !['low', 'high'].includes(o.hinge) || ![1, 2].includes(o.leaves)) throw new TypeError('Missing stair-route opening host or unsupported opening geometry')
    const host=v.walls.find(w=>w.id===o.hostId)!,h=host.a[1]===host.b[1],lo=Math.min(host.a[h?0:1],host.b[h?0:1]),hi=Math.max(host.a[h?0:1],host.b[h?0:1])
    if(o.centreMm-o.widthMm/2<lo||o.centreMm+o.widthMm/2>hi)throw new TypeError('Stair-route opening extends beyond its host')
    ids.add(o.id)
  }
  for (const b of v.obstructions) {
    if (!b.id || ids.has(b.id) || !rect(b.xywhMm) || !finite(b.bottomMm) || !finite(b.topMm) || b.topMm <= b.bottomMm || !['structure', 'service', 'guard'].includes(b.role)) throw new TypeError('Unsupported or duplicate stair-route obstruction')
    ids.add(b.id)
  }
  if(!Array.isArray(v.serviceReservations)||!Array.isArray(v.servicePanels)||v.serviceReservations.some(r=>!r.id||!['GROUND','FIRST','BOTH'].includes(r.level)||!rect(r.xywhMm)||r.vertical!=='unknown')||v.servicePanels.some(p=>!p.id||!['GROUND','FIRST'].includes(p.level)||!xy(p.anchorXYMm)||!positive(p.widthMm)||p.projectionDepth!=='unknown'||p.vertical!=='unknown'))throw new TypeError('Missing or unsupported native service reservations/panels')
  if (!required(v.screen, ['walkingHeightMm','carryingHeightMm','loftWidthMm','loftHeightMm']) || !Object.values(v.screen).every(positive)) throw new TypeError('Stair-route screens require finite positive declared envelopes')
  if (!required(v.roof, ['shell','courtInset','ridgeInset','overhang','eaves','pitchDeg','buildDepth']) || v.roof.shell !== v.shell.sizeMm || v.roof.courtInset !== v.shell.courtXYWHMm[0] || v.roof.ridgeInset !== v.roof.courtInset / 2 || v.shell.courtXYWHMm[0] !== v.shell.courtXYWHMm[1] || v.shell.courtXYWHMm[2] !== v.shell.courtXYWHMm[3] || v.shell.sizeMm - 2 * v.roof.courtInset !== v.shell.courtXYWHMm[2]) throw new TypeError('Stair-route roof and shell/court geometry must correspond')
  if (!Object.hasOwn(v, 'loftOption') || v.loftOption !== null && (!required(v.loftOption, ['stair','aperture','eavesRiseMm','routeBodyWidthMm','upperArrivalDepthMm','routePointsXYMm']) || !finite(v.loftOption.eavesRiseMm) || !positive(v.loftOption.routeBodyWidthMm) || !positive(v.loftOption.upperArrivalDepthMm) || !Array.isArray(v.loftOption.routePointsXYMm) || v.loftOption.routePointsXYMm.length < 2 || !v.loftOption.routePointsXYMm.every(xy))) throw new TypeError('Unsupported explicit loft option')
  if (!v.occupation) throw new TypeError('Missing explicit stair occupation envelopes and routes')
  admitStairOccupation(v)
  ringRoofHeightAtDistance(v.roof, v.roof.ridgeInset)
  return structuredClone(v)
}
const cuts = (a: number, b: number, values: readonly number[]) => [...new Set([a, ...values.filter(v => v > a && v < b), b])].sort((x, y) => x - y)
const inside = (r: Rect, x: number, y: number) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]
const rectangleCoverage = (r: Rect, openings: readonly Rect[]) => {
  const xs = cuts(r[0], r[0] + r[2], openings.flatMap(o => [o[0], o[0] + o[2]])), ys = cuts(r[1], r[1] + r[3], openings.flatMap(o => [o[1], o[1] + o[3]]))
  return xs.slice(1).every((x, i) => ys.slice(1).every((y, j) => openings.some(o => inside(o, (xs[i] + x) / 2, (ys[j] + y) / 2))))
}

/** Existing ring law is affine between these branch lines; inspect every clipped branch vertex. */
export function roofMinusWalkingMinimum(r: Rect, roof: RingRoofSource, walkingZ: (x: number, y: number) => number) {
  const [x,y,w,h]=r,n=roof.shell,k=roof.courtInset/2
  const lines: readonly (readonly [number,number,number])[]=[[1,0,-x],[1,0,-x-w],[0,1,-y],[0,1,-y-h],[1,-1,0],[1,1,-n],[1,0,-n/2],[0,1,-n/2],[1,0,-k],[1,0,-n+k],[0,1,-k],[0,1,-n+k]]
  const points: {xyMm:XY;clearanceMm:number}[]=[]
  for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
    const[a,b,c]=lines[i],[aa,bb,cc]=lines[j],det=a*bb-aa*b;if(Math.abs(det)<1e-9)continue
    const xx=(b*cc-bb*c)/det,yy=(c*aa-cc*a)/det
    if(xx<x-1e-8||xx>x+w+1e-8||yy<y-1e-8||yy>y+h+1e-8)continue
    points.push({xyMm:[xx,yy],clearanceMm:ringRoofHeight(roof,xx,yy)-roof.buildDepth-walkingZ(xx,yy)})
  }
  return points.sort((a,b)=>a.clearanceMm-b.clearanceMm)[0]
}

// A numeric deck is an explicit comparison input. Null is the retained lower stair.
function compareLoftEnvelope(v: StairRouteGeometry, deckMm: number) {
  const roofWeatherMaximum = ringRoofHeightAtDistance(v.roof, v.roof.ridgeInset)
  const roofUnder = roofWeatherMaximum - v.roof.buildDepth, available = roofUnder - deckMm
  const weatherAvailable = roofWeatherMaximum - deckMm
  // A necessary global bound: relocation cannot exceed the roof's ridge height.
  // Even an adequate bound establishes neither a finite route nor its assembly.
  const roofDeckBound = {
    state: weatherAvailable < v.screen.loftHeightMm ? 'impossible-even-without-roof-depth' as const
      : available < v.screen.loftHeightMm ? 'impossible-with-declared-depth' as const : 'not-excluded' as const,
    requiredMm: v.screen.loftHeightMm, maximumWeatherHeadroomMm: weatherAvailable,
    maximumRepresentedHeadroomMm: available,
    weatherDeficitMm: Math.max(0, v.screen.loftHeightMm - weatherAvailable),
    representedDeficitMm: Math.max(0, v.screen.loftHeightMm - available),
    witness: { xyMm: [v.roof.ridgeInset, v.shell.sizeMm / 2] as XY,
      weatherZMm: roofWeatherMaximum, representedUndersideZMm: roofUnder, deckZMm: deckMm },
    source: { id: v.source.id, fields: ['roof', 'levels.storageDeckMm', 'screen.loftHeightMm'], references: v.source.references },
    routeEstablished: false as const,
    scope: 'Global necessary roof/deck bound. Declared buildDepth is a vertical reserve, not a selected finished assembly; no opening, bearing or route acceptance follows.',
  }
  const stripDistance = v.roof.ridgeInset - v.screen.loftWidthMm / 2, stripHeadroom = ringRoofHeightAtDistance(v.roof, stripDistance) - v.roof.buildDepth - deckMm
  return { roofDeckBound, maximumHeadroomMm: available, declaredRidgeStripHeadroomMm: stripHeadroom, minimumEavesRiseForPointMm: Math.max(0, v.screen.loftHeightMm - available), minimumEavesRiseForDeclaredStripMm: Math.max(0, v.screen.loftHeightMm - stripHeadroom), minimumPitchForDeclaredStripDeg: stripDistance > 0 ? Math.atan2(deckMm + v.screen.loftHeightMm + v.roof.buildDepth - v.roof.eaves, stripDistance) * 180 / Math.PI : null, fullRoute: 'unsupported-no-authored-loft-stair' as const, scope: 'Necessary retained-deck/roof bounds only, not a designed stair or a global minimum redesign.' }
}

/** Exact affine pitch extrema over rectangular source apertures; finite flight width is included. */
export function compileStairRoute(input: unknown) {
  const v = admitStairRouteCase(input), s = v.stair, half = s.risers / 2, rise = (v.levels.firstMm - v.levels.groundMm) / s.risers
  const run = (half - 1) * s.goingMm, width = 2 * s.flightWidthMm + s.wellGapMm, length = run + s.landingDepthMm
  const [x, y] = s.originXYMm, upperX = x + s.flightWidthMm + s.wellGapMm, open = v.aperture.rectanglesXYWHMm
  const pitchZ = (flight: number, yy: number) => v.levels.groundMm + (flight === 0 ? 1 + (yy - y) / s.goingMm : half + 1 + (y + run - yy) / s.goingMm) * rise
  const cells: { flight: number; xywhMm: Rect; open: boolean; minimumHeadroomMm: number; maximumWalkingZMm: number; controllingObjectId: string }[] = []
  for (const [flight, xx] of [[0, x], [1, upperX]] as const) {
    const xs = cuts(xx, xx + s.flightWidthMm, open.flatMap(r => [r[0], r[0] + r[2]])), ys = cuts(y, y + run, open.flatMap(r => [r[1], r[1] + r[3]]))
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
      const a = xs[i - 1], b = xs[i], c = ys[j - 1], d = ys[j], inAperture = open.some(r => inside(r, (a + b) / 2, (c + d) / 2))
      const z = Math.max(pitchZ(flight, c), pitchZ(flight, d)), underside = inAperture ? v.levels.upperCeilingMm : v.levels.groundCeilingMm
      cells.push({ flight, xywhMm: [a, c, b - a, d - c], open: inAperture, maximumWalkingZMm: z, minimumHeadroomMm: underside - z, controllingObjectId: inAperture ? 'upper-ceiling' : 'first-floor-package' })
    }
  }
  const landingRect: Rect = [x, y + run, width, s.landingDepthMm], landingOpen = rectangleCoverage(landingRect, open)
  const landingHeadroom = (landingOpen ? v.levels.upperCeilingMm : v.levels.groundCeilingMm) - (v.levels.groundMm + half * rise)
  const approachDepth = v.occupation.personDiameterMm / 2
  const lowerFirstPose: Rect = [x, y - approachDepth, s.flightWidthMm, approachDepth * 2]
  const lowerFirstOpen = rectangleCoverage(lowerFirstPose, open)
  const lowerFirstHeadroom = (lowerFirstOpen ? v.levels.upperCeilingMm : v.levels.groundCeilingMm) - v.levels.groundMm - rise
  const topArrival: Rect = [upperX, y - s.flightWidthMm, s.flightWidthMm, s.flightWidthMm]
  const flatDomains = [{ id: 'midlanding', xywhMm: landingRect, zMm: v.levels.groundMm + half * rise }, { id: 'bottom-first-nose-body', xywhMm: lowerFirstPose, zMm: v.levels.groundMm + rise }, { id: 'top-arrival', xywhMm: topArrival, zMm: v.levels.firstMm }]
  const minimum = Math.min(...cells.map(c => c.minimumHeadroomMm), landingHeadroom, lowerFirstHeadroom)
  const noses = Array.from({ length: s.risers }, (_, i) => {
    const flight = i < half ? 0 : 1, n = flight ? i - half : i, yy = flight ? y + run - n * s.goingMm : y + n * s.goingMm, xx = (flight ? upperX : x) + s.flightWidthMm / 2
    const z = v.levels.groundMm + (i + 1) * rise, inAperture = open.some(r => inside(r, xx, yy)), underside = inAperture || z >= v.levels.firstMm ? v.levels.upperCeilingMm : v.levels.groundCeilingMm
    return { riser: i + 1, xyzMm: [xx, yy, z] as const, open: inAperture, headroomMm: underside - z }
  })
  const minCell = [...cells].sort((a, b) => a.minimumHeadroomMm - b.minimumHeadroomMm)[0]
  // Preserve the flight-only controllingCell. The scalar screen can instead be
  // governed by either conservative flat domain. Report every exact tie.
  const governingZones = [
    ...cells.map(c => ({ ...c, zone: 'flight-cell' as const })),
    { zone: 'midlanding' as const, xywhMm: landingRect, minimumHeadroomMm: landingHeadroom,
      controllingObjectId: landingOpen ? 'upper-ceiling' : 'first-floor-package' },
    { zone: 'bottom-first-nose-body' as const, xywhMm: lowerFirstPose, minimumHeadroomMm: lowerFirstHeadroom,
      controllingObjectId: lowerFirstOpen ? 'upper-ceiling' : 'first-floor-package' },
  ].filter(zone => zone.minimumHeadroomMm === minimum)
  const obstructions = v.obstructions.flatMap(body => {
    const overlaps = cells.filter(c => {
      const r = c.xywhMm, b = body.xywhMm, xa = Math.max(r[0], b[0]), xb = Math.min(r[0] + r[2], b[0] + b[2]), ya = Math.max(r[1], b[1]), yb = Math.min(r[1] + r[3], b[1] + b[3])
      if (xb <= xa || yb <= ya) return false
      const zlo = Math.min(pitchZ(c.flight, ya), pitchZ(c.flight, yb)), zhi = Math.max(pitchZ(c.flight, ya), pitchZ(c.flight, yb))
      return body.topMm > zlo && body.bottomMm < zhi + v.screen.walkingHeightMm
    })
    const flatOverlaps = flatDomains.filter(f => { const a=f.xywhMm,b=body.xywhMm; return a[0]<b[0]+b[2] && a[0]+a[2]>b[0] && a[1]<b[1]+b[3] && a[1]+a[3]>b[1] && body.topMm>f.zMm && body.bottomMm<f.zMm+v.screen.walkingHeightMm })
    return overlaps.length || flatOverlaps.length ? [{ objectId: body.id, role: body.role, flights: [...new Set(overlaps.map(c => c.flight))], flatDomains: flatOverlaps.map(f=>f.id), status: 'represented-body-overlap' as const }] : []
  })
  const deckMm = v.levels.storageDeckMm
  const loft = deckMm === null ? null : compareLoftEnvelope(v, deckMm)
  const footprint: Rect = [x,y,width,length], e=v.shell.envelopeMm,n=v.shell.sizeMm
  const overlapsRect=(a:Rect,b:Rect)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
  const spatialConflicts=[...(x<e||y<e||x+width>n-e||y+length>n-e?['outside-shell-clear-domain']:[]),...(overlapsRect(footprint,v.shell.courtXYWHMm)?['open-court']:[]),...(overlapsRect(footprint,v.shell.entranceVoidXYWHMm)?['entrance-floor-void']:[])]
  const servicePlanIntersections=v.serviceReservations.flatMap(r=>[...flatDomains,{id:'stair-footprint',xywhMm:footprint,zMm:v.levels.groundMm}].filter(f=>overlapsRect(r.xywhMm,f.xywhMm)).map(f=>({objectId:r.id,domain:f.id,state:'plan-intersection-height-unknown' as const})))
  const occupation = compileStairOccupation(v)
  const arrivalSolids=occupation.floorSolidsXYWHMm.FIRST.filter(o=>o.rect[0]<upperX+s.flightWidthMm&&o.rect[0]+o.rect[2]>upperX&&o.rect[1]<y)
  const arrivalStop=arrivalSolids.map(o=>({objectId:o.id,northFaceMm:Math.min(y,o.rect[1]+o.rect[3])})).sort((a,b)=>b.northFaceMm-a.northFaceMm)[0]
  const arrivalDepth=arrivalStop?y-arrivalStop.northFaceMm:null
  const arrivalReview={status:arrivalDepth===null?'unsupported-no-bounded-south-face' as const:'derived-from-source-solids' as const,availableDepthMm:arrivalDepth,requiredDepthMm:s.flightWidthMm,reserveMm:arrivalDepth===null?null:arrivalDepth-s.flightWidthMm,controllingObjectId:arrivalStop?.objectId??null,pass:arrivalDepth!==null&&arrivalDepth>=s.flightWidthMm,scope:'Nominal clear rectangle across the full upper flight width to its nearest represented southern obstruction. Additional finished guards, fixings and positioning losses remain unqualified; this is a declared project landing-depth screen, not regulatory acceptance.'}
  const rail=v.occupation.stairRailProjectionMm,lowerRouteX=x+rail+(s.flightWidthMm-rail)/2,upperRouteX=upperX+(s.flightWidthMm-rail)/2
  const anchorConflicts=v.occupation.routes.filter(r=>{if(r.stairConnection==='none')return false;const expected:XY=r.stairConnection==='bottom-end'?[lowerRouteX,y]:[upperRouteX,y],actual=r.stairConnection==='bottom-end'?r.pointsXYMm.at(-1)!:r.pointsXYMm[0];return actual[0]!==expected[0]||actual[1]!==expected[1]}).map(r=>r.id)
  let loftOptionResult: null | {minimumStairHeadroomMm:number;minimumArrivalHeadroomMm:number;minimumGalleryHeadroomMm:number;minimumWholeRouteHeadroomMm:number;controllingRoofWitness:{zone:string;xyMm:XY;clearanceMm:number};minimumEavesRiseForDeclaredRouteMm:number;roofEnvelope:{eavesBeforeMm:number;eavesAfterMm:number;ridgeBeforeMm:number;ridgeAfterMm:number;addedGrossElevationAreaMm2:number};screen:boolean;stairSection:unknown;gallerySegments:unknown[];scope:string} = null
  if(v.loftOption && deckMm !== null){
    const q=v.loftOption,roof={...v.roof,eaves:v.roof.eaves+q.eavesRiseMm}
    const upper: {section:{cells:typeof cells;noses:typeof noses;landing:{xywhMm:Rect;zMm:number;open:boolean;headroomMm:number};approaches:{lowerFirstPose:Rect;lowerFirstHeadroomMm:number;topArrival:Rect;upperArrivalHeadroomMm:number};[key:string]:unknown};headroom:{minimumMm:number;walkingScreen:boolean}}=compileStairRoute({...v,loftOption:null,stair:q.stair,aperture:q.aperture,levels:{...v.levels,groundMm:v.levels.firstMm,firstMm:deckMm,groundCeilingMm:v.levels.upperCeilingMm,upperCeilingMm:ringRoofHeightAtDistance(roof,roof.courtInset/2)+v.screen.walkingHeightMm}})
    const st=q.stair,[sx,sy]=st.originXYMm,urise=(deckMm-v.levels.firstMm)/st.risers,uhalf=st.risers/2,urun=(uhalf-1)*st.goingMm
    const z=(f:number,yy:number)=>v.levels.firstMm+(f===0?1+(yy-sy)/st.goingMm:uhalf+1+(sy+urun-yy)/st.goingMm)*urise
    const flightRoof=upper.section.cells.map(c=>roofMinusWalkingMinimum(c.xywhMm,roof,(_,yy)=>z(c.flight,yy)))
    const landingRoof=roofMinusWalkingMinimum(upper.section.landing.xywhMm,roof,()=>v.levels.firstMm+uhalf*urise)
    const upperX=sx+st.flightWidthMm+st.wellGapMm
    const arrival:Rect=[upperX,sy-q.upperArrivalDepthMm,st.flightWidthMm,q.upperArrivalDepthMm]
    const arrivalRoof=roofMinusWalkingMinimum(arrival,roof,()=>deckMm)
    if(!inside(arrival,q.routePointsXYMm[0][0],q.routePointsXYMm[0][1]))throw new TypeError('Loft gallery route must begin on its declared upper arrival')
    const gallerySegments=q.routePointsXYMm.slice(1).map((b,i)=>{const a=q.routePointsXYMm[i];if(a[0]!==b[0]&&a[1]!==b[1])throw new TypeError('Loft gallery route supports explicit axial segments only');const half=q.routeBodyWidthMm/2,r:Rect=[Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,Math.abs(b[0]-a[0])+2*half,Math.abs(b[1]-a[1])+2*half];return {segment:i,sweptXYWHMm:r,controlling:roofMinusWalkingMinimum(r,roof,()=>deckMm)}})
    const controllingRoofWitness=[...flightRoof.map((p,i)=>({zone:`flight-cell-${i}`,...p})),{zone:'midlanding',...landingRoof},{zone:'upper-arrival',...arrivalRoof},...gallerySegments.map(p=>({zone:`gallery-${p.segment}`,...p.controlling}))].sort((a,b)=>a.clearanceMm-b.clearanceMm)[0]
    const stairMin=Math.min(upper.headroom.minimumMm,...flightRoof.map(p=>p.clearanceMm),landingRoof.clearanceMm),galleryMin=Math.min(...gallerySegments.map(p=>p.controlling.clearanceMm)),whole=Math.min(stairMin,arrivalRoof.clearanceMm,galleryMin)
    loftOptionResult={minimumStairHeadroomMm:stairMin,minimumArrivalHeadroomMm:arrivalRoof.clearanceMm,minimumGalleryHeadroomMm:galleryMin,minimumWholeRouteHeadroomMm:whole,controllingRoofWitness,minimumEavesRiseForDeclaredRouteMm:Math.max(0,q.eavesRiseMm+v.screen.loftHeightMm-Math.min(...flightRoof.map(p=>p.clearanceMm),landingRoof.clearanceMm,arrivalRoof.clearanceMm,galleryMin)),roofEnvelope:{eavesBeforeMm:v.roof.eaves,eavesAfterMm:roof.eaves,ridgeBeforeMm:ringRoofHeightAtDistance(v.roof,v.roof.courtInset/2),ridgeAfterMm:ringRoofHeightAtDistance(roof,roof.courtInset/2),addedGrossElevationAreaMm2:(4*v.shell.sizeMm+2*(v.shell.courtXYWHMm[2]+v.shell.courtXYWHMm[3]))*q.eavesRiseMm},screen:whole>=v.screen.loftHeightMm&&upper.headroom.walkingScreen,stairSection:{...upper.section,roof,ceilingDatumsMm:[v.levels.upperCeilingMm],roofInsteadOfFlatUpperCeiling:true,noses:upper.section.noses.map(p=>({...p,headroomMm:ringRoofHeight(roof,p.xyzMm[0],p.xyzMm[1])-roof.buildDepth-p.xyzMm[2]})),cells:upper.section.cells.map((c,i)=>({...c,minimumHeadroomMm:flightRoof[i].clearanceMm,controllingObjectId:'ring-roof-underside'})),approaches:{...upper.section.approaches,upperArrivalHeadroomMm:arrivalRoof.clearanceMm},landing:{...upper.section.landing,headroomMm:landingRoof.clearanceMm}},gallerySegments,scope:'Same existing return-stair kernel, existing ring-roof law and all branch vertices across finite flight widths, full landing, arrival and declared square body swept gallery. Geometry only; new deck/opening/support, rooms, services, guarding, assembly and adoption remain held.'}
  }
  const diagnostics = [
    ...(loftOptionResult&&!loftOptionResult.screen?[{code:'STAIR_ROUTE_LOFT_OPTION_HEADROOM_CONFLICT',objectId:'loft-route',message:`Declared complete loft route minimum ${loftOptionResult.minimumWholeRouteHeadroomMm} mm is below ${v.screen.loftHeightMm} mm.`}]:[]),
    ...(!arrivalReview.pass?[{code:'STAIR_ROUTE_UPPER_ARRIVAL_DEPTH_CONFLICT',objectId:arrivalStop?.objectId??s.id,message:`Upper arrival depth ${arrivalDepth??'unknown'} mm does not establish the declared ${s.flightWidthMm} mm landing depth.`}]:[]),
    ...servicePlanIntersections.map(c=>({code:'STAIR_ROUTE_SERVICE_RESERVATION_INTERFERENCE',objectId:c.objectId,message:`Native service plan reservation enters ${c.domain}; its vertical extent is unknown, so dependent clearance is withheld.`})),
    ...anchorConflicts.map(objectId=>({code:'STAIR_ROUTE_ROUTE_ANCHOR_STALE',objectId,message:'The saved room approach no longer meets the actual rail-clear stair end. Update its authored route or reject this change.'})),
    ...spatialConflicts.map(objectId=>({code:'STAIR_ROUTE_SPATIAL_CONFLICT',objectId,message:'The finite stair/landing footprint leaves the declared interior domain or enters an open void.'})),
    ...(minimum < v.screen.walkingHeightMm ? [{ code: 'STAIR_ROUTE_HEADROOM_CONFLICT', objectId: s.id, message: `Represented finite-width minimum ${minimum} mm is below the declared ${v.screen.walkingHeightMm} mm walking envelope; first-floor aperture or ceiling is controlling.` }] : []),
    ...obstructions.map(b => ({ code: 'STAIR_ROUTE_BODY_CONFLICT', objectId: b.objectId, message: `Declared ${b.role} body intersects the finite flight walking envelope.` })),
    ...(loft ? [{ code: 'STAIR_ROUTE_FULL_LOFT_UNAUTHORED', objectId: s.id, message: 'This source has no authored first-to-loft stair, opening or arrival; ground-first geometry cannot prove the full route.' }] : []),
    ...(loft && loft.maximumHeadroomMm < v.screen.loftHeightMm ? [{ code: 'STAIR_ROUTE_LOFT_ENVELOPE_CONFLICT', objectId: 'roof', message: `Maximum represented roof/deck headroom ${loft.maximumHeadroomMm} mm is below ${v.screen.loftHeightMm} mm.` }] : []),
    ...v.unresolved.map(message => ({ code: 'STAIR_ROUTE_UNRESOLVED_ASSEMBLY', objectId: s.id, message })),
  ]
  const provenance = { sourceIds: [v.source.id, s.id, v.aperture.id], authority: 'provisional' as const, precision: 'approximate' as const }
  const plan = returnStairToDrawingPrimitives({ kind: 'return-stair', id: s.id, origin: { x: mm(0), y: mm(0) }, riserCount: s.risers, floorToFloor: mm(v.levels.firstMm - v.levels.groundMm), going: mm(s.goingMm), clearWidth: mm(s.flightWidthMm), landingDepth: mm(s.landingDepthMm), wellGap: mm(s.wellGapMm), cutHeight: mm((v.levels.firstMm - v.levels.groundMm) / 3), level: 'FIRST', provenance }, { scaleDenominator: 1, point: (a: number, b: number) => ({ x: x + b, y: y + length - a }), length: (a: number) => a, rect: (b) => ({ x:x+b.y,y:y+length-b.x-b.width,width:b.height,height:b.width }) })
  const section = { noses, cells, approaches: { lowerFirstPose, lowerFirstHeadroomMm: lowerFirstHeadroom, topArrival, upperArrivalHeadroomMm: v.levels.upperCeilingMm-v.levels.firstMm }, flatDomains, landing: { xywhMm: landingRect, zMm: v.levels.groundMm + half * rise, open: landingOpen, headroomMm: landingHeadroom }, ceilingDatumsMm: [v.levels.groundCeilingMm, v.levels.upperCeilingMm], floorDatumsMm: [v.levels.groundMm, v.levels.firstMm], roof: v.roof, ...(deckMm === null ? {} : { storageDeckMm: deckMm }) }
  return { schema: 'current-stair-route-result/1' as const, id: v.id, source: v.source, geometryRole: 'explicit-candidate-from-authenticated-native-origin' as const, revisionDigest: sha256SemanticFingerprint(v),
    method: 'finite-width-affine-pitch-over-rectangular-apertures/1', stair: { ...s, riseMm: rise, runMm: run, widthMm: width, lengthMm: length }, plan: { shell: v.shell, routes: v.occupation.routes, stairPrimitives: plan as DrawingPrimitiveV2[], aperture: v.aperture, walls: v.walls, openings: v.openings, obstructions: v.obstructions }, section,
    arrivalReview, serviceReview:{reservations:v.serviceReservations,panels:v.servicePanels,planIntersections:servicePlanIntersections,verticalClearanceEstablished:false,scope:'Source-owned XY reservations and panel anchors only. Unknown heights/projections never become invented 3D obstructions or a services-clear pass.'}, loftOption: loftOptionResult, occupation, headroom: { minimumMm: minimum, walkingScreen: minimum >= v.screen.walkingHeightMm && !obstructions.length && !spatialConflicts.length && !anchorConflicts.length && !servicePlanIntersections.length && arrivalReview.pass, carryingHeightOnlyScreen: minimum >= Math.max(v.screen.carryingHeightMm,v.occupation.payloadXYZMm[2]+v.occupation.payloadLiftMm), requiredCarryHeightMm: Math.max(v.screen.carryingHeightMm,v.occupation.payloadXYZMm[2]+v.occupation.payloadLiftMm), controllingCell: minCell, governingZones, finiteFlightWidthIncluded: true, wholeBodyCarrySweepProven: false },
    loft,
    diagnostics, evidence: { architecturalAdoption: false, structuralAcceptance: false, ownerAcceptance: false, carryingAcceptance: false } }
}

/** Native sources are sampled once while authoring a document; pure replay uses only its saved geometry. */
export async function readStairRouteCase(resolved: CurrentDesignResolution, scope: 'lower-only' | 'historical-deck' = 'lower-only') {
  if (scope !== 'lower-only' && scope !== 'historical-deck') throw new TypeError('Unsupported stair-route scope')
  const { layoutRevision: d, revisionOpenings, entryVoid } = await import('../georgian/layout-revision.js')
  const { sectionAssemblyChoices: a } = await import('../georgian/section-source.js')
  if (resolved.design.source.kind !== 'georgian-layout-revision') throw new TypeError('Stair source adapter requires the accepted current nominal basis')
  const nominal = resolved.disciplineBindings.find(b => b.id === 'had-selected-water')
  const references = Object.fromEntries(Object.entries(nominal?.identities ?? {}).filter(([p]) => p.startsWith('compiler/reference-house/georgian/')))
  if (!Object.keys(references).length) throw new Error('Missing authenticated nominal stair source references')
  const walls = (['GROUND', 'FIRST'] as const).flatMap(level => {
    const e = d.envelope, n = d.shell, c = d.court
    const envelope = [
      { id: 'outer-south', a: [0, e / 2], b: [n, e / 2] }, { id: 'outer-north', a: [n, n - e / 2], b: [0, n - e / 2] },
      { id: 'outer-west', a: [e / 2, n], b: [e / 2, 0] }, { id: 'outer-east', a: [n - e / 2, 0], b: [n - e / 2, n] },
      { id: 'court-south', a: [c.x + c.width + e, c.y - e / 2], b: [c.x - e, c.y - e / 2] }, { id: 'court-north', a: [c.x - e, c.y + c.depth + e / 2], b: [c.x + c.width + e, c.y + c.depth + e / 2] },
      { id: 'court-west', a: [c.x - e / 2, c.y], b: [c.x - e / 2, c.y + c.depth] }, { id: 'court-east', a: [c.x + c.width + e / 2, c.y + c.depth], b: [c.x + c.width + e / 2, c.y] },
    ]
    return [...d.partitions[level].map(w => ({ ...w, id: `${level}/${w.id}`, level, thicknessMm: d.partition })), ...envelope.map(w => ({ ...w, id: `${level}/${w.id}`, level, thicknessMm: e }))]
  })
  const openings = (['GROUND', 'FIRST'] as const).flatMap(level => revisionOpenings(level).map(o => ({ id: `${level}/${o.id}`, level, hostId: `${level}/${o.wall}`, centreMm: o.centre, widthMm: o.width, kind: o.kind, swing: o.swing ?? 'left', hinge: o.hinge ?? 'low', leaves: o.leaves ?? 1 })))
  const serviceReservations=[['riser','BOTH',d.services.riser],['upper-lining','FIRST',d.services.upperLining],['plant-dry','GROUND',d.services.plantDry],['plant-working','GROUND',d.services.plantWorking]].map(([id,level,b])=>{const q=b as {x:number;y:number;width:number;depth?:number;height?:number};return{id:`services/${id}`,level,xywhMm:[q.x,q.y,q.width,q.depth??q.height],vertical:'unknown'}})
  const servicePanels=d.services.panels.map((p,i)=>({id:`services/panel-${i}`,level:p.level,anchorXYMm:[p.x,p.y],widthMm:p.width,projectionDepth:'unknown',vertical:'unknown'}))
  const geometry = { serviceReservations, servicePanels, levels: { groundMm: d.levels.ground, firstMm: d.levels.first, groundCeilingMm: d.levels.ceilingGround, upperCeilingMm: a.roofCeiling.top - a.roofCeiling.member - a.roofCeiling.lining, storageDeckMm: scope === 'historical-deck' ? a.roofCeiling.top + a.roofCeiling.deck : null },
    shell: { sizeMm: d.shell, envelopeMm: d.envelope, courtXYWHMm: [d.court.x, d.court.y, d.court.width, d.court.depth], entranceVoidXYWHMm: [entryVoid.x, entryVoid.y, entryVoid.width, entryVoid.depth] },
    stair: { id: `${d.id}/return-stair`, originXYMm: [d.stair.x, d.stair.y], flightWidthMm: d.stair.flight, wellGapMm: d.stair.well, landingDepthMm: d.stair.landing, goingMm: d.stair.going, risers: d.stair.risers },
    aperture: { id: `${d.id}/first-floor-stair-aperture`, rectanglesXYWHMm: [] }, walls, openings, obstructions: [],
    roof: { shell: d.shell, courtInset: d.court.x, ridgeInset: d.roof.ridgeInset, overhang: d.roof.overhang, eaves: d.roof.eaves, pitchDeg: d.roof.upperPitchDeg, buildDepth: 300 } }
  const furniture=Object.entries(d.furniture).filter(([key])=>['bed2','bed3','bed4','principal'].includes(key)).map(([key,b])=>({id:`FIRST/furniture/${key}`,level:'FIRST' as const,xywhMm:[b.x,b.y,b.width,b.depth] as Rect}))
  const occupation=createNominalStairOccupationDefaults(geometry as unknown as StairRouteGeometry, furniture)
  return admitStairRouteCase({ occupation, loftOption: null, schema: 'current-stair-route-case/1', id: 'HAD-STAIR-ROUTE-NOMINAL-COMPARISON', units: 'mm', datum: 'shell-south-west/source-ground-floor', source: { id: d.id, basis: 'nominal', references, geometryDigest: sha256SemanticFingerprint(geometry) }, ...geometry,
    screen: { walkingHeightMm: 2000, carryingHeightMm: 2300, loftWidthMm: 1100, loftHeightMm: 2000 }, unresolved: ['First-floor aperture edge members, connections, protection, guarding and finished stair build-up remain unselected.', 'No finite current nominal service bodies are source-owned over this stair; service reservations/panel anchors are explicit, but a vertical services-clear result is withheld.', ...(scope === 'historical-deck' ? ['No authored first-to-loft stair or landing exists in this source.'] : [])] })
}
