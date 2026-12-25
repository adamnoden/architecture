import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]||'.'), captures=resolve(process.argv[3]||'/tmp/ade-mixed-browser-independent'), out=resolve(process.argv[4]||'/tmp/ade-mixed-browser-cold')
mkdirSync(out,{recursive:true})
const imp=path=>import(pathToFileURL(resolve(root,path)).href)
const {applyDesignEdit,applyJoinedWallDesignEdit,beginDesignEdit,editBase,replayDesignEdit,loadDesignDraft,saveDesignDraft}=await imp('compiler/reference-house/current-design/edit.ts')
const {readGeorgianDesignSnapshot}=await imp('compiler/reference-house/current-design/georgian-source.ts')
const {lookupDesignWall}=await imp('compiler/reference-house/current-design/snapshot.ts')
const {compileCurrentDesignBundle,prepareCurrentDesignCompile}=await imp('compiler/reference-house/current-design/compile.ts')
const {inspectNominalGeometry}=await imp('compiler/reference-house/current-design/nominal-geometry.ts')
const {inspectHostedOpening}=await imp('compiler/reference-house/construction-bay/opening-inspection.ts')
const {renderDrawingSceneV2Svg}=await imp('compiler/publication-drawing-v2/svg.ts')
const {toSquareMetres}=await imp('compiler/units.ts')
const {regionUnionArea}=await imp('compiler/plan-slice/region-area.ts')
const {readMixedDraftSource}=await imp('project/ade/private-study/mixed-draft-source.ts')
const source=readMixedDraftSource(), accepted=readGeorgianDesignSnapshot()
const hash=x=>createHash('sha256').update(x).digest('hex'), bytes=JSON.stringify, jhash=x=>hash(bytes(x)), exact=(a,b,label)=>assert.equal(bytes(a),bytes(b),label)
exact(source.design,accepted,'trusted accepted source')
for(const [path,pin] of Object.entries(source.sourcePins))assert.equal(hash(readFileSync(resolve(root,path))),pin,path)
const read=path=>readFileSync(resolve(captures,path),'utf8'), write=(path,value)=>writeFileSync(resolve(out,path),value)
const tx=(state,operation)=>({schema:'current-design-edit/1',units:'mm',base:editBase(state),operations:[operation]})
const plantWidth=[{objectId:'GROUND/plant-replacement',field:'widthMm'}]
const joinedPlan=[{objectId:'GROUND/cloak-south',field:'from'},{objectId:'GROUND/cloak-south',field:'to'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/G-CLOAK',field:'boxes'}]
const consumers=[
 {id:'joined-plan',kind:'view',dependsOn:joinedPlan},
 {id:'cloak-opening-host-view',kind:'view',dependsOn:[{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/cloak-east',field:'to'},{objectId:'GROUND/cloak-door',field:'centreMm'},{objectId:'GROUND/cloak-door',field:'widthMm'}]},
 {id:'study-fitted',kind:'evidence',dependsOn:[{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-west',field:'from'}]},
 {id:'cloak-installation-evidence',kind:'evidence',dependsOn:[{objectId:'GROUND/G-CLOAK',field:'boxes'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/cloak-east',field:'from'}]},
 {id:'unrelated-upper',kind:'view',dependsOn:[{objectId:'FIRST/U-BED2',field:'boxes'}]},
 {id:'plant-opening-view',kind:'view',dependsOn:plantWidth},
 {id:'plant-pavilion-evidence',kind:'evidence',dependsOn:[...plantWidth,...joinedPlan]},
]
const applied=r=>{assert.equal(r.status,'applied',r.diagnostic?.message);return r}
function enact(state,cmd){
 if(cmd.kind==='resize-plant-opening')return applied(applyDesignEdit(state,tx(state,{kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm:cmd.widthMm}),consumers))
 assert.equal(cmd.kind,'move-joined-wall')
 return applied(applyJoinedWallDesignEdit(state,tx(state,{kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm:cmd.coordinateMm,incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK'],basisDesignJson:bytes(state.design)}),consumers))
}
const history=(state,direction)=>applied(replayDesignEdit(state,editBase(state),direction,consumers))
function replay(initial,timeline,cursor,phase) {
 assert.ok(Array.isArray(timeline)&&Number.isSafeInteger(cursor)&&cursor>=0&&cursor<=timeline.length)
 let state=initial,last
 for(const cmd of timeline){last=enact(state,cmd);state=last.state}
 const target=phase==='redo'?cursor-1:cursor
 while(state.undo.length>target){last=history(state,'undo');state=last.state}
 if(phase==='redo'){last=history(state,'redo');state=last.state}
 assert.equal(state.undo.length,cursor);assert.equal(state.redo.length,timeline.length-cursor)
 return {state,last}
}
const refs={
 opening:{bayId:'JOINED-CLOAK',level:'GROUND',hostWallId:'GROUND/cloak-east',openingId:'GROUND/cloak-door'},
 plantOpening:{bayId:'MIXED-PLANT',level:'GROUND',hostWallId:'GROUND/outer-east',openingId:'GROUND/plant-replacement'},
}
async function nativeSide(design) {
 const bundle=await compileCurrentDesignBundle(design)
 assert.equal(bundle.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 assert.deepEqual(bundle.plans.disciplineBindings,[])
 for(const held of [bundle.occupiedServices,bundle.selectedWaterEvent]) {
  assert.equal(held.status,'unavailable');assert.ok(held.diagnostics.some(d=>d.code==='DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
 }
 assert.equal(bundle.stairCorrespondence,null)
 const ground=bundle.plans.plans.GROUND,first=bundle.plans.plans.FIRST
 const groundSvg=renderDrawingSceneV2Svg(ground),firstSvg=renderDrawingSceneV2Svg(first)
 const nativeOpenings={}, receiptOpenings={}
 for(const [key,ref] of Object.entries(refs)){
  const opening=inspectHostedOpening(design,ref), record=design.storeys.GROUND.openings.find(o=>o.id===ref.openingId)
  assert.ok(record);assert.deepEqual(opening.sourceBindings,[])
  const host=key==='opening'?design.storeys.GROUND.partitions.find(w=>w.id===ref.hostWallId):lookupDesignWall(design,'GROUND',ref.hostWallId)
  assert.ok(host)
  receiptOpenings[key]={record,host,axisIntervalMm:opening.row.axisIntervalMm,widthMm:opening.row.widthMm}
  nativeOpenings[key]={row:opening.row,cutout:opening.model.cutout.rect,nodes:opening.model.plan.nodes}
 }
 const rooms=['GROUND/G-STUDY','GROUND/G-CLOAK'].map(id=>{
  const room=design.storeys.GROUND.rooms.find(r=>r.id===id);assert.ok(room)
  return {id:room.id,label:room.label,boxes:room.boxes,nominalAreaM2:toSquareMetres(regionUnionArea(room.boxes.map(({x,y,width,depth})=>({kind:'box2d',x,y,width,height:depth}))))}
 })
 return {bundle,groundSvg,firstSvg,nativeOpenings,receipt:{groundHash:jhash(ground),firstHash:jhash(first),groundSvgHash:hash(groundSvg),firstSvgHash:hash(firstSvg),rooms,...receiptOpenings}}
}
const phases=['initial','plant-only','mixed','reloaded','undo','redo','imported','wall-only','reverse-order-mixed']
const seen={}, summaries=[]
for(const phase of phases){
 const raw=read(phase+'.document.json'), receiptText=read(phase+'.receipt.json'), r=JSON.parse(receiptText)
 const loaded=loadDesignDraft(raw,'cold-loaded-'+phase)
 assert.equal(saveDesignDraft(loaded),raw);assert.equal(r.documentHash,hash(raw))
 assert.equal(r.schema,'ade-proposed-mixed-review/1');assert.equal(r.sourceRevision,source.sourceRevision);exact(r.sourcePins,source.sourcePins,phase+' source pins')
 assert.equal(loaded.design.source.id,r.candidateId);assert.equal(loaded.design.source.state,'candidate')
 const initial=beginDesignEdit(accepted,'cold-replay-'+phase,r.candidateId), direct=replay(initial,r.timeline,r.cursor,phase)
 assert.equal(saveDesignDraft(direct.state),raw,phase+' direct native journal')
 if(['plant-only','mixed','undo','redo','wall-only','reverse-order-mixed'].includes(phase)){
  assert.ok(direct.last)
  exact(r.effects,direct.last.effects,phase+' actual engine effects')
  exact(r.changes,[...new Map(direct.last.effects.map(e=>[e.input.objectId+':'+e.input.field,e.input])).values()],phase+' actual changed fields')
 } else {assert.deepEqual(r.effects,[]);assert.deepEqual(r.changes,[])}
 const [before,after]=await Promise.all([nativeSide(initial.design),nativeSide(loaded.design)])
 exact(r.initial,before.receipt,phase+' initial compiler receipts')
 exact(r.current,after.receipt,phase+' current compiler receipts')
 exact(r.nominalGeometry,inspectNominalGeometry(loaded.design),phase+' nominal diagnostics')
 assert.equal(before.receipt.firstHash,after.receipt.firstHash);assert.equal(before.firstSvg,after.firstSvg)
 exact(before.nativeOpenings.opening.row,after.nativeOpenings.opening.row,phase+' Cloak opening row')
 exact(before.nativeOpenings.opening.cutout,after.nativeOpenings.opening.cutout,phase+' Cloak cutout')
 assert.deepEqual(after.nativeOpenings.opening.row.axisIntervalMm,[1700,2500])
 assert.equal(after.nativeOpenings.opening.row.widthMm,800)
 const equal=(x,y)=>bytes(x)===bytes(y)
 exact(r.controls,{groundChanged:before.receipt.groundHash!==after.receipt.groundHash,firstUnchanged:true,openingRecordUnchanged:true,openingIntervalUnchanged:true,
  plantOpeningRecordChanged:!equal(before.receipt.plantOpening.record,after.receipt.plantOpening.record),plantHostUnchanged:equal(before.receipt.plantOpening.host,after.receipt.plantOpening.host),
  plantIntervalChanged:!equal(before.receipt.plantOpening.axisIntervalMm,after.receipt.plantOpening.axisIntervalMm)},phase+' control receipt')
 assert.equal(r.plantEvidence.computed,false);assert.equal(r.plantEvidence.state,'withheld');assert.equal(r.plantEvidence.projection,null)
 const y=loaded.design.storeys.GROUND.partitions.find(w=>w.id==='GROUND/cloak-south').from[1]
 if(y!==1200) assert.match(r.plantEvidence.reason,/Only the Plant door width may change/)
 else assert.match(r.plantEvidence.reason,/native comparison must be calculated afresh/)
 for(const domain of ['occupied-services','selected-water-event','stair-correspondence','study-fitted','cloak-installation-evidence']) assert.ok(r.holds.some(item=>item.domain===domain&&item.state==='withheld'))
 for(const [domain,coverage] of Object.entries(loaded.design.coverage)) assert.deepEqual(r.holds.find(item=>item.domain===domain),{domain,state:coverage.state,reason:coverage.reason})
 seen[phase]={raw,r,loaded,after}
 summaries.push({phase,documentHash:hash(raw),receiptHash:hash(receiptText),base:r.base,candidateId:r.candidateId,timeline:r.timeline,cursor:r.cursor,current:after.receipt,nominalGeometry:r.nominalGeometry,nativeOpenings:after.nativeOpenings,holds:{status:after.bundle.plans.status,disciplineBindings:after.bundle.plans.disciplineBindings,occupiedServices:after.bundle.occupiedServices,selectedWaterEvent:after.bundle.selectedWaterEvent,stairCorrespondence:after.bundle.stairCorrespondence},plantEvidence:r.plantEvidence})
 if(['initial','plant-only','mixed'].includes(phase))write(phase+'.GROUND.svg',after.groundSvg)
 if(phase==='mixed')write('mixed.FIRST.svg',after.firstSvg)
 console.log('COLD EXACT',phase,after.receipt.groundHash,after.receipt.firstHash)
}
for(const phase of ['reloaded','redo','imported']) assert.equal(seen[phase].raw,seen.mixed.raw)
assert.equal(seen.undo.raw,seen['plant-only'].raw)
assert.equal(seen.initial.r.candidateId,seen.mixed.r.candidateId)
assert.notEqual(seen.mixed.r.base.sessionId,seen.reloaded.r.base.sessionId)
assert.notEqual(seen.redo.r.base.sessionId,seen.imported.r.base.sessionId)
const reverse=seen['reverse-order-mixed'].loaded.design, mixed=seen.mixed.loaded.design
assert.notEqual(reverse.source.id,mixed.source.id)
exact({...reverse,source:mixed.source},mixed,'reverse order identical authored geometry (distinct candidate ID)')
const plant=seen['plant-only'].after, combined=seen.mixed.after, initial=seen.initial.after
assert.deepEqual(plant.nativeOpenings.plantOpening.row.axisIntervalMm,[4000,5200])
assert.equal(plant.nativeOpenings.plantOpening.row.widthMm,1200)
exact(plant.nativeOpenings.plantOpening.row,combined.nativeOpenings.plantOpening.row,'Plant row unchanged by joined wall')
exact(plant.nativeOpenings.plantOpening.cutout,combined.nativeOpenings.plantOpening.cutout,'Plant cutout unchanged by joined wall')
assert.notDeepEqual(initial.nativeOpenings.plantOpening.cutout,plant.nativeOpenings.plantOpening.cutout)
assert.deepEqual(combined.nativeOpenings.opening.nodes[0].point,{x:4800,y:1300})
const portableRaw=read('portable.json'),portable=JSON.parse(portableRaw)
assert.equal(portable.schema,'ade-mixed-nominal-draft/1')
assert.equal(portable.sourceRevision,source.sourceRevision);assert.equal(portable.sourceDesignJson,bytes(accepted))
const portableDirect=replay(beginDesignEdit(accepted,'cold-portable',portable.candidateId),portable.timeline,portable.cursor,'portable').state
assert.equal(saveDesignDraft(portableDirect),portable.document)
assert.equal(portable.document,seen.imported.raw)
assert.equal(saveDesignDraft(loadDesignDraft(portable.document,'portable-native-load')),portable.document)
console.log('Nominal cold parity and portable replay complete; actual Node-only Plant gate follows')
const compiler=prepareCurrentDesignCompile(accepted)
const plantCase=await compiler.readPlantPavilionCase(JSON.parse(seen['plant-only'].raw))
const positive=await compiler.plantPavilion(plantCase)
assert.equal(positive.status,'RAW_GEOMETRY_ONLY');assert.deepEqual(positive.rawY,[4000,5200]);assert.deepEqual(positive.sleeveMargins,[270,270]);assert.equal(positive.cargoSurplus,200)
assert.equal(positive.fittedClearance,null);assert.equal(positive.physicalAcceptance,false);assert.equal(positive.siteAcceptance,false)
const mixedCase=await compiler.readPlantPavilionCase(JSON.parse(seen.mixed.raw))
let refusal
try{await compiler.plantPavilion(mixedCase)}catch(error){refusal=error.message}
assert.equal(refusal,'Only the Plant door width may change')
const manifest={schema:'ade-mixed-cold-browser/1',sourceRevision:source.sourceRevision,sourcePins:source.sourcePins,phases:summaries,portableHash:hash(portableRaw),
 sameGeometryReverseOrder:true,exactMixedReloadRedoImport:true,exactUndoPlantOnly:true,plant:{positive,mixedRefusal:refusal,comment:'Native-only comparison; no browser Plant calculation claimed.'}}
const content=JSON.stringify(manifest,null,2)+'\n'
write('cold-manifest.json',content)
console.log('PASS exact browser/native',phases.length,'phases',hash(content),'Plant mixed refusal:',refusal)
