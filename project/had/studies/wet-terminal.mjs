import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { bindPredecessor,bytes,gitBlob } from './wet-terminal-provenance.mjs'
import { readWetTerminalSource,compileApertureControls } from './wet-terminal-source.mjs'
import { wetTerminalFanSettings,compareWetTerminalFan } from './wet-terminal-fan.mjs'
import { compareWetTerminalCutover } from './wet-terminal-cutover.mjs'
import { wetTerminalRenewalSettings,compareWetTerminalRenewal } from './wet-terminal-renewal.mjs'
import { compareUtilityRemoval,tubeBoxGap } from './wet-terminal-assembly.mjs'
import { pathSeparation } from './service-interface-geometry.mjs'
import { drawWetTerminal,drawWetTerminalDetails } from './wet-terminal-drawing.mjs'

const local='project/had/studies/'
const root=new URL('../../../',import.meta.url)
const methods=['wet-terminal.mjs','wet-terminal-provenance.mjs','wet-terminal-predecessor.json','wet-terminal-source.mjs','wet-terminal-fan.mjs','wet-terminal-renewal.mjs','wet-terminal-assembly.mjs','wet-terminal-drawing.mjs','wet-terminal-cutover.mjs','wet-terminal-source.test.mjs','wet-terminal-fan.test.mjs','wet-terminal-renewal.test.mjs','wet-terminal-assembly.test.mjs','wet-terminal-joined.test.mjs','wet-terminal-cutover.test.mjs','service-interface-geometry.mjs']

