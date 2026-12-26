// Conditional lower path only. No simultaneous house state or shaft capacity.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compileLoadedInterface} from './court-east-loaded-interface.mjs'
import {readCollectorSource} from './court-east-collector.mjs'
import {compileCollectorLoaded} from './court-east-collector-loaded.mjs'

const pins = {
  'current-house-grid.json': 'c191ab9814463f92962213e1938f441aef3108cfaca8a463be7081477c538294',
  'current-house-joined-foundation.json': '1b21b4215bc1d5b164f7d50c705617a2014d91e6fe00e0cc4f6b58a37586a648',
  'court-east-collector-loaded-replay.json': 'fdba11dd638765e51afc3f76afd75cfb9d10027977ff8ca1dc7263d36a25a542',
  '../../had/studies/open-north-loggia.json': '542781c6bb1d277b20492e8433cea498e98eaea5db2e737a5ec7e9655f9d18fd',
  'court-east-loaded-interface-replay.json': 'dc3a0f49c9da9ac75c85dce412c9fdd6913c89b8b4bc8f723e2452379f22d6b5'
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const read = path => readFileSync(new URL(path, import.meta.url))

export function receiverInputs() {
  return Object.keys(pins).map(read)
}

// Simply supported comparison, positive N is compression. Signed external
// moment is about X, weight acts at offset from the south support.
export function headNormals(pitchMm, offsetMm, weightKn, mxKnm) {
  assert([pitchMm,offsetMm,weightKn,mxKnm].every(Number.isFinite) &&
    pitchMm > offsetMm && offsetMm > 0 && weightKn >= 0, 'Invalid support trial')
  const north = (weightKn * offsetMm - mxKnm * 1000) / pitchMm
  return [weightKn - north, north]
}

export function compareReceiver(bytes = receiverInputs()) {
  assert.equal(bytes.length, Object.keys(pins).length)
  const [grid, foundation, loaded, had, interfaces] = bytes.map((raw, i) => {
    assert.equal(hash(raw), Object.values(pins)[i], 'Unreviewed guide input')
    return JSON.parse(raw)
  })
  for (const source of [grid, foundation]) {
    for (const [file, digest] of Object.entries(source.sources))
      assert.equal(hash(read('../../../' + file)), digest, 'Stale receiver dependency ' + file)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(compileCollectorLoaded())), loaded, 'Stale guide demand')
  assert.deepEqual(JSON.parse(JSON.stringify(compileLoadedInterface())), interfaces, 'Stale material interface')
  const girder = grid.girders['loggia-W'], cross = grid.crossBeams['rear-W-end']
  const [south,north] = ['P28','P29'].map((id,i) => {
    const head = grid.heads.find(h => h.id === id)
    const state = foundation.heads.find(h => h.id === id)
    assert.equal(girder.heads[i].id,id)
    assert.deepEqual(head.xy,[girder.datum,girder.heads[i].u])
    assert.deepEqual(state.xy,head.xy)
    assert.equal(head.siteResistance,null)
    for (const name of ['uniform roof suction only','retained shell plus uniform suction'])
      assert.deepEqual(state.named_N_Cx_Cy[name],[0,0,0])
    return head
  })
  const seat = loaded.lowerGeometry.find(v => v.id === 'portal-court/west')
  assert.equal(seat.capId,south.id)
  assert.equal(seat.capZ[1],girder.z[1])
  assert.deepEqual(cross.z,girder.z)
  const pitch = north.xy[1]-south.xy[1], baseZ = girder.z[1]
  const capEnd = south.xy[1]+south.capXY[1]/2
  assert.equal(capEnd,seat.capRect[3])

  // #1103 comparison envelope only. Paired hollow rectangles use the
  // G122 mast wall and a single clear web uses its diaphragm thickness.
  const x = 4378.5, y = 8528, width = 70, depth = 580, chordPitch = 440
  const t = loaded.collectorChoice.mastWallMm, web = loaded.choice.headerDiaphragmThicknessMm
  const chordDepth = depth-chordPitch, clear = depth-2*chordDepth
  const area = 2*(width*chordDepth-(width-2*t)*(chordDepth-2*t))+web*clear
  const setting = loaded.collectorChoice.settingMm, toe = loaded.collectorChoice.weldToeMm
  const northChord = y+chordPitch/2
  const girderMargin = Math.min(girder.width/2-Math.abs(x-girder.datum)-width/2,
    y-depth/2-girder.extent[0],girder.extent[1]-y-depth/2)-setting-toe
  assert(girderMargin > 0 && cross.end === 'loggia-W' && x > cross.a[0] && x < cross.b[0] &&
    Math.abs(northChord-cross.a[1]) < cross.width/2 && northChord > capEnd)
  const extension = y+depth/2+setting-capEnd
  const header = loaded.header.find(h => h.id === seat.id)
  const mastX = seat.steelContact[0]+loaded.collectorChoice.courtWestMastInsetMm
  const mastY = (header.box[1]+header.box[4])/2
  const mastGap = y-depth/2-(mastY+loaded.collectorChoice.mastWidthYMm/2)
  // Compare all actual floor pieces through the upright's full height.
  // The second, adverse trial grants each neighbour independent setting.
  const {stock} = readCollectorSource().native
  assert(stock.zMm[0] > baseZ && stock.zMm[1] < header.box[2])
  const pieces = [...stock.units,...stock.closures]
  const wall = had.upperWalls.find(w=>w.id==='rear-west-return')
  assert.deepEqual(wall.holes,[])
  assert(x-width/2 > wall.structuralCore[0] && x+width/2 < wall.structuralCore[1] &&
    y-depth/2 > wall.a[1] && y+depth/2 < wall.b[1])
  const profiles = interfaces.material.fittedCollars.profiles
  const motion = loaded.collectorChoice.movementScreenMm
  assert(profiles.length===4 && profiles.every(p=>p.apertureMotionMm===motion &&
    p.actualFireAirVapourWaterSealAccepted===false))
  const transitionGapMm = Math.min(...profiles.map(p=>p.transitionY[0]))-(y+depth/2)
  const envelope = setting+toe+motion
  const marginsAt = (cx,cy) => pieces.map(({id,rect:[a,b,c,d]}) => {
    const gap = Math.max(cx-width/2-c,a-cx-width/2,cy-depth/2-d,b-cy-depth/2)
    return {id,gap,oneSettingMm:gap-envelope,twoSettingsMm:gap-envelope-setting}
  }).sort((a,b)=>a.gap-b.gap)
  const margins = marginsAt(x,y)
  const west = stock.units.find(u=>u.id==='west-gallery-north/P1').rect
  const east = stock.units.find(u=>u.id==='over-loggia/P1').rect
  assert(Math.max(west[1],east[1],y-depth/2)<Math.min(west[3],east[3],y+depth/2))
  const slot = east[0]-west[2]
  const floor = {pieces:pieces.length,occupiedCore:wall.id,formedSlotProven:false,transitionGapMm,
    motion,slot,eastOneMm:marginsAt(x+1,y)[0],southOneMm:marginsAt(x,y-1)[0],
    oneSettingSpareMm:slot-width-2*envelope,
    twoSettingsSpareMm:slot-width-2*(envelope+setting),closest:margins.slice(0,4),
    adverseConflicts:margins.filter(m=>m.twoSettingsMm<=0).map(m=>m.id)}
  const rows = loaded.cases.map(c => {
    const guide = c.masts.find(m => m.id === seat.id).twoIndependentRows
    const trial = guide.finiteTrials.find(v => v.independentLateralSpringEachKnPerMm === 50)
    const z = guide.rowZMm, height = z[1]-baseZ
    // Equal and opposite forces ON the independent receiver, no transfer
    // of the notional row stiffness to a real joint or to a foundation.
    const fy = trial.rowForceKn.map(f => -f)
    const shear = fy[0]+fy[1]
    const mx = -fy.reduce((sum,f,i) => sum+f*(z[i]-baseZ),0)/1000
    const compare = areaMm2 => {
      const kg = areaMm2*height*7850e-9
      const weightKn = kg*9.81/1000
      const normalsKn = headNormals(pitch,y-south.xy[1],weightKn,mx)
      return {kg,weightKn,normalsKn,compressionOnlyFails:normalsKn.some(n => n < 0)}
    }
    return {id:c.id,rowZMm:z,forceOnReceiverKn:fy,shearKn:shear,mxKnm:mx,
      linkYawKnm:shear*(mastX-x)/1000,headYawKnm:shear*(mastX-girder.datum)/1000,
      weightEccentricityXmm:x-girder.datum,
      idealChordCoupleKn:mx*1000/chordPitch,idealHeadCoupleKn:mx*1000/pitch,
      bareSteel:compare(area),solidEnvelope:compare(width*depth)}
  })
  return {pins,floor,headPitchMm:pitch,baseZ,trial:{x,y,width,depth,chordPitch,t,web,area},
    mastCentreMm:[mastX,mastY],mastToSpineClearMm:mastGap,linkRequired:true,
    northChordYmm:northChord,girderMarginMm:girderMargin,capExtensionTouchMm:extension,
    capExtensionWithToeTouchMm:extension+toe,
    toolSideMarginAfterSettingMm:width/2-loaded.choice.anchorToolRadiusMm-setting,
    rows,simultaneousHouseState:false,receiverResistance:null,physicalAcceptance:false,
    structuralAcceptance:false,constructionReadiness:false}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(compareReceiver(),null,2))
