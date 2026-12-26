// Read-only adapter to the accepted nominal and separately selected occupied
// sources. This is not a new compiler and does not adopt a compared route.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { sha256SemanticFingerprint } from '../../../compiler/core/identity.js'
import { prepareCurrentDesignCompile } from '../../../compiler/reference-house/current-design/compile.js'
import { readGeorgianDesignSnapshot } from '../../../compiler/reference-house/current-design/georgian-source.js'
import { resolveCurrentDesign } from '../../../compiler/reference-house/current-design/resolve.js'
import { readBoundOccupiedServices } from '../../../compiler/reference-house/current-design/occupied-services.js'
import { applyDesignEdit, beginDesignEdit, editBase, saveDesignDraft } from '../../../compiler/reference-house/current-design/edit.js'
import { currentPlantPavilionOutput, plantPavilionTicket } from '../../../compiler/reference-house/current-design/plant-pavilion.js'
import { runRevisionAnalysis } from '../../../compiler/reference-house/current-design/revision-analysis.js'

const root = new URL('../../../', import.meta.url)
const read = path => readFileSync(new URL(path, root))
const blob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const paths = {
  occupied:'project/had/studies/current-house-services.json',
  selectedHouse:'project/had/studies/water-replan.json',
  wide:'project/had/studies/utility-wide-capture.json',
  material:'project/mat/studies/whole-house-service-baseline.json',
  frame:'project/had/studies/inlet-framed-bay.json',
  aperture:'project/ccr/studies/plant-pavilion-v1.json',
  ground:'project/str/studies/ground-interfaces.json',
  interface:'project/str/studies/reconciled-house-interface.json',
  predecessor:'project/had/studies/detached-pavilion-result.json',
  predecessorCase:'project/had/studies/detached-pavilion-case.json',
  pressure:'project/had/studies/inlet-source-envelope.results.json',
  dock:'project/mat/studies/plant-threshold.json',
  receiver:'project/rwt/studies/selected-receiving-interface.json',
}
const openingId='GROUND/plant-replacement',hostWallId='GROUND/outer-east'
const validBox=box=>Array.isArray(box)&&box.length===6&&box.every(Number.isFinite)&&box.slice(3).every(v=>v>0)
const validPath=points=>Array.isArray(points)&&points.length>1&&points.every(p=>p.length===3&&p.every(Number.isFinite))
const one=(values,id)=> {
  const entries=values.filter(x=>x.id===id)
  assert.equal(entries.length,1,`Missing/duplicate ${id}`)
  return entries[0]
}

