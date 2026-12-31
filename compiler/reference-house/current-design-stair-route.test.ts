import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { resolveCurrentDesign } from './current-design/resolve.js'
import { readGeorgianDesignSnapshot } from './current-design/georgian-source.js'
import { compileEngineeringDocument, readStairRouteDocument } from './current-design/engineering-document.js'
import { readStairRouteCase, admitStairRouteCase, compileStairRoute, type StairRouteGeometry } from './current-design/stair-route.js'
import { createNominalStairOccupationDefaults } from './current-design/assemblies/stair-route-occupation.js'
import { currentSynthesisFaces } from './georgian/sectional-synthesis.js'

async function fixture(scope: 'lower-only' | 'historical-deck' = 'lower-only') {
  const document = await readStairRouteDocument(readGeorgianDesignSnapshot())
  const original = scope === 'lower-only' ? document.stages.stairRoute.case
    : await readStairRouteCase(resolveCurrentDesign(document.design), scope)
  return { document, original }
}
function preferred(original: StairRouteGeometry): StairRouteGeometry {
  const v = structuredClone(original) as any
  v.id = 'HAD-STAIR-NOMINAL-NORTH-200-01'
  v.stair.originXYMm[1] += 200
  v.stair.landingDepthMm -= 200
  const s=v.stair,run=(s.risers/2-1)*s.goingMm
  v.aperture.rectanglesXYWHMm=[[...s.originXYMm,2*s.flightWidthMm+s.wellGapMm,run+s.landingDepthMm]]
  const door=v.openings.find((o:any)=>o.id==='GROUND/grand-court-entry-south')
  door.swing='right'
  v.occupation=createNominalStairOccupationDefaults(v,v.occupation.furniture)
  v.occupation.doorStates.find((o:any)=>o.openingId===door.id).state='open'
  return v
}
function loft(v:StairRouteGeometry,rise:number):StairRouteGeometry {
  const c=structuredClone(v) as any,s=c.stair,p=c.occupation.stairRailProjectionMm
  c.loftOption={stair:{...s,id:'LOFT/stacked-return-stair'},aperture:{...c.aperture,id:'LOFT/stair-aperture'},eavesRiseMm:rise,routeBodyWidthMm:600,upperArrivalDepthMm:1100,
    routePointsXYMm:[[s.originXYMm[0]+s.flightWidthMm+s.wellGapMm+(s.flightWidthMm-p)/2,s.originXYMm[1]-550],[3300,s.originXYMm[1]-550],[3300,9000]]}
  return c
}

test('native, preferred and reversed stair replay the entire finite-width aperture and arrival checks',async()=>{
  const {original}=await fixture(),a=compileStairRoute(original),v=preferred(original),b=compileStairRoute(v)
  assert.equal(a.headroom.walkingScreen,false)
  assert.equal(a.section.noses[6].headroomMm,1892.5)
  assert.equal(a.section.noses[17].xyzMm[2],3105)
  assert.equal(a.section.noses[18].xyzMm[2],3277.5)
  assert.equal(b.headroom.minimumMm,2927.5);assert.equal(b.headroom.walkingScreen,true)
  assert.equal(a.arrivalReview.availableDepthMm,1120);assert.equal(b.arrivalReview.availableDepthMm,1320);assert.equal(b.arrivalReview.reserveMm,220)
  const wall300=structuredClone(v) as any;const wall=wall300.walls.find((w:any)=>w.id==='FIRST/bed2-north');wall.a[1]+=300;wall.b[1]+=300;const tight=compileStairRoute(wall300);assert.equal(tight.arrivalReview.availableDepthMm,1020);assert.equal(tight.arrivalReview.pass,false)
  assert.equal(b.stair.lengthMm,4135);assert.equal(b.stair.landingDepthMm,1435)
  const back=structuredClone(v) as any;back.stair.originXYMm[1]-=200
  const c=compileStairRoute(back)
  assert.equal(c.headroom.walkingScreen,false)
  assert.deepEqual(c.plan.aperture,b.plan.aperture)
  assert.notDeepEqual(c.plan.stairPrimitives,b.plan.stairPrimitives)
  const sideways=structuredClone(v) as any;sideways.stair.originXYMm[0]+=400
  assert.equal(compileStairRoute(sideways).headroom.walkingScreen,false)
  assert.deepEqual(compileStairRoute(structuredClone(v)),b)
})

