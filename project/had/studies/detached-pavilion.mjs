import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { beginDesignEdit, applyDesignEdit, editBase, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { readBoundOccupiedServices } from '../../../compiler/reference-house/current-design/occupied-services.js'
import { resolveCurrentDesign } from '../../../compiler/reference-house/current-design/resolve.js'
import { detachedPavilionUtilitySettings, compareDetachedPavilionUtilities } from './detached-pavilion-utilities.mjs'
import { defaultAccessStudy, evaluateDetachedPavilionAccess, frontAccessFromModel } from './detached-pavilion-access.mjs'
import { drawDetachedPavilion } from './detached-pavilion-drawing.mjs'

const root = new URL('../../../', import.meta.url)
const read = (p) => readFileSync(new URL(p, root))
const data = (p) => JSON.parse(read(p).toString())
const blob = (bytes) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const local = 'project/had/studies/'
const paths = {
  case: local+'detached-pavilion-case.json',
  dock: 'project/mat/studies/plant-threshold.json',
  material: 'project/mat/studies/whole-house-service-baseline.json',
  receiver: 'project/rwt/studies/selected-receiving-interface.json',
  underSill: local+'south-inlet-under-sill.json',
  pressure: local+'inlet-source-envelope.results.json',
  framed: local+'inlet-framed-bay.json',
  oldInput: 'project/ccr/studies/plant-pavilion-1858.json',
  oldResult: 'project/ccr/studies/plant-pavilion-1858-result.json',
  aperture: 'project/ccr/studies/plant-pavilion-v1.json',
  driver: local+'detached-pavilion.mjs', utilities: local+'detached-pavilion-utilities.mjs',
  access: local+'detached-pavilion-access.mjs', drawing: local+'detached-pavilion-drawing.mjs',
}

export async function compileDetachedPavilion() {
  const c = data(paths.case)
  assert.equal(c.schema, 'had-detached-pavilion-arrangement/1')
  assert.equal(c.units, 'mm')
  assert.ok(Object.values(c.site).every(x => x === null), 'No site evidence admitted')
  const design = readGeorgianDesignSnapshot(), resolved = resolveCurrentDesign(design)
  const { house, binding } = readBoundOccupiedServices(resolved)
  const model = house.model // Existing HAD JS compositor supplies occupied geometry.
  assert.equal(model.shell, 12000)
  assert.equal(house.id, 'HAD-SERVICES-02')
  const door = model.archOpeningRegister.GROUND.find((o) => o.id === 'plant-replacement')
  const stage = model.archOpeningRegister.GROUND.find((o) => o.id === 'east-window-0').serviceHead.renewal.stage
  const mat = data(paths.material), receiver = data(paths.receiver), underSill = data(paths.underSill), framed = data(paths.framed)
  const [x0,x1,y0,y1] = data(paths.dock).dock.plan
  const protectedPlan = { dock:[x0,y0,x1-x0,y1-y0], heatPump:mat.heat.outdoorStation.reservedClearSite,
    eastReceiver:receiver.east.receiverBounds, eastSpill:receiver.east.blockedOutletSpill.requiredContinuation,
    utilityStage:[model.shell+stage.outwardNormalMM[0],stage.alongMM[0],stage.outwardNormalMM[1]-stage.outwardNormalMM[0],stage.alongMM[1]-stage.alongMM[0]] }
  const housing = [0,0,model.shell,model.shell]
  const [px,py,pw] = c.pavilion.body, cargo = [px,py-c.pavilion.workDepth,pw,c.pavilion.workDepth]
  const old = data(paths.oldResult), oldInput = data(paths.oldInput)
  const pressure = data(paths.pressure), ps = pressure.settings
  assert.equal(blob(read(paths.oldInput)), '25aa46ccb7bfdf8d7190b9f34fa1517680a54890')
  assert.equal(blob(read(paths.oldResult)), 'd6ca7a04d48c4ea9036e3eb20ced4c199efb16ec')
  assert.equal(old.completeRouteProved, false)
  assert.equal(oldInput.transom.centresY.length, 5)
  // The existing save/edit/compiler seam is the sole aperture calculation.
  const engine = prepareCurrentDesignCompile(design)
  const initial = beginDesignEdit(design, 'had-pavilion-arrangement', 'SPECIMEN-HAD-DETACHED-PAVILION')
  const resize = (widthMm) => {
    const r = applyDesignEdit(initial,{schema:'current-design-edit/1',units:'mm',base:editBase(initial),operations:[
      {kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm}]},[])
    assert.equal(r.status,'applied')
    return r.state
  }
  const run = async (state) => engine.plantPavilion(await engine.readPlantPavilionCase(JSON.parse(saveDesignDraft(state))))
  const aperture = await run(initial), revised = await run(resize(c.houseDoorWidthEditControl)), adverse = await run(resize(c.houseDoorWidthAdverseControl))
  assert.ok(aperture.projection && revised.projection)
  assert.equal(adverse.projection,null)
  assert.deepEqual(aperture.rawY,[door.centre-door.width/2,door.centre+door.width/2])
  const portsY = aperture.projection.map(p=>p.y)
  const jacketOD = ['hot22','return15','heat32','heat32'].map(k=>mat.pipeInsulation.pipeBodiesAndInsulatedOD[k])
  const sleeve = aperture.projection[0].sleeveDiameter, setting = data(paths.aperture).settingEach
  const vertical = { lower:c.transomCentreZ-sleeve/2-setting-model.architecturalServices.eastWaterJoin.replacementDoor.requiredClearHeight,
    upper:door.spring-c.transomCentreZ-sleeve/2-setting }
  const wetSettings = {...detachedPavilionUtilitySettings,house:housing,pavilion:c.pavilion.body,cargo,protected:protectedPlan,
    wet:{...detachedPavilionUtilitySettings.wet, portsY,transomZ:c.transomCentreZ, weatherFaceX:framed.frame.wallX[1],springZ:door.spring,
      sleeveDiameter:sleeve,sleeveSettingEach:setting,doorHeight:model.architecturalServices.eastWaterJoin.replacementDoor.requiredClearHeight,
      secondaryJacketODs:jacketOD,exteriorPrimaryJacketOD:mat.pipeInsulation.pipeBodiesAndInsulatedOD.heat32+2*(50-mat.pipeInsulation.selectedInternalRadialThickness)},
    cold:{...detachedPavilionUtilitySettings.cold,houseAxesX:underSill.branches.map((b)=>b.bores[0].outer[0]),
      housePressureZ:underSill.branches.map((b)=>b.bores[0].outer[2]),utilityDuty:ps.requiredUtilityLmin,plantFamilyDuty:ps.requiredPlantLmin,
      sharedDuty:ps.requiredUtilityLmin+ps.requiredPlantLmin,comparison:{minDynamicBar:ps.sourceMinimumDynamicBar,maxTotalGaugeBar:ps.sourceMaximumTotalBar,
        atmosphereMaxBar:ps.atmosphericMaximumBar,densityLower:pressure.bound.minimumDensityKgM3,utilityApertureMm:ps.utilityApertureNominalMm,
        plantApertureMm:ps.plantApertureNominalMm,apertureToleranceMm:ps.apertureToleranceMm,oldReceiverLpm:pressure.branches.find((b)=>b.id==='plant').existingReceiver.maximumScreenedLmin}}}
  const trial = compareDetachedPavilionUtilities(wetSettings)
  const utilityExclusions = [
    {id:'wetSouthPull',rect:trial.wet.southPull.sweep}, {id:'wetSouthTurn',rect:trial.wet.turnChamber}, {id:'wetNorthMast',rect:trial.wet.northMast},
    ...trial.wet.runs.map((v,i)=>({id:'wetRun'+i,rect:v.envelope})), ...trial.dry.runs.map((v,i)=>({id:'dryRun'+i,rect:v.envelope}))]
  const accessSettings = {...defaultAccessStudy,...frontAccessFromModel(model),house:housing,protectedPlan,
    pavilion:c.pavilion,store:c.store,buffer:c.buffer,walkway:{...defaultAccessStudy.walkway,...c.walkway},utilityExclusions}
  const access = evaluateDetachedPavilionAccess(accessSettings)
  const joinedWetSettings = {...wetSettings,walkwayRects:access.walkway.outerBands}
  const utilities = compareDetachedPavilionUtilities(joinedWetSettings)
  const sources = Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,{path:p,blob:blob(read(p))}]))
  return {schema:'had-detached-pavilion-result/1',units:'mm',scope:'source-bound unadopted reservations',sources,
    acceptedOccupied:{id:house.id,bindingDigest:binding.digest,identities:binding.identities,house:housing},
    prior:{head:'00b1e0ddb03db8917b5c221497e7ede307a07ace',fivePortCentresY:oldInput.transom.centresY,
      inputCorrespondence:Object.entries(old.source.inputs).map(([path,prior])=>({path,prior,current:blob(read(path)),same:prior===blob(read(path))})),
      completeRouteProved:old.completeRouteProved,oldHighStoppedReserve:old.alternateHigh.nearWallReserve,oldHighReach:old.alternateHigh.verticalReachFromExistingStage,
      oldHighFall:old.alternateHigh.containmentTrial,oldLowChaseOverlap:old.chase.sharedStageY},
    basis:{housing,protectedPlan,weatherFaceX:framed.frame.wallX[1],stageZ:[stage.deckZ,stage.completeTopZ],
      retainedTrunk:model.architecturalServices.eastWaterJoin.updatedFrontTrunk,door:{rawY:aperture.rawY,spring:door.spring,head:door.head},
      coldAxes:underSill.branches.map((b)=>b.bores[0].outer)},
    case:c,wetSettings:joinedWetSettings,accessSettings,utilities,access,aperture:{current:aperture,edit:revised,adverse,vertical,
      services:['dhw-hot','dhw-return','heating-flow','heating-return'],jacketOD,internalRawRadialAfterSetting:jacketOD.map(d=>(sleeve-d)/2-setting),
      exteriorPrimaryOD:mat.pipeInsulation.pipeBodiesAndInsulatedOD.heat32+2*(50-mat.pipeInsulation.selectedInternalRadialThickness),actualThermalTransition:null},
    completeGeometry:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false,storedInventory:null,actualReactions:null,
    holds:['site datum, plot, entry pressure and independent passive receiving','real supported wet/drained apparatus and complete product/tools','frost/thermal/material, external load/separation/support and complete containment','actual indoor rerouting and cut cold-tree connection, occupied and structure reconciliation']}
}

const result = await compileDetachedPavilion()
const text = JSON.stringify(result, null, 2)+'\n'
const svg = drawDetachedPavilion(result)
for (const [file,content] of [[local+'detached-pavilion-result.json',text],[local+'detached-pavilion.svg',svg]]) {
  if (process.argv.includes('--write')) writeFileSync(new URL(file,root),content)
  else if (process.argv.includes('--check')) assert.equal(read(file).toString(),content,`Stale ${file}`)
  else throw Error('Use --write or --check')
}