export function readWetTerminalSource(){
  const design=readGeorgianDesignSnapshot(), resolved=resolveCurrentDesign(design)
  const {house,binding}=readBoundOccupiedServices(resolved),model=house.model,services=model.architecturalServices
  assert.equal(house.id,'HAD-SERVICES-02')
  assert.equal(model.shell,12000)
  const sources={},data={}
  for(const [name,path] of Object.entries(paths)){
    const bytes=read(path),hash=blob(bytes)
    const bound=resolved.disciplineBindings.filter(b=>Object.hasOwn(b.identities,path))
    for(const b of bound)assert.equal(b.identities[path],hash,`Stale ${b.id}: ${path}`)
    sources[name]={path,blob:hash,bindings:bound.map(b=>b.id)}
    data[name]=JSON.parse(bytes.toString())
  }
  assert(sources.wide.bindings.includes('had-fixed-inlet-arrangement'))
  assert(sources.occupied.bindings.includes('had-occupied-services'))
  assert(sources.ground.bindings.includes('had-selected-water'))
  const wide=data.wide,fan=one(services.fanAccess,'utility'),join=services.eastWaterJoin
  const opening=one(model.archOpeningRegister.GROUND,'plant-replacement')
  const northWindow=one(model.archOpeningRegister.GROUND,'east-outdoor-water-portal')
  const utilityWindow=one(model.archOpeningRegister.GROUND,'east-window-0')
  const nominalOpening=one(design.storeys.GROUND.openings,openingId)
  assert.equal(nominalOpening.hostWallId,hostWallId)
  assert.equal(nominalOpening.centreMm,opening.centre)
  assert.equal(nominalOpening.widthMm,opening.width)
  const rawY=[opening.centre-opening.width/2,opening.centre+opening.width/2]
  assert.deepEqual(rawY,join.replacementDoor.rawY)
  const stage=utilityWindow.serviceHead.renewal.stage
  const wallX=[model.shell-model.envelope,model.shell]
  const trialWeatherFaceX=data.frame.frame.wallX[1]
  const stageBox=[model.shell+stage.outwardNormalMM[0],stage.alongMM[0],0,
    stage.outwardNormalMM[1]-stage.outwardNormalMM[0],stage.alongMM[1]-stage.alongMM[0],stage.completeTopZ]
  const stageFeetPlan=stage.feet.map(([along,outward,alongWidth,outwardWidth])=>
    [model.shell+outward,along,outwardWidth,alongWidth])
  const boxes=[
    {id:'actual-utility-fan-pod',boxMm:[...fan.podPlan.slice(0,2),fan.podZ[0],...fan.podPlan.slice(2),fan.podZ[1]-fan.podZ[0]]},
    {id:'actual-hot-H0-body',boxMm:wide.hot.body},
    ...wide.stages.map(v=>({id:`complete620mm-head-sweep/${v.stage}`,boxMm:v.box})),
  ]
  const retainedPaths=[
    {id:'actual-utility-fan-duct-with20mm-supports',pointsMm:fan.path,radiusWithSupportsMm:fan.selectedRoute.maximumCollarOD/2+20},
    {id:'actual-utility-fan-condensate',pointsMm:fan.ceilingTrapDrainPort.path,radiusWithSupportsMm:fan.ceilingTrapDrainPort.maximumDrainOD/2},
    {id:'actual-retained-hot-backbone',pointsMm:wide.hot.backbone,radiusWithSupportsMm:37},
    {id:'actual-retained-hot-terminal',pointsMm:wide.hot.terminal,radiusWithSupportsMm:25},
  ]
  assert.deepEqual(wide.package.slice(3),[620,610,700])
  assert.equal(wide.stages.length,3)
  for(const {boxMm} of boxes)assert(validBox(boxMm))
  for(const p of retainedPaths)assert(validPath(p.pointsMm)&&Number.isFinite(p.radiusWithSupportsMm)&&p.radiusWithSupportsMm>0)
  // Local solid pier strips up to the actual spring; above the spring the
  // curved rough arch and its reserved ring remain explicit, not a fictitious
  // rectangular opening. Existing STR capacity is deliberately not granted.
  const belowSpringPiers=[
    {id:'east-pier-south-of-plant-opening',boxMm:[wallX[0],utilityWindow.centre+utilityWindow.width/2,0,wallX[1]-wallX[0],
      rawY[0]-(utilityWindow.centre+utilityWindow.width/2),opening.spring]},
    {id:'east-pier-north-of-plant-opening',boxMm:[wallX[0],rawY[1],0,wallX[1]-wallX[0],
      northWindow.centre-northWindow.width/2-rawY[1],opening.spring]},
  ]
  assert(belowSpringPiers.every(o=>validBox(o.boxMm)))
  const predecessor=data.predecessor
  assert.equal(predecessor.completeGeometry,false)
  assert.equal(predecessor.utilities.wet.fan.actualFanDown,false)
  assert.equal(predecessor.acceptedOccupied.bindingDigest,binding.digest)
  assert.deepEqual(predecessor.acceptedOccupied.identities,binding.identities)
  assert.deepEqual(predecessor.aperture.current.rawY,rawY)
  const predecessorSourceAccount=Object.values(predecessor.sources).map(({path,blob:expected})=>{
    const current=blob(read(path))
    assert.equal(current,expected,`Stale predecessor scope: ${path}`)
    return {path,blob:current}
  })
  const envelopeBinding=one(resolved.disciplineBindings,'had-fixed-inlet-arrangement')
  const fittedSourceAccount=Object.entries({...data.pressure.source.inputs,...data.pressure.source.methods}).map(([path,expected])=>{
    const current=blob(read(path))
    assert.equal(current,expected,`Stale fitted frame / door receipt: ${path}`)
    assert.equal(envelopeBinding.identities[path],expected,`Fitted frame / door source not bound: ${path}`)
    return {path,blob:current}
  })
  assert.equal(data.pressure.source.planDigest,sha256SemanticFingerprint(design),'Fitted receipt nominal source changed')
  assert.equal(data.pressure.source.bindingDigest,sha256SemanticFingerprint({inputs:data.pressure.source.inputs,
    methods:data.pressure.source.methods,occupiedDigest:binding.digest}),'Fitted receipt binding changed')
  const {actualFittedFrame:fittedFrame,fittedDoor}=data.pressure.splitPlantRoom.comparison
  assert.deepEqual(fittedFrame.resolvedInput.rawOpeningYMm,rawY)
  assert.equal(fittedFrame.resolvedInput.rawSpringMm,opening.spring)
  assert.equal(fittedFrame.resolvedInput.rawHeadMm,opening.head)
  assert.equal(fittedFrame.resolvedInput.wallInnerXMm,wallX[0])
  assert.equal(fittedFrame.resolvedInput.wallOuterXMm,trialWeatherFaceX)
  assert.equal(fittedDoor.fittedFrameId,fittedFrame.id)
  const [x0,x1,y0,y1]=data.dock.dock.plan
  const protectedPlan={dock:[x0,y0,x1-x0,y1-y0],heatPump:data.material.heat.outdoorStation.reservedClearSite,
    eastReceiver:data.receiver.east.receiverBounds,eastSpill:data.receiver.east.blockedOutletSpill.requiredContinuation,
    utilityStage:[stageBox[0],stageBox[1],stageBox[3],stageBox[4]]}
  assert.deepEqual(protectedPlan,predecessor.basis.protectedPlan)
  return {
    schema:'had-wet-terminal-source/1',units:'mm',datum:'selected house southwest / local occupied ground FFL',
    sources,occupied:{id:house.id,bindingDigest:binding.digest,identities:binding.identities},
    geometry:{shell:model.shell,wallX,trialWeatherFaceX, opening:{...opening,rawY},nominalOpening,
      requiredDoorHeight:join.replacementDoor.requiredClearHeight,stage,stageBox,stageFeetPlan,
      firstRCUnderside:model.sections.firstFloorRC.bottom,firstRC:model.sections.firstFloorRC,
      groundFloorRC:model.sections.groundFloorRC,groundWalls:model.groundWalls,
      retainedTrunk:join.updatedFrontTrunk,outerServiceArch:model.outerServiceArch,
      plantReferenceDoor:model.plantReferenceDoor,belowSpringPiers,
      plantArch:{rawY,spring:opening.spring,head:opening.head,radialRing:opening.radialRingTrial??null,
        scope:'Actual rough aperture only. Preserve arch and ring; no concrete/masonry penetration or bearing credit.'},
      eastWindow:{id:utilityWindow.id,alongY:[utilityWindow.centre-utilityWindow.width/2,utilityWindow.centre+utilityWindow.width/2],head:utilityWindow.serviceHead}},
    wideCapture: {...wide,scope:'Exact wider complete package comparison, not adopted installed kit. Initial lift and fitted commercial package are held.'},
    retained:{boxes,paths:retainedPaths,fan,hot:wide.hot,utility:services.utility,plant:services.plant,emitters:services.emitters},
    material:{pipeInsulation:data.material.pipeInsulation,scope:'Retained MAT reference sizes; actual product and thermal transfer held.'},
    fittedFrame,fittedDoor,fittedSourceAccount,fittedScope:'Exact indoor split-Plant comparison, not adopted installed frame. Check new arrangement against it without crediting its local operation as site or structural acceptance.',
    protectedPlan,foulStack:data.dock.dock.foulStack,eastFoulExit:data.material.eastFoulExit,dock:data.dock,
    framedBay:{frame:data.frame.frame,drainage:data.frame.drainage,closure:data.frame.closure,
      scope:'Existing framed-bay reservation, not installed source/drainage or accepted structural support.'},
    sourcePressureComparison:{settings:data.pressure.settings,bound:data.pressure.bound,branches:data.pressure.branches,
      scope:'Existing bounded pressure comparison only; actual pressure, source datum, receiving and installed performance remain unproved.'},
    predecessor:{source: sources.predecessor,sourceAccount:predecessorSourceAccount,case:data.predecessorCase,fan:predecessor.utilities.wet.fan,
      terminalRuns:predecessor.utilities.wet.terminalRuns,wetSettings:predecessor.wetSettings,
      physicalAcceptance:predecessor.physicalAcceptance,completeGeometry:predecessor.completeGeometry},
    apertureSettings:data.aperture,
    physicalAcceptance:false,siteAcceptance:false,
  }
}