test('global headroom witness can be an approach, flight or midlanding, without replacing the flight-only cell',async()=>{
  const {original}=await fixture(), v=preferred(original), b=compileStairRoute(v)
  assert.equal(b.headroom.controllingCell.minimumHeadroomMm,3100)
  assert.deepEqual(b.headroom.governingZones,[{zone:'bottom-first-nose-body',xywhMm:[417.5,3732.5,1100,600],minimumHeadroomMm:2927.5,controllingObjectId:'first-floor-package'}])
  const back=structuredClone(v) as any;back.stair.originXYMm[1]-=200
  const c=compileStairRoute(back);assert.equal(c.headroom.minimumMm,-350);assert.equal(c.headroom.walkingScreen,false)
  assert.deepEqual(c.headroom.governingZones,[{...c.headroom.controllingCell,zone:'flight-cell'}])
  const clipped=structuredClone(v) as any;clipped.aperture.rectanglesXYWHMm[0][3]-=1
  const d=compileStairRoute(clipped);assert.equal(d.headroom.minimumMm,1375);assert.equal(d.headroom.walkingScreen,false)
  assert.deepEqual(d.headroom.controllingCell,b.headroom.controllingCell)
  assert.deepEqual(d.headroom.governingZones,[{zone:'midlanding',xywhMm:[417.5,6732.5,2400,1435],minimumHeadroomMm:1375,controllingObjectId:'first-floor-package'}])
  const tied=structuredClone(v) as any;tied.levels.upperCeilingMm=tied.levels.firstMm+b.headroom.minimumMm
  const e=compileStairRoute(tied);assert.equal(e.headroom.minimumMm,2927.5)
  assert.deepEqual(e.headroom.governingZones,[{...e.headroom.controllingCell,zone:'flight-cell'},...b.headroom.governingZones])
})

test('source door closed, outward-open preferred, original-open and moved doorway replay actual room approaches',async()=>{
  const {original}=await fixture(),a=compileStairRoute(original),v=preferred(original),b=compileStairRoute(v)
  assert.ok(a.occupation.routes.every(r=>r.body.pass&&r.payloadPlan.pass))
  assert.ok(b.occupation.routes.every(r=>r.body.pass&&r.payloadPlan.pass))
  const adverse=structuredClone(v) as any;adverse.openings.find((o:any)=>o.id==='GROUND/grand-court-entry-south').swing='left'
  const c=compileStairRoute(adverse),first=c.occupation.routes[0].body.firstObstruction
  assert.equal(c.occupation.routes[0].body.pass,false)
  assert.match(first!.objectId,/grand-court-entry-south\/open\/leaf-1/)
  const moved=structuredClone(v) as any;moved.openings.find((o:any)=>o.id==='FIRST/bed4-door').centreMm+=400
  const d=compileStairRoute(moved)
  assert.equal(d.occupation.routes.find(r=>r.id==='top-to-bed4-door')!.body.pass,false)
  assert.deepEqual(d.occupation.routes.filter(r=>r.id!=='top-to-bed4-door'),b.occupation.routes.filter(r=>r.id!=='top-to-bed4-door'))
})

test('payload and body envelopes recompute the U-turn and height rather than returning stale plan evidence',async()=>{
  const {original}=await fixture(),v=preferred(original),a=compileStairRoute(v)
  assert.equal(a.occupation.payloadTurn.pass,true);assert.equal(a.occupation.bodyTurn.pass,true)
  const larger=structuredClone(v) as any;larger.occupation.payloadXYZMm=[750,600,2000]
  const b=compileStairRoute(larger)
  assert.equal(b.occupation.payloadTurn.pass,true);assert.ok(b.occupation.routes.every(r=>r.payloadPlan.pass))
  const tooWide=structuredClone(v) as any;tooWide.occupation.payloadXYZMm=[1100,550,2000]
  assert.equal(compileStairRoute(tooWide).occupation.payloadTurn.pass,false)
  const tall=structuredClone(v) as any;tall.occupation.payloadXYZMm=[700,550,3000]
  const c=compileStairRoute(tall)
  assert.deepEqual(c.occupation.payloadTurn,a.occupation.payloadTurn)
  assert.equal(c.headroom.carryingHeightOnlyScreen,false);assert.equal(c.headroom.requiredCarryHeightMm,3300)
})

