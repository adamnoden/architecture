/** Local gravity comparison, using characteristic kN, kN/m and house millimetres. */
import { compressionOnlyPadContact } from '../../../compiler/reference-house/current-design/portal-bearing-kernel.ts'

export const pantryHeadTrial = {
  upperSeatMm: 300, upperPlateThicknessMm: 30, headClearanceMm: 50,
  bedMm: 10, bedDensityKNM3: 22, steelDensityKNM3: 78.5,
  lowerWestSeatMm: 300, lowerEastSeatMm: 225, lowerHead: "plate",
  lowerPlateThicknessMm: 60, tubeWidthMm: 150, tubeKgM: 35.1,
  gravityMS2: 9.81, ceilingBudgetKPa: 1.5, sliderMassSensitivityKg: 100
}

const intersect = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c))
const mid = (a, b) => (a + b) / 2
const metre = mm => mm / 1000
const named = (rows, id) => {
  const found = rows.filter(row => row.id === id)
  if (found.length !== 1) throw new Error('Missing or ambiguous source: ' + id)
  return found[0]
}

// The distributed loads retain their total force and longitudinal first moment
// for end reactions. This function makes no local pressure distribution claim.
function reactionPair(loads, axes) {
  const [west, east] = axes
  if (!(east > west)) throw new Error('Positive reaction-axis span required')
  const total = family => loads.reduce((sum, row) => sum + row[family], 0)
  const moment = family => loads.reduce((sum, row) => sum + row[family] * (row.x - west), 0)
  const end = family => moment(family) / (east - west)
  const eastG = end('g'), eastQ = end('q')
  const rows = [[total('g') - eastG, total('q') - eastQ], [eastG, eastQ]]
  return rows.map(([g, q]) => ({ g, q, uls: 1.35*g + 1.5*q }))
}