const consumers=[
  {id:'wet-terminal-projection',kind:'view',dependsOn:[{objectId:openingId,field:'widthMm'}]},
  {id:'wet-terminal-receipt',kind:'evidence',dependsOn:[{objectId:openingId,field:'widthMm'}]},
]
function resize(state,widthMm){
  const edit=applyDesignEdit(state,{schema:'current-design-edit/1',units:'mm',base:editBase(state),
    operations:[{kind:'resize-opening',level:'GROUND',openingId,hostWallId,widthMm}]},consumers)
  assert.equal(edit.status,'applied')
  assert.deepEqual(edit.effects.map(e=>[e.consumerId,e.action]),[['wet-terminal-projection','recompute'],['wet-terminal-receipt','stale']])
  return edit
}

export async function compileAperture(widthMm=1400){
  const design=readGeorgianDesignSnapshot(),engine=prepareCurrentDesignCompile(design)
  let state=beginDesignEdit(design,'wet-terminal-aperture','SPECIMEN-HAD-WET-TERMINAL')
  const nominalWidth=one(design.storeys.GROUND.openings,openingId).widthMm
  if(widthMm!==nominalWidth)state=resize(state,widthMm).state
  return engine.plantPavilion(await engine.readPlantPavilionCase(JSON.parse(saveDesignDraft(state))))
}