test('loft complete-route roof replay checks current, plausible raised and deliberate gallery failure at branch extrema',async()=>{
  const {original}=await fixture('historical-deck'),v=preferred(original),a=compileStairRoute(loft(v,0)),b=compileStairRoute(loft(v,2000)),c=compileStairRoute(loft(v,1600))
  assert.equal(a.loftOption!.screen,false);assert.equal(b.loftOption!.screen,true);assert.equal(c.loftOption!.screen,false)
  assert.ok(c.loftOption!.minimumStairHeadroomMm>=2000)
  assert.ok(c.loftOption!.minimumGalleryHeadroomMm<2000)
  assert.ok(Math.abs(b.loftOption!.minimumGalleryHeadroomMm-2091.09997780075)<1e-8)
  assert.ok(Math.abs(b.loftOption!.minimumEavesRiseForDeclaredRouteMm-1908.90002219925)<1e-8)
  assert.equal(b.loftOption!.roofEnvelope.addedGrossElevationAreaMm2,124000000)
  assert.equal(b.loftOption!.roofEnvelope.eavesAfterMm,8800)
  assert.equal(b.loft!.fullRoute,'unsupported-no-authored-loft-stair')
  assert.equal(b.evidence.architecturalAdoption,false)
  const noHole=loft(v,2000) as any;noHole.loftOption.aperture.rectanglesXYWHMm=[]
  assert.equal(compileStairRoute(noHole).loftOption!.screen,false)
})

test('the west midlanding cuts through the nominal lower sash during an inward cleaning tilt', async () => {
  const { original } = await fixture('historical-deck')
  const lower = preferred(original)
  const trial = loft(lower, 2000) // Existing stacked stair control, no roof change here.
  const result = compileStairRoute(trial)
  assert.equal(result.loftOption!.screen, true)
  assert.deepEqual(result.headroom, compileStairRoute(lower).headroom)
  const upper = result.loftOption!.stairSection as Pick<typeof result.section, 'landing'>
  const { xywhMm: [edgeX, southY, width, depth], zMm: landingZ } = upper.landing
  const opening = trial.openings.find(o => o.id === 'FIRST/west-window-2')
  assert.ok(opening?.kind === 'window' && opening.hostId === 'FIRST/outer-west')

  // OAS-NOMINAL-01 (docs/reference-house/opening-interface-studies.md).
  // Compare its fixed frame at this aperture only. Check both section faces
  // against the stair source before applying the storey-local dimensions.
  const frame = { backX: 360, gap: 15, face: 60 }
  const sill = trial.levels.firstMm + 750, head = trial.levels.firstMm + 2850
  assert.equal(opening.widthMm, 1000)
  const faces = currentSynthesisFaces()
  for (const [name, z] of [['sill', sill], ['head', head]] as const) {
    const face = faces.find(f => f.id === `outer-west-FIRST-west-window-2-${name}`)
    assert.ok(face && face.vertices.every(p => p.z === z))
    assert.deepEqual([...new Set(face.vertices.map(p => p.y))].sort((a,b) => a-b),
      [opening.centreMm - opening.widthMm / 2, opening.centreMm + opening.widthMm / 2])
    assert.equal(Math.max(...face.vertices.map(p => p.x)), edgeX)
  }
  assert.ok(southY < opening.centreMm && opening.centreMm < southY + depth)

  // Trial: tip the lower half from its seated position. At centre Y an
  // actual line on the leaf must cross the landing, even at zero thickness.
  const pivotZ = sill + frame.gap + frame.face
  const leafHeight = (head + sill) / 2 - pivotZ
  const dz = landingZ - pivotZ, reveal = edgeX - frame.backX
  assert.deepEqual([landingZ, dz, leafHeight, reveal], [5081, 806, 975, 57.5])
  const entryDeg = Math.atan2(reveal, dz) * 180 / Math.PI
  assert.equal(entryDeg.toFixed(3), '4.081')
  function penetration(degrees: number) {
    const angle = degrees * Math.PI / 180
    assert.ok(dz > 0 && dz < leafHeight * Math.cos(angle), 'Landing must cut the finite leaf')
    return dz * Math.tan(angle) - reveal
  }
  assert.equal(penetration(0), -reveal)
  assert.ok(penetration(4) < 0 && penetration(5) > 0)
  assert.equal(penetration(30).toFixed(1), '407.8')
  assert.ok(penetration(30) < width)
  assert.throws(() => penetration(45), /finite leaf/)
})