export function evaluatePantryHeadTrial(house, service, fields, capture, trial, sliderDoor) {
  const upper = named(house.upperWalls, 'rear-east-principal'), lower = named(house.groundWalls, 'rear-east')
  const [start, end] = upper.holes[0], [ys, yn] = upper.structuralCore
  const [opening] = lower.holes.filter(([a,b]) => intersect(a,b,start,end) > 0)
  if (!opening || upper.a[1] !== lower.a[1] || lower.structuralCore[0] !== ys || lower.structuralCore[1] !== yn) {
    throw new Error('Coincident upper/lower cores and a lower cut required')
  }
  const mat = named(service.pipeCrossovers, 'principal-ensuite')
  if (mat.rough[0] !== start || mat.rough[1] !== end || mat.xy[1] !== lower.a[1]) throw new Error('Upper services revision differs')
  const width = yn - ys, t = trial.upperPlateThicknessMm, bed = trial.bedMm
  const west = start - trial.upperSeatMm, east = end + trial.upperSeatMm
  const upperAxes = [mid(west,start),mid(end,east)]
  const zBottom = mat.requiredIntradosMinimum + trial.headClearanceMm, zTop = zBottom + t
  const upperBoxes = capture.upperMasonry.inventory.bodyBoxes
  const eastJamb = upperBoxes.find(b => b.ownerId.includes('/' + upper.id + '/') && b.boxXYZMm[0] === end)
  if (!eastJamb) throw new Error('Actual upper east jamb body required')
  const [, , slabTop, , , wallTop] = eastJamb.boxXYZMm
  const wallDensity = capture.upperMasonry.inventory.densityKNPerM3
  if (zTop + bed >= wallTop || zBottom - bed <= slabTop) throw new Error('Upper plate or bedding leaves the finite wall height')
  const south = named(house.upperWalls, 'bath-north'), ns = named(fields, 'NE'), ew = named(fields, 'east-strip')
  const ceilingSouth = upper.a[1] - south.a[1], ceilingNorth = ns.rectangle[3] - upper.a[1]
  if (ns.direction !== 'NS' || ew.direction !== 'EW' || ceilingSouth >= ew.axis_span ||
      ceilingNorth >= ns.rectangle[2]-ns.rectangle[0] || west < south.a[0] || east > south.b[0]) {
    throw new Error('Local short-span ceiling directions no longer supported')
  }
  const ceiling = trial.ceilingBudgetKPa * metre(ceilingSouth + ceilingNorth)/2
  const upperLength = metre(east-west), breadth = metre(width), materialBed = metre(bed)*trial.bedDensityKNM3
  const components = {
    plate: breadth*metre(t)*trial.steelDensityKNM3, spandrel: breadth*metre(wallTop-zTop-bed)*wallDensity,
    upperBed: breadth*materialBed, ceiling
  }
  const lineG = Object.values(components).reduce((a,b) => a+b,0)
  const upperLoads = [{id:'plate, bed, spandrel and ceiling',x:mid(west,east),g:upperLength*lineG,q:0}]
  const upperG = reactionPair(upperLoads, upperAxes)
  const upperEndBed = breadth*metre(trial.upperSeatMm)*materialBed
  const roofColumns = capture.upperMasonry.inventory.seatColumns.map(s => s.boxXYZMm)
  const overlap = (x0,x1,y0,y1,box) => intersect(x0,x1,box[0],box[3])*intersect(y0,y1,box[1],box[4])
  if (roofColumns.some(b => overlap(west,east,ys,yn,b)>0)) throw new Error('Native roof seat projects into the proposed upper head')

  const [x0,x1] = opening, lowerWest = x0-trial.lowerWestSeatMm, lowerEast = x1+trial.lowerEastSeatMm
  const lowerAxes = [mid(lowerWest,x0),mid(x1,lowerEast)]
  if (!(lowerWest > upperAxes[0] && lowerWest < end && lowerEast > east)) throw new Error('Different upper/lower transfer topology')
  const floorTrib = metre(ns.axis_span)/2, length = metre(lowerEast-lowerWest)
  const roofOverlapMm2 = roofColumns.reduce((sum,b) => sum+overlap(x1,lowerEast,ys,yn,b),0)
  // The opening has no core below the plate. From the east pocket outwards,
  // count the current full-height wall spatial union then subtract the part
  // displaced above the seat cut. Its spandrel and steel are already in upperG.
  const wallLoads = []
  // The native roof-seat columns have their own complete load paths.
  // Use the disjoint free-top stock here, keeping pillar stock for its own sensitivity.
  for (const box of capture.upperMasonry.inventory.freeTopBodyBoxes.map(b=>b.boxXYZMm)) {
    const a = Math.max(lowerWest,box[0]), b = Math.min(lowerEast,box[3]), w = intersect(ys,yn,box[1],box[4])
    if (b <= a || w === 0) continue
    for (const [lo,hi,top] of [[end,east,zBottom-bed],[east,lowerEast,wallTop]]) {
      const u = Math.max(a,lo), v = Math.min(b,hi)
      if (v > u) wallLoads.push({id:'retained upper jamb',x:mid(u,v),g:metre(v-u)*metre(w)*metre(intersect(slabTop,top,box[2],box[5]))*wallDensity,q:0})
    }
  }
  const floorLoad = {id:'one-way RC floor',x:mid(lowerWest,lowerEast),g:length*floorTrib*ns.G,q:length*floorTrib*ns.Q}
  const usePlate = trial.lowerHead === 'plate'
  if (!usePlate && trial.lowerHead !== 'tube') throw new Error('Unknown lower head')
  const breadthMm = usePlate ? width : trial.tubeWidthMm
  const lowerDepth = usePlate ? trial.lowerPlateThicknessMm : trial.tubeWidthMm
  const lowerStock = usePlate ? metre(width)*metre(lowerDepth)*trial.steelDensityKNM3 : trial.tubeKgM*trial.gravityMS2/1000
  const lowerLoads = [
    floorLoad, ...wallLoads, {id:'upper east end and bedding',x:upperAxes[1],g:upperG[1].g + upperEndBed,q:0},
    {id:'direct ceiling beyond upper plate',x:mid(east,lowerEast),g:metre(lowerEast-east)*ceiling,q:0},
    {id:'lower head and top bed',x:mid(lowerWest,lowerEast),
      g:length*(lowerStock+metre(breadthMm)*materialBed),q:0}
  ]
  const lowerEnd = reactionPair(lowerLoads,lowerAxes)
  const footprint = [trial.lowerWestSeatMm,trial.lowerEastSeatMm]
  const sliderForce = trial.sliderMassSensitivityKg*trial.gravityMS2/1000
  if (!sliderDoor || sliderDoor.rough[0] !== start || sliderDoor.rough[1] !== end) throw new Error('Source slider opening required')
  const leafNorthOffsetMm = sliderDoor.closedLeaf[1]+sliderDoor.closedLeaf[3]-upper.a[1]
  const sliderTorque = 1.35*sliderForce*metre(leafNorthOffsetMm)
  const upperWithSlider = [west,east].map(x => reactionPair([...upperLoads,{id:'whole slider mass sensitivity',x,g:sliderForce,q:0}],upperAxes))
  const minUpperWithSlider = Math.min(...upperWithSlider.flat().map(r=>r.uls))
  const upperSliderRoll = compressionOnlyPadContact(minUpperWithSlider,
    [sliderTorque*1000/minUpperWithSlider,0], width, trial.upperSeatMm)
  const lowerWithSlider = upperWithSlider.map(pair => reactionPair([...lowerLoads,{id:'upper east slider increment',x:upperAxes[1],g:pair[1].g-upperG[1].g,q:0}],lowerAxes))
  // Explicit adverse trial: each station's floor load reaches the north core
  // face and follows vertical span influence at its own X. No end fixity or
  // guarantee of torque sharing follows. Also test all floor torque at one end.
  const floorEnds = reactionPair([floorLoad],lowerAxes), allFloor = floorEnds.reduce((sum,r)=>sum+r.uls,0)
  const floorTorqueKnm = allFloor*metre(width/2)
  const restraintLeverMm = 150 // trial pair, symmetric within the 215 mm plate
  const pressures = lowerEnd.map((r,i) => {
    const run = footprint[i], face = width/2
    const demand = (torqueKnm) => {
      const e = torqueKnm*1000/r.uls, check = compressionOnlyPadContact(r.uls,[e,0],breadthMm,run)
      return { eccentricityMm:e, converged:check.converged, peakPressureMPa:check.peakPressureMpa ?? null }
    }
    const geometricExcess = Math.max(0, floorTorqueKnm - r.uls*metre(breadthMm/2))
    const fullBedExcess = Math.max(0, floorTorqueKnm - r.uls*metre(breadthMm/6))
    const remaining = floorTorqueKnm-fullBedExcess
    return { verticalAxis: demand(0), floorAtCoreFace:demand(floorEnds[i].uls*metre(face)),
      allFloorTorqueOneEnd:demand(floorTorqueKnm),
      allFloorTorqueActionOnSupportKN_KNm:[0,0,-r.uls,-floorTorqueKnm,0,0],
      geometricRestraintInfimumKnm:geometricExcess, geometricForcePairInfimumKn:geometricExcess/metre(restraintLeverMm),
      fullBedRestraintKnm:fullBedExcess, fullBedForcePairKn:fullBedExcess/metre(restraintLeverMm),
      restoredNominalFullBed:demand(remaining) }
  })
  const column = capture.upperMasonry.inventory.seatColumns.filter(c => c.xyMm[0] > x1)
    .sort((a,b) => Math.hypot(a.xyMm[0]-x1,a.xyMm[1]-lower.a[1]) - Math.hypot(b.xyMm[0]-x1,b.xyMm[1]-lower.a[1]))[0]
  const roof = named(capture.roofCoupling.receivers,column.id), pillar = named(capture.upperMasonry.seats,column.id)
  const fG = capture.nativeVertical.native.multipliers['physical-G']
  const baseReaction = -roof.forceKN + fG*(pillar.bodyPhysicalGKN+pillar.padPhysicalGKN)
  const roofAtEast = {
    id:roof.id, originalXYMm:column.xyMm, nativeSignedRoofContactKn:roof.forceKN,
    postBaseDownwardKn:baseReaction, addedForceKn:baseReaction,
    // Force on the head is downward: Mx = -F*dy, My = F*dx.
    transferredMomentXKnm:-baseReaction*metre(column.xyMm[1]-lower.a[1]),
    transferredMomentYKnm:baseReaction*metre(column.xyMm[0]-lowerAxes[1])
  }
  const combinedEastN = lowerEnd[1].uls + baseReaction
  const combinedMx = roofAtEast.transferredMomentXKnm-floorTorqueKnm
  const combinedMy = roofAtEast.transferredMomentYKnm
  const combinedContact = compressionOnlyPadContact(combinedEastN,
    [-combinedMx*1000/combinedEastN,combinedMy*1000/combinedEastN],breadthMm,footprint[1])
  const roofAndAllFloorAtEast = { actionOnSupportKN_KNm:[0,0,-combinedEastN,combinedMx,combinedMy,0],
    compressionOnly:combinedContact.converged, peakPressureMPa:combinedContact.peakPressureMpa ?? null }
  const L = metre(upperAxes[1]-upperAxes[0]), I = width*t**3/12, elasticModulus = 210000
  const upperPositiveMomentBound = 1.35*(lineG*L**2/8 + sliderForce*L/4)
  const priorOverBothPockets = breadth*metre(2*trial.upperSeatMm)*metre(wallTop-(zBottom-bed))*wallDensity
  const lowerSpan = metre(lowerAxes[1]-lowerAxes[0])
  const largestLowerTotal = Math.max(...lowerWithSlider.map(pair => pair.reduce((sum,r)=>sum+r.uls,0)))
  // For positive loads, even concentrating the full stock at midspan
  // bounds the sagging moment. A force at the end axis contributes no
  // interior moment there; charge the separate roof translation couple.
  const positiveMomentBound = largestLowerTotal*lowerSpan/4 + Math.abs(roofAtEast.transferredMomentYKnm)
  const lowerWel = usePlate ? width*lowerDepth**2/6 : 199e3
  const minimumWestTorque = Math.max(0, floorTorqueKnm-lowerEnd[1].uls*metre(breadthMm/2))
  const maximumWestTorque = Math.min(floorTorqueKnm, lowerEnd[0].uls*metre(breadthMm/2))
  const headUpperStock = (components.plate+components.spandrel+components.upperBed)*upperLength+2*upperEndBed
  const lowerBeds = metre(breadthMm)*materialBed*(length+metre(footprint[0]+footprint[1]))
  const lowerPocketRemoval = metre(breadthMm)*metre(lowerDepth+2*bed)*metre(footprint[0]+footprint[1])*wallDensity
  const geometry = {
    axisYMm:lower.a[1], coreBoundsYMm:[ys,yn], bedMm:bed, slabBottomMm:house.sections.firstFloorRC.bottom,
    slabTopMm:slabTop, upperWallTopMm:wallTop, floorEdgeMm:Math.max(...capture.nativeVertical.plate.cellsXYMm.filter(r=>r[1]<=lower.a[1] && lower.a[1]<r[3]).map(r=>r[2])),
    upper:{ ends:[west,east], opening:[start,end], bedBottom:zBottom-bed, bottom:zBottom, top:zTop, bedTop:zTop+bed },
    lower:{ ends:[lowerWest,lowerEast], opening:[x0,x1], bedBottom:house.sections.firstFloorRC.bottom-2*bed-lowerDepth,
      bottom:house.sections.firstFloorRC.bottom-bed-lowerDepth, top:house.sections.firstFloorRC.bottom-bed, bedTop:house.sections.firstFloorRC.bottom },
    service:{ x:[mat.xy[0]-mat.bandWidth/2,mat.xy[0]+mat.bandWidth/2], z:mat.bandZ, minimum:mat.requiredIntradosMinimum },
  }
  return { geometry, lowerHead:trial.lowerHead, lowerNetStockGainKn:length*lowerStock+lowerBeds-lowerPocketRemoval, upperNewStockGKn:headUpperStock, priorOverBothPocketsGKn:priorOverBothPockets,
    netUpperAddedGKn:headUpperStock-priorOverBothPockets,
    upperHeadsAndPlateZMm:[zBottom-bed,zBottom,zTop,zTop+bed,wallTop], upperAxes, upperLineGKnM:components,
    upperReactions:upperG, upperEndBedGKn:upperEndBed, upperSliderAtWestEastExtremes:upperWithSlider,
    outerLeafOffsetMm:leafNorthOffsetMm, factoredSliderTorqueKnm:sliderTorque,
    adverseUpperSliderPeakPressureMPa:upperSliderRoll.peakPressureMpa ?? null, upperMomentBoundKnm:upperPositiveMomentBound, upperElasticStressMPa:upperPositiveMomentBound*1e6/(width*t**2/6),
    upperSimplySupportedDeflectionBoundMm:(5*lineG*(L*1000)**4/384 + sliderForce*1000*(L*1000)**3/48)/(elasticModulus*I),
    lowerAxes, lowerLoads, lowerEnd, lowerWithSlider, nominalSeatPressureTrials:pressures, roofOverlapMm2,
    lowerPositiveMomentBoundKnm:positiveMomentBound, lowerBendingStressMPa:positiveMomentBound*1e6/lowerWel,
    floorTorqueKnm, westTorqueFootprintBoundaryKnm:[minimumWestTorque,maximumWestTorque],
    lowerStockGKn:lowerStock*length, restraintLeverMm, roofAndAllFloorAtEast, lowerJambTopMm:house.sections.firstFloorRC.bottom-2*bed-lowerDepth,
    lowerSteelUndersideMm:house.sections.firstFloorRC.bottom-bed-lowerDepth, roofAtEast,
    additionalLowerEndBedGKn:footprint.map(mm=>metre(breadthMm)*metre(mm)*materialBed) }
}