// Authentic old and substituted receipts are withdrawn by the native revision
// and output guards, not by a parallel JavaScript clearance calculation.
export async function compileApertureControls(){
  const design=readGeorgianDesignSnapshot(),engine=prepareCurrentDesignCompile(design),resolved=resolveCurrentDesign(design)
  const initial=beginDesignEdit(design,'wet-terminal-aperture-control','SPECIMEN-HAD-WET-TERMINAL-CONTROL')
  const run=async(state)=>{
    const active=await engine.readPlantPavilionCase(JSON.parse(saveDesignDraft(state)))
    const ticket=plantPavilionTicket(state,active)
    const reply=await runRevisionAnalysis(state,ticket,new AbortController().signal,()=>engine.plantPavilion(active))
    const output=currentPlantPavilionOutput(resolved,state,active,reply)
    assert(output,'Native aperture output was not admitted')
    return {active,ticket,reply,output}
  }
  const current=await run(initial)
  const edit=resize(initial,1200),revised=await run(edit.state)
  const adverseEdit=resize(edit.state,600),adverse=await run(adverseEdit.state)
  const staleWithdrawn=currentPlantPavilionOutput(resolved,edit.state,current.active,current.reply)===undefined
  const adverseStaleWithdrawn=currentPlantPavilionOutput(resolved,adverseEdit.state,revised.active,revised.reply)===undefined
  const mismatchedReply=await runRevisionAnalysis(adverseEdit.state,adverse.ticket,new AbortController().signal,()=>revised.output)
  const substitutedWithdrawn=currentPlantPavilionOutput(resolved,adverseEdit.state,adverse.active,mismatchedReply)===undefined
  assert(staleWithdrawn&&adverseStaleWithdrawn&&substitutedWithdrawn)
  assert.deepEqual(current.output.sources,revised.output.sources)
  assert.deepEqual(current.output.sources,adverse.output.sources)
  assert.equal(adverse.output.projection,null)
  return {current:current.output,edit:revised.output,adverse:adverse.output,
    staleWithdrawn,adverseStaleWithdrawn,substitutedWithdrawn,editEffects:edit.effects.map(e=>({id:e.consumerId,action:e.action})),
    nativeSourceReceiptsUnchanged:true,fittedClearance:null,physicalAcceptance:false,siteAcceptance:false}
}