test('empty, clear and failing declared service/structure bodies include midlanding and both arrivals',async()=>{
  const {original}=await fixture(),v=preferred(original),a=compileStairRoute(v)
  const clear=structuredClone(v) as any;clear.obstructions=[{id:'service/clear',xywhMm:[11000,10000,100,100],bottomMm:4000,topMm:4500,role:'service'}]
  assert.equal(compileStairRoute(clear).headroom.walkingScreen,true)
  const blocked=structuredClone(v) as any;blocked.obstructions=[{id:'structure/midlanding-beam',xywhMm:[500,7000,2000,100],bottomMm:2000,topMm:2400,role:'structure'}]
  const b=compileStairRoute(blocked)
  assert.equal(a.headroom.walkingScreen,true);assert.equal(b.headroom.walkingScreen,false)
  assert.ok(b.diagnostics.some(d=>d.objectId==='structure/midlanding-beam'))
  const top=structuredClone(v) as any;top.obstructions=[{id:'service/top-arrival',xywhMm:[2000,3500,100,100],bottomMm:4000,topMm:4500,role:'service'}]
  assert.equal(compileStairRoute(top).headroom.walkingScreen,false)
})

test('missing references, nonfinite or missing fields, dangling hosts and unsupported roof geometry reject before plausible output',async()=>{
  const {original}=await fixture()
  for(const path of ['storageDeckMm','firstMm']){const v=structuredClone(original) as any;delete v.levels[path];assert.throws(()=>admitStairRouteCase(v),/datums/)}
  const roof=structuredClone(original) as any;delete roof.roof.buildDepth;assert.throws(()=>admitStairRouteCase(roof),/roof/)
  const source=structuredClone(original) as any;source.source.references={};assert.throws(()=>admitStairRouteCase(source),/source/)
  const host=structuredClone(original) as any;host.walls=host.walls.filter((w:any)=>w.id!=='FIRST/bed4-door');host.openings[0].hostId='missing';assert.throws(()=>admitStairRouteCase(host),/host/)
  const screen=structuredClone(original) as any;delete screen.screen.loftHeightMm;assert.throws(()=>admitStairRouteCase(screen),/screens/)
  const outside=preferred(original) as any;outside.stair.originXYMm=[15000,4500];assert.equal(compileStairRoute(outside).headroom.walkingScreen,false)
})