export async function compileWetTerminal(){
  const {manifest,previous:p}=bindPredecessor()
  const s=readWetTerminalSource()
  const a=await compileApertureControls()
  assert.deepEqual(s.occupied,{id:p.acceptedOccupied.id,bindingDigest:p.acceptedOccupied.bindingDigest,identities:p.acceptedOccupied.identities})
  assert.deepEqual(a.current.projection.map(v=>v.y),s.apertureSettings.centresY)
  assert.deepEqual(a.current.rawY,s.geometry.opening.rawY)
  assert.equal(a.adverse.projection,null)
  const bound={...s,apertureSettings:{...s.apertureSettings,centresY:a.current.projection.map(v=>v.y),sleeveDiameter:a.current.projection[0].sleeveDiameter}}
  const f=compareWetTerminalFan(bound)
  const cutover=compareWetTerminalCutover(bound)
  const ni={...wetTerminalRenewalSettings,
    house:[0,0,s.geometry.shell,s.geometry.shell],stage:s.protectedPlan.utilityStage,stageFeet:s.geometry.stageFeetPlan,
    dock:s.protectedPlan.dock,receiver:s.protectedPlan.eastReceiver,heatPump:s.protectedPlan.heatPump,
    weatherFaceX:s.geometry.trialWeatherFaceX,foulStack:s.foulStack,
    walkwayRects:p.access.walkway.outerBands,dryRects:p.utilities.dry.runs.map(r=>r.envelope),
    terminal:{...wetTerminalRenewalSettings.terminal,centres:f.routeJoins.map(j=>j.riserXYMm),lowerStemLocalTop:wetTerminalFanSettings.lowerLocalTop},
    drains:s.framedBay.drainage,
    support:{...wetTerminalRenewalSettings.support,
      legEnds:[...f.lower.routes].sort((a,b)=>a.verticesMm[0][2]-b.verticesMm[0][2]).map(r=>({id:r.id,northY:r.verticesMm[0][1]+r.straightLengthMm})),
      jointsY:[...new Set([wetTerminalFanSettings.straightStartY,...f.lower.routes.map(r=>r.verticesMm[0][1]+r.straightLengthMm)])].sort((a,b)=>a-b)}}
  assert.equal(wetTerminalFanSettings.galleryX,ni.wetPath.at(-2)[0])
  assert(f.lower.routes.every(r=>JSON.stringify(r.verticesMm[0].slice(0,2))===JSON.stringify(ni.wetPath.at(-2))))
  assert(f.routeJoins.every(j=>j.sameTransition&&JSON.stringify(j.lowerDatumEndMm.slice(0,2))===JSON.stringify(j.houseDatumStartMm.slice(0,2))&&j.verticalStemLengthMm===null))
  assert.equal(f.lower.maxStraightLength,ni.wetPath.at(-1)[1]-ni.wetPath.at(-2)[1])
  assert.deepEqual(f.lower.routes.map(r=>r.verticesMm[0][2]).sort((x,y)=>x-y),[-1.5,-.5,.5,1.5].map(x=>x*ni.gallery.rowPitch))
  const n=compareWetTerminalRenewal(ni)
  assert.deepEqual(n.crossing.section.rows.map(r=>[r.id,r.relativePipeCentreZ]),[...f.lower.routes].sort((a,b)=>a.verticesMm[0][2]-b.verticesMm[0][2]).map(r=>[r.id,r.verticesMm[0][2]]))
  assert.deepEqual(n.renewal.perLeg.map(r=>[r.id,r.length]),[...f.lower.routes].sort((a,b)=>a.verticesMm[0][2]-b.verticesMm[0][2]).map(r=>[r.id,r.straightLengthMm]))
  const tubes=[...f.exterior.routes,...f.interior.routes].map((r,i)=>({id:r.id+(i<4?'/external':'/inside'),points:r.pointsMm,radius:r.radiusMm+r.sagittaMm}))
  const u=compareUtilityRemoval(s.wideCapture,tubes)
  const alternativeUtilityRemoval=compareUtilityRemoval(s.wideCapture,cutover.routes.map(r=>({id:r.id,points:r.pointsMm,radius:r.radiusMm+r.sagittaMm})))
  const retained=s.retained.paths.flatMap(o=>tubes.map(r=>({route:r.id,id:o.id,reserveMm:pathSeparation(r.points,o.pointsMm)-r.radius-o.radiusWithSupportsMm})))
  const fixedBoxes=s.retained.boxes.flatMap(o=>tubes.map(r=>({route:r.id,id:o.id,reserveMm:tubeBoxGap(r.points,o.boxMm,r.radius)})))
  const retainedMin=Math.min(...retained.map(r=>r.reserveMm),...fixedBoxes.map(r=>r.reserveMm))
  const standMin=Math.min(...tubes.map(r=>tubeBoxGap(r.points,u.stand,r.radius)))
  const receiptFor=(native)=>{
    const projection=native.projection===null?null:{ports:native.projection,rawY:native.rawY,
      rawSleeveEdgeMargins:native.sleeveMargins,cargoSurplus:native.cargoSurplus}
    const correspondsToFittedSource=JSON.stringify(native.rawY)===JSON.stringify(s.geometry.opening.rawY)
    // A surviving raw projection does NOT transplant the occupied frame or route
    // receipt to an edited nominal document.
    return {caseDigest:native.caseDigest,draftDigest:native.draftDigest,status:native.status,
      projection,correspondsToFittedSource,joinedFittedProjection:correspondsToFittedSource&&projection!==null?'CURRENT_CONDITIONAL_COMPARISON':null,
      physicalAcceptance:false}
  }
  const downstream={current:receiptFor(a.current),edit:receiptFor(a.edit),adverse:receiptFor(a.adverse)}
  assert.equal(downstream.edit.joinedFittedProjection,null)
  assert.equal(downstream.adverse.projection,null)
  assert.equal(u.physicalRemovalAccepted,false)
  assert.equal(f.completeRouteProved,false)
  assert.equal(n.completeRouteProved,false)
  const constraints={
    fourWetDuties:p.aperture.services,sourceTopology:p.utilities.topology,
    dryRoute:p.utilities.dry,walkway:p.access.walkway,
    houseColdEntryAxes:p.basis.coldAxes,actualSourcePressure:null,actualIndependentReceiving:null,
    actualConstructionDepth:null,actualFittedMaterialAndProduct:null,actualIndependentBearing:null}
  return {schema:'had-wet-terminal-result/1',units:'mm',scope:'Source-bound conditional comparison, no adopted service, structure or site',
    predecessor:manifest,methods:Object.fromEntries(methods.map(m=>[m,gitBlob(local+m)])),
    source:s,previous:{case:p.case,wetSettings:{cargo:p.wetSettings.cargo},access:{walkway:p.access.walkway},utilities:{dry:p.utilities.dry}},
    constraints,aperture:a,downstream,fan:f,cutover,alternativeUtilityRemoval,renewalInput:ni,renewal:n,utilityRemoval:u,
    independentRetainedCheck:{retained,fixedBoxes,minimumReserveMm:retainedMin,firstRestStandMinimumReserveMm:standMin,
      allComparedNewEnvelopesClear:retainedMin>0&&standMin>0,unmodelledManifoldFittingsAndSupports:null},
    completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false,
    unresolved:['real north terminal accessible positive capture and independent support/escape',
      'qualified header and installed fitting/seal/thermal transition with supported tool sweeps',
      'continuous gallery physical support, excavation/footings and crossed services, receiving and dry warning',
      'actual source pressure/flow, material, grade/flood, frost and stored inventory','fitted four-way manifold and actual retained cutover']}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await compileWetTerminal()
  for(const [name,content] of [
    ['wet-terminal-result.json',JSON.stringify(result,null,2)+'\n'],
    ['wet-terminal-plan.svg',drawWetTerminal(result)],['wet-terminal-sections.svg',drawWetTerminalDetails(result)]]) {
    const url=new URL(local+name,root)
    if(process.argv.includes('--write'))writeFileSync(url,content)
    else if(process.argv.includes('--check'))assert.equal(bytes(local+name).toString(),content,`Stale ${name}`)
    else throw Error('Use --write or --check')
  }
}