test('ordinary engineering-document compile and CLI replay source-bound candidate views with explicit baseline invalidation',async()=>{
  const {document,original}=await fixture(),v=preferred(original)
  const d={...document,stages:{stairRoute:{case:v}}},result=await compileEngineeringDocument(JSON.parse(JSON.stringify(d)))
  const lower = result.engineering.stairRoute!
  assert.equal(lower.headroom.walkingScreen,true)
  assert.equal(v.levels.storageDeckMm, null)
  assert.equal(lower.loft, null)
  assert.equal(lower.loftOption, null)
  assert.equal(lower.section.landing.zMm, 1725)
  assert.ok(!Object.hasOwn(lower.section, 'storageDeckMm'))
  assert.ok(!Object.hasOwn(result.candidateViews!.section, 'storageDeckMm'))
  assert.ok(!result.coordinationDiagnostics.some(d => /loft/i.test(d.code + d.message)))
  assert.equal(lower.serviceReview.verticalClearanceEstablished, false)
  assert.equal(lower.diagnostics.filter(d => d.code === 'STAIR_ROUTE_UNRESOLVED_ASSEMBLY').length, 2)
  assert.deepEqual(lower.evidence, { architecturalAdoption: false, structuralAcceptance: false, ownerAcceptance: false, carryingAcceptance: false })
  const archived = preferred((await fixture('historical-deck')).original)
  const comparison = compileStairRoute(archived)
  assert.equal(comparison.section.storageDeckMm, 6712)
  assert.ok(comparison.diagnostics.some(d => d.code === 'STAIR_ROUTE_LOFT_ENVELOPE_CONFLICT'))
  assert.notEqual(comparison.revisionDigest, lower.revisionDigest)
  assert.deepEqual(comparison.plan, lower.plan)
  assert.deepEqual(comparison.headroom, lower.headroom)
  assert.deepEqual(comparison.section, { ...lower.section, storageDeckMm: 6712 })
  assert.throws(() => compileStairRoute(loft(v, 0)), /level datums/)
  assert.ok('basisRole' in result.plans);assert.equal(result.plans.basisRole,'nominal-baseline-comparison-only')
  assert.equal(result.candidateViews!.revisionDigest,result.engineering.stairRoute!.revisionDigest)
  assert.ok(result.manifest.find(r=>r.stage==='plans')!.applicability?.controllingStage==='stairRoute')
  const cli=spawnSync(process.execPath,['--import','tsx','scripts/compile-current-design.ts','--bundle','-'],{input:JSON.stringify(d),encoding:'utf8',maxBuffer:32*1024*1024})
  assert.equal(cli.status,0,cli.stderr)
  const replay=JSON.parse(cli.stdout);assert.deepEqual(replay.engineering.stairRoute,JSON.parse(JSON.stringify(result.engineering.stairRoute)))
  assert.ok(!Object.hasOwn(replay.candidateViews.section, 'storageDeckMm'))
  const wrongBasis=structuredClone(d) as any;wrongBasis.stages.stairRoute.case.source.basis='occupied';await assert.rejects(compileEngineeringDocument(wrongBasis),/source basis/)
  const stale=structuredClone(d) as any;stale.stages.stairRoute.case.source.references[Object.keys(v.source.references)[0]]='0'.repeat(40)
  await assert.rejects(compileEngineeringDocument(stale),/source reference/)
})


test('global roof/deck impossibility survives every stair position and distinguishes an envelope from a route', async () => {
  const { original } = await fixture('historical-deck'), result = compileStairRoute(original)
  const bound = result.loft!.roofDeckBound
  assert.equal(bound.state, 'impossible-even-without-roof-depth')
  assert.ok(Math.abs(bound.maximumWeatherHeadroomMm - 1078.903774) < 0.00001)
  assert.ok(Math.abs(bound.maximumRepresentedHeadroomMm - 778.903774) < 0.00001)
  assert.ok(Math.abs(bound.representedDeficitMm - 1221.096226) < 0.00001)
  assert.equal(bound.routeEstablished, false)
  assert.equal(bound.source.id, original.source.id)
  const relocated = { ...original, stair: { ...original.stair,
    originXYMm: [original.stair.originXYMm[0] + 100, original.stair.originXYMm[1]] as const } }
  assert.deepEqual(compileStairRoute(relocated).loft!.roofDeckBound, bound)
  const enough = structuredClone(original)
  enough.roof.eaves += bound.representedDeficitMm + 10
  const envelope = compileStairRoute(enough)
  assert.equal(envelope.loft!.roofDeckBound.state, 'not-excluded')
  assert.equal(envelope.loft!.roofDeckBound.routeEstablished, false)
  assert.equal(envelope.loft!.fullRoute, 'unsupported-no-authored-loft-stair')
  enough.roof.eaves -= 11
  assert.equal(compileStairRoute(enough).loft!.roofDeckBound.state, 'impossible-with-declared-depth')
})

test('continuous south loft comparison rejects a one mm roof edit without changing its lower stair control', async () => {
  const { original } = await fixture('historical-deck'), lower = preferred(original)
  const option = loft(lower, 1545).loftOption!, s = option.stair
  const upperX = s.originXYMm[0] + s.flightWidthMm + s.wellGapMm
  const routeX = upperX + (s.flightWidthMm - lower.occupation.stairRailProjectionMm) / 2
  const candidate: StairRouteGeometry = { ...lower, loftOption: { ...option, routePointsXYMm: [
    [routeX, s.originXYMm[1] - option.routeBodyWidthMm / 2], [routeX, 2150],
  ] } }
  const pass = compileStairRoute(candidate)
  assert.equal(pass.loftOption!.screen, true)
  assert.ok(Math.abs(pass.loftOption!.minimumWholeRouteHeadroomMm - 2000.9857203) < 0.00001)
  const witness = pass.loftOption!.controllingRoofWitness
  assert.deepEqual(witness.xyMm, [2817.5, 4032.5])
  const adverse = { ...candidate, loftOption: { ...candidate.loftOption!, eavesRiseMm: 1544 } }
  const reject = compileStairRoute(adverse)
  assert.equal(reject.loftOption!.screen, false)
  assert.ok(Math.abs(reject.loftOption!.minimumWholeRouteHeadroomMm - 1999.9857203) < 0.00001)
  assert.deepEqual(reject.headroom, pass.headroom)
  assert.deepEqual(pass.headroom, compileStairRoute(lower).headroom)
  assert.notEqual(reject.revisionDigest, pass.revisionDigest)
  assert.equal(pass.evidence.structuralAcceptance, false)
  assert.equal(pass.loft!.fullRoute, 'unsupported-no-authored-loft-stair')
})

test('persisted numeric stair requires a reviewed wrapper refresh and retains its historical comparison', async () => {
  // Exact readStairRouteDocument(readGeorgianDesignSnapshot()) saved at 2d61c828a098e50203104b7d65f852804e536a86.
  const saved = readFileSync(new URL('./fixtures/stair-route-2d61c828.json', import.meta.url), 'utf8')
  const sha = (bytes: string) => createHash('sha256').update(bytes).digest('hex')
  assert.equal(sha(saved), '0b07cffd33f3f81d143b62c4b2eb24eb25c285c83ac87a1b36a62d9d2be50173')
  await assert.rejects(compileEngineeringDocument(JSON.parse(saved)), /Stale engineering source or implementation binding/)

  // Refresh only the reviewed wrapper identities. Fail closed on any other wrapper drift.
  const { document } = await fixture()
  const rebound = JSON.parse(saved)
  const path = 'compiler/reference-house/current-design/stair-route.ts'
  assert.equal(rebound.bindings.implementations[path], '051d3d8a2ec141f095363606a9b3882f36570eff')
  rebound.bindings.implementations[path] = 'c2f0bf5e4ca526bbc063b6850283615207c46b94'
  // The Plant comparison adds one implementation and changes the shared compiler and eight consumer digests.
  Object.assign(rebound.bindings.disciplines, {
    'had-closed-service-floor': '0ed3aa9a9ba2be2680eeaf5e21710b91f0f4bfc7b18bfccb2fbd10b2e9e5e3bd',
    'had-fixed-inlet-arrangement': 'f7911015752505ed2b12f58420999b05a926e2cd07552af65fef19cc1bdf6885',
    'ias-study-lighting': '40a1d02198c6b6931fca99bcfcf81729915249e84bb21abfd0ffe821ec386fb4',
    'ias-study-room-perspective': 'f4820ebd02dec9a1e8cb4ad5093724c9b26bf5a40e6a0419e6c495adf68e11e3',
    'oas-window-replacement': 'f91f002986f4ee4796acbd5b4148b353becf8155441f185bca47770ce8812c10',
    'str-masonry-frame-comparison': '8308f14229517000dd124467ddf7b5858788620eaaccbe932f72284eee863e6d',
    'str-steel-precast-comparison': 'c9cef37027b3343bd6173e1ca476a4351911d01be40c26a80eb95b567e6d2234',
    'str-vertical-floor-comparison': '752d7950e020821f9059d89d09608c4778e1c9c610c5d45adfc18e01b9d496dd'
  })
  Object.assign(rebound.bindings.implementations, {
    'compiler/reference-house/current-design/edit.ts': '5a65d24733606d21f4e90a3f2ead4e66be07f741',
    'compiler/reference-house/current-design/compile.ts': 'b3ff34a3d9f88bf24b653dcb1d3bdc751063522f',
    'compiler/reference-house/current-design/plant-pavilion.ts': '42cd849964a2e070eaa652d9c72b5c4b24811ee3'
  })
  // RWT's reviewed downstream receiving method changed the common wrapper
  // identity, not this historical stair's authored stage or geometry.
  const rainwaterAdapter = 'compiler/reference-house/current-design/east-ground-warning.ts'
  assert.equal(rebound.bindings.implementations[rainwaterAdapter], 'de7e34f719d47f09fc683810dd97442dfa491d9a')
  assert.equal(document.bindings.implementations[rainwaterAdapter], '429819186ddae8dc04280791434ec6576a8f502c')
  rebound.bindings.implementations[rainwaterAdapter] = document.bindings.implementations[rainwaterAdapter]
  // The optional IAS lighting assemblies enter the shared implementation inventory.
  // This historical wrapper had none of them. Only these exact additions are reviewed.
  const lighting = {
    'compiler/reference-house/current-design/assemblies/room-lighting-direct-fitted.ts': '596bf922882b0df75897543518ed7b2d31e592ae',
    'compiler/reference-house/current-design/assemblies/room-lighting-direct-hall.ts': 'fff28ac7b5f8db53124155f8e99d30ae62930584',
    'compiler/reference-house/current-design/assemblies/room-lighting-drawing.ts': 'ad2d7bbb0f74b90c01879bf6fb5faa182101c55b',
    'compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.ts': 'e957850384e0aac73f4567a3b8af0bfad0fee52d',
    'compiler/reference-house/current-design/assemblies/room-lighting-hall-access.ts': '63d316e6c6ab6d3a5110ca94a0bf17aa28eda9d0',
    'compiler/reference-house/current-design/assemblies/room-lighting-low-station-drawing.ts': '4aa1a9bd158e8e94f3fb3a4c07461dd4d06a7524',
    'compiler/reference-house/current-design/assemblies/room-lighting-occupied.ts': '9ee365c1bd39a23cb953c007992ac79caa799ed4',
    'compiler/reference-house/current-design/assemblies/room-lighting-photometry.ts': 'aaf43416dd11963ecda232177335e711c83dd17c',
    'compiler/reference-house/current-design/assemblies/room-lighting-service.ts': '36d4a7ebdf4ff85af5890fa8741129928625dd2c',
    'compiler/reference-house/current-design/assemblies/room-lighting.ts': 'dd902cfdd1b582821e156d579145063c11768c5c',
  }
  for (const [key, blob] of Object.entries(lighting)) {
    assert.equal(Object.hasOwn(rebound.bindings.implementations, key), false)
    assert.equal(document.bindings.implementations[key], blob)
    rebound.bindings.implementations[key] = blob
  }
  // The bounded native scheduler changes only floor transport/provenance,
  // not the deliberately historical stair stage. Review these exact six
  // wrapper changes; any other source drift must still fail closed below.
  const finite = 'str-finite-joint-development'
  assert.equal(rebound.bindings.disciplines[finite], 'b027b512708d53632c63921af4d93375aa6d86219c10d1fbbf96d60a10b6a93b')
  assert.equal(document.bindings.disciplines[finite], 'b43f54b7e5dcc1306c8674fbdfaf4df1c88a00ffa92508605341d4caa948b4b7')
  rebound.bindings.disciplines[finite] = document.bindings.disciplines[finite]
  // The scheduler-era masonry digest is an intermediate value before wet-post preparation.
  const masonry = 'str-masonry-frame-comparison'
  assert.equal(rebound.bindings.disciplines[masonry], '8308f14229517000dd124467ddf7b5858788620eaaccbe932f72284eee863e6d')
  rebound.bindings.disciplines[masonry] = '3499463c520eb7fc0081cc749a5e4004e43e4221826cb437bad1132c185d07a7'
  const schedulerImplementations = [
    ['compiler/reference-house/current-design/structural-current-finite-joint.ts', '4f3e2ad1bfb67a92aa105dd8931ef4f5510cd33e', 'd31bf745b8f54c783b15de3612a113626c27cd25'],
    ['compiler/reference-house/current-design/structural-floor-interface-adapter.ts', '1dcedb315d084683ce9f423029cc1e260e7ff34f', 'c05086aa26928c67d26c23ae51c31c5b90c54c47'],
    ['compiler/reference-house/current-design/structural-floor-native-batch.ts', undefined, 'a3cd29f45d833c7beba23d957657bc73dde79f6e'],
    ['compiler/reference-house/current-design/structural-floor-section.ts', 'bc74cf0217b80be3e8a2a45f38211814362732ef', '4667f17e6c418ae3b16c3beb014d91afc1c25bd7'],
  ] as const
  for (const [key, before, after] of schedulerImplementations) {
    assert.equal(Object.hasOwn(rebound.bindings.implementations, key), before !== undefined)
    assert.equal(rebound.bindings.implementations[key], before)
    assert.equal(document.bindings.implementations[key], after)
    rebound.bindings.implementations[key] = after
  }
  // Only the reviewed cable implementation and its IAS family change here.
  const cable = 'compiler/reference-house/current-design/assemblies/study-cable-installation.ts'
  assert.equal(rebound.bindings.implementations[cable], 'f15c735ed7779bda3cde480d8bc0ab6d65438bda')
  assert.equal(rebound.bindings.disciplines['ias-study-lighting'], '40a1d02198c6b6931fca99bcfcf81729915249e84bb21abfd0ffe821ec386fb4')
  rebound.bindings.implementations[cable] = 'f3c6d208f366a40937089d457b243dd67d5f6460'
  rebound.bindings.disciplines['ias-study-lighting'] = '8b228c0baa50d56e26777034375412b8c7bf642031ce7167de774185115b5ec5'
  // Rebind only this in-memory historical comparator after the outward arch source review.
  assert.equal(rebound.bindings.disciplines['str-conditional-interface'], 'fde2949d312682c7ca0273912b4d7ae5ba2f237f154835dfe950581b6c6f84cd')
  assert.equal(document.bindings.disciplines['str-conditional-interface'], 'e016b96fb57063219dc5ccffde25c2c9ae8ab10198079e7c8624671de151de10')
  rebound.bindings.disciplines['str-conditional-interface'] = document.bindings.disciplines['str-conditional-interface']
  // Only the wet-post method and its reviewed masonry family receipts have changed here.
  assert.equal(rebound.bindings.disciplines[masonry], '3499463c520eb7fc0081cc749a5e4004e43e4221826cb437bad1132c185d07a7')
  assert.equal(document.bindings.disciplines[masonry], '8acdf92941f26b3dd4bf892382b560bb2760780eee5777655b8a9b8cbb585f6e')
  rebound.bindings.disciplines[masonry] = document.bindings.disciplines[masonry]
  // Only the drain removal method and its fixed-inlet receipts transition here.
  const drainMethod = 'compiler/reference-house/current-design/inlet-store-drain.ts'
  const fixedInlet = 'had-fixed-inlet-arrangement'
  assert.equal(rebound.bindings.implementations[drainMethod], '23e863185acc740248e05929482059d46d386532')
  assert.equal(rebound.bindings.disciplines[fixedInlet], 'f7911015752505ed2b12f58420999b05a926e2cd07552af65fef19cc1bdf6885')
  rebound.bindings.implementations[drainMethod] = 'd5c70caf3e84923a2df7358cb0332b7e41362984'
  rebound.bindings.disciplines[fixedInlet] = '70de98d1f898aa7de6a36183d1e31e3fc65c51cf5c09befd5310647a0e8b3019'
  // Only the independently replayed front-search link screen changes this family.
  const water = 'had-selected-water'
  assert.equal(rebound.bindings.disciplines[water], '3c8bac4e6cdbae0d451901a086250233e07a1f1138a80b1cd0824d22e92f4576')
  assert.equal(document.bindings.disciplines[water], 'eeff51ad8739cd310409f0322fdb901dc53cc5aee85dfcfb25f86911b9d861f6')
  rebound.bindings.disciplines[water] = document.bindings.disciplines[water]
  assert.deepEqual(rebound.bindings, document.bindings)
  assert.deepEqual(rebound.design, document.design)
  assert.equal(sha(JSON.stringify(rebound.stages.stairRoute)), '6f8c343b04584cc89e8baad8d719eee94dc50a423b53c69adf616f37ef945b42')
  const old = (await compileEngineeringDocument(rebound)).engineering.stairRoute!
  assert.equal(old.section.storageDeckMm, 6712)
  // SHA-256 of JSON.stringify([plan, section, loft]) from the original --bundle replay.
  assert.equal(sha(JSON.stringify([old.plan, old.section, old.loft])), 'f3b8d742fa0880b0cf0898ea2598f252f977eb1cf5f490955d67a22cd984e4c2')

  const current = (await compileEngineeringDocument(document)).engineering.stairRoute!
  assert.equal(current.loft, null)
  assert.ok(!Object.hasOwn(current.section, 'storageDeckMm'))
  assert.deepEqual(current.plan, old.plan)
  assert.deepEqual(old.section, { ...current.section, storageDeckMm: 6712 })
})
