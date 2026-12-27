import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const root=resolve(process.argv[2]||'.'), out=resolve(process.argv[3]||'/tmp/ade-mixed-native-independent')
mkdirSync(out,{recursive:true})
const imp=path=>import(pathToFileURL(resolve(root,path)).href)
const {beginDesignEdit,applyDesignEdit,applyJoinedWallDesignEdit,editBase,replayDesignEdit,saveDesignDraft,loadDesignDraft}=await imp('compiler/reference-house/current-design/edit.ts')
const {readGeorgianDesignSnapshot}=await imp('compiler/reference-house/current-design/georgian-source.ts')
const {prepareCurrentDesignCompile,compileCurrentDesignBundle}=await imp('compiler/reference-house/current-design/compile.ts')
const {inspectHostedOpening}=await imp('compiler/reference-house/construction-bay/opening-inspection.ts')
const {renderDrawingSceneV2Svg}=await imp('compiler/publication-drawing-v2/svg.ts')
const {plantPavilionTicket,currentPlantPavilionOutput}=await imp('compiler/reference-house/current-design/plant-pavilion.ts')
const {resolveCurrentDesign}=await imp('compiler/reference-house/current-design/resolve.ts')
const {runRevisionAnalysis}=await imp('compiler/reference-house/current-design/revision-analysis.ts')
const accepted=readGeorgianDesignSnapshot(), candidate='SPECIMEN-ADE-MIXED-NATIVE-INDEPENDENT'
const baseline=session=>beginDesignEdit(accepted,session,candidate)
const tx=(state,operation)=>({schema:'current-design-edit/1',units:'mm',base:editBase(state),operations:[operation]})
const plant=widthMm=>({kind:'resize-opening',level:'GROUND',openingId:'GROUND/plant-replacement',hostWallId:'GROUND/outer-east',widthMm})
const joined=(state,coordinateMm)=>({kind:'move-joined-wall',level:'GROUND',wallId:'GROUND/cloak-south',coordinateMm,incidentWallIds:['GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'],adjacentRoomIds:['GROUND/G-STUDY','GROUND/G-CLOAK'],basisDesignJson:JSON.stringify(state.design)})
const hash=value=>createHash('sha256').update(value).digest('hex'), bytes=JSON.stringify, jhash=value=>hash(bytes(value))
const json=(a,b)=>assert.equal(bytes(a),bytes(b))
const save=state=>JSON.parse(saveDesignDraft(state))
const consumers=[
 {id:'joined-plan',kind:'view',dependsOn:[{objectId:'GROUND/cloak-south',field:'from'},{objectId:'GROUND/cloak-south',field:'to'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-east',field:'from'},{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/G-CLOAK',field:'boxes'}]},
 {id:'study-fitted',kind:'evidence',dependsOn:[{objectId:'GROUND/G-STUDY',field:'boxes'},{objectId:'GROUND/study-east',field:'to'},{objectId:'GROUND/cloak-west',field:'from'}]},
 {id:'cloak-installation-evidence',kind:'evidence',dependsOn:[{objectId:'GROUND/G-CLOAK',field:'boxes'},{objectId:'GROUND/cloak-west',field:'from'},{objectId:'GROUND/cloak-east',field:'from'}]},
 {id:'plant-nominal-opening-view',kind:'view',dependsOn:[{objectId:'GROUND/plant-replacement',field:'widthMm'}]},
 {id:'unrelated-upper',kind:'view',dependsOn:[{objectId:'FIRST/U-BED2',field:'boxes'}]},
]
const applied=result=>{assert.equal(result.status,'applied',result.diagnostic?.message);return result}
const p=(state,width=1200)=>applied(applyDesignEdit(state,tx(state,plant(width)),consumers))
const j=(state,y=1300)=>applied(applyJoinedWallDesignEdit(state,tx(state,joined(state,y)),consumers))
const history=(state,direction)=>applied(replayDesignEdit(state,editBase(state),direction,consumers))
const a=baseline('cold-plant-first'), b=baseline('cold-joined-first')
const p1=p(a), pj=j(p1.state), j1=j(b), jp=p(j1.state)
assert.equal(saveDesignDraft(pj.state),saveDesignDraft(jp.state))
assert.equal(pj.state.undo.length,2)
assert.equal(jp.state.undo.length,2)
assert.equal(pj.state.undo[0].changes.length,1)
assert.equal(pj.state.undo[1].changes.length,7)
assert.equal(jp.state.undo[0].changes.length,7)
assert.equal(jp.state.undo[1].changes.length,1)
assert.equal(saveDesignDraft(history(pj.state,'undo').state),saveDesignDraft(p1.state))
assert.equal(saveDesignDraft(history(jp.state,'undo').state),saveDesignDraft(j1.state))
assert.equal(saveDesignDraft(history(history(pj.state,'undo').state,'undo').state),saveDesignDraft(a))
assert.equal(saveDesignDraft(history(history(jp.state,'undo').state,'undo').state),saveDesignDraft(b))
for(const state of [pj.state,jp.state]) {
 assert.equal(saveDesignDraft(history(history(state,'undo').state,'redo').state),saveDesignDraft(state))
 const cold=loadDesignDraft(saveDesignDraft(state),'independent-reload')
 assert.equal(saveDesignDraft(cold),saveDesignDraft(state));assert.equal(cold.undo.length,0)
}
const joinedReq=tx(a,joined(a,1300))
const ordinary=applyDesignEdit(a,joinedReq,consumers)
assert.equal(ordinary.status,'rejected');assert.equal(ordinary.diagnostic.code,'unsupported-operation')
const batch={...tx(a,plant(1200)),operations:[plant(1200),joined(a,1300)]}
const batchOrdinary=applyDesignEdit(a,batch,consumers), batchPrivate=applyJoinedWallDesignEdit(a,batch,consumers)
assert.equal(batchOrdinary.status,'rejected');assert.equal(batchPrivate.status,'rejected')
assert.equal(batchOrdinary.state,a);assert.equal(batchPrivate.state,a)
const plantRequest=tx(a,plant(1200))
assert.equal(applyDesignEdit(pj.state,plantRequest,consumers).diagnostic.code,'stale-base')
assert.equal(applyJoinedWallDesignEdit(p1.state,joinedReq,consumers).diagnostic.code,'stale-base')
const badPlant=applyDesignEdit(pj.state,tx(pj.state,plant(0)),consumers)
const badJoined=applyJoinedWallDesignEdit(pj.state,tx(pj.state,joined(pj.state,1700)),consumers)
assert.equal(badPlant.status,'rejected');assert.equal(badJoined.status,'rejected')
assert.equal(badPlant.state,pj.state);assert.equal(badJoined.state,pj.state)
const openingRefs={
 plant:{bayId:'MIXED-PLANT',level:'GROUND',hostWallId:'GROUND/outer-east',openingId:'GROUND/plant-replacement'},
 cloak:{bayId:'JOINED-CLOAK',level:'GROUND',hostWallId:'GROUND/cloak-east',openingId:'GROUND/cloak-door'},
}
async function calc(state) {
 const bundle=await compileCurrentDesignBundle(state.design)
 assert.equal(bundle.plans.status,'CANDIDATE_NOMINAL_PLAN_ONLY')
 assert.deepEqual(bundle.plans.disciplineBindings,[])
 assert.equal(bundle.occupiedServices.status,'unavailable');assert.equal(bundle.selectedWaterEvent.status,'unavailable');assert.equal(bundle.stairCorrespondence,null)
 for(const domain of [bundle.occupiedServices,bundle.selectedWaterEvent]) assert.ok(domain.diagnostics.some(d=>d.code==='DOMAIN_REQUIRES_ACCEPTED_SOURCE'))
 const ground=bundle.plans.plans.GROUND,first=bundle.plans.plans.FIRST
 const groundSvg=renderDrawingSceneV2Svg(ground),firstSvg=renderDrawingSceneV2Svg(first)
 const openings=Object.fromEntries(Object.entries(openingRefs).map(([name,ref])=>[name,inspectHostedOpening(state.design,ref)]))
 const rooms=state.design.storeys.GROUND.rooms.filter(r=>['GROUND/G-STUDY','GROUND/G-CLOAK'].includes(r.id)).map(r=>({...r,areaMm2:r.boxes.reduce((sum,b)=>sum+b.width*b.depth,0)}))
 return {bundle,groundSvg,firstSvg,groundHash:jhash(ground),firstHash:jhash(first),groundSvgHash:hash(groundSvg),firstSvgHash:hash(firstSvg),openings,rooms,documentHash:hash(saveDesignDraft(state))}
}
const [before,plantOnly,joinedOnly,mixed,mixedReverse]=await Promise.all([a,p1.state,j1.state,pj.state,jp.state].map(calc))
json(mixed.bundle,mixedReverse.bundle)
assert.equal(mixed.groundSvg,mixedReverse.groundSvg)
assert.equal(before.firstHash,mixed.firstHash);assert.equal(before.firstSvg,mixed.firstSvg)
assert.notEqual(before.groundHash,plantOnly.groundHash);assert.notEqual(before.groundHash,joinedOnly.groundHash);assert.notEqual(plantOnly.groundHash,mixed.groundHash);assert.notEqual(joinedOnly.groundHash,mixed.groundHash)
json(before.openings.cloak.row,mixed.openings.cloak.row)
json(before.openings.cloak.model.cutout.rect,mixed.openings.cloak.model.cutout.rect)
assert.deepEqual(mixed.openings.cloak.model.plan.nodes[0].point,{x:4800,y:1300})
assert.deepEqual(mixed.openings.plant.row.axisIntervalMm,[4000,5200]);assert.equal(mixed.openings.plant.row.widthMm,1200)
json(plantOnly.openings.plant.row,mixed.openings.plant.row);json(plantOnly.openings.plant.model.cutout.rect,mixed.openings.plant.model.cutout.rect)
assert.notDeepEqual(before.openings.plant.model.cutout.rect,mixed.openings.plant.model.cutout.rect)
const A=a.design.storeys.GROUND,M=pj.state.design.storeys.GROUND
for(const wall of A.partitions.filter(w=>!['GROUND/cloak-south','GROUND/cloak-west','GROUND/study-east','GROUND/cloak-east'].includes(w.id))) json(wall,M.partitions.find(w=>w.id===wall.id))
for(const room of A.rooms.filter(r=>!['GROUND/G-STUDY','GROUND/G-CLOAK'].includes(r.id))) json(room,M.rooms.find(r=>r.id===room.id))
for(const opening of A.openings.filter(o=>o.id!=='GROUND/plant-replacement')) json(opening,M.openings.find(o=>o.id===opening.id))
for(const key of ['partitions','rooms','openings']) json(A[key].map(o=>o.id),M[key].map(o=>o.id))
json(a.design.storeys.FIRST,pj.state.design.storeys.FIRST);json(a.design.coverage,pj.state.design.coverage);json(a.design.assemblies,pj.state.design.assemblies)
const study=side=>side.rooms.find(r=>r.id==='GROUND/G-STUDY').areaMm2,cloak=side=>side.rooms.find(r=>r.id==='GROUND/G-CLOAK').areaMm2
assert.equal(study(mixed)-study(before),140000);assert.equal(cloak(mixed)-cloak(before),-140000)
const compiler=prepareCurrentDesignCompile(accepted)
const author=state=>compiler.readPlantPavilionCase(save(state))
const compare=async(state)=>compiler.plantPavilion(await author(state))
const orig=await compare(a), active=await author(p1.state), positive=await compiler.plantPavilion(active)
assert.equal(orig.status,'RAW_GEOMETRY_ONLY');assert.deepEqual(orig.rawY,[3900,5300])
assert.equal(positive.status,'RAW_GEOMETRY_ONLY');assert.deepEqual(positive.rawY,[4000,5200])
assert.deepEqual(positive.centreMargins,[325,325]);assert.deepEqual(positive.sleeveMargins,[270,270]);assert.equal(positive.cargoSurplus,200);assert.equal(positive.siblingMargin,30)
assert.equal(positive.fittedClearance,null);assert.equal(positive.physicalAcceptance,false);assert.equal(positive.siteAcceptance,false)
const adverse=await compare(p(a,600).state)
assert.equal(adverse.status,'WITHHELD');assert.equal(adverse.projection,null);assert.deepEqual(adverse.sleeveMargins,[-30,-30]);assert.equal(adverse.cargoSurplus,-400)
const refused=[]
for(const [label,state] of [['plant-then-joined',pj.state],['joined-then-plant',jp.state],['joined-only',j1.state],['cold-mixed',loadDesignDraft(saveDesignDraft(pj.state),'cold-mixed')]]) {
 let refusal
 const mixedCase=await author(state)
 try {await compiler.plantPavilion(mixedCase)} catch(error) {refusal=error.message}
 assert.equal(refusal,'Only the Plant door width may change')
 refused.push({label,refusal})
}
await assert.rejects(prepareCurrentDesignCompile(pj.state.design).readPlantPavilionCase(save(pj.state)),/Plant comparison requires the accepted design/)
json(await compare(history(pj.state,'undo').state),positive)
await assert.rejects(compare(history(jp.state,'undo').state),/Only the Plant door width may change/)
json(await compare(history(history(jp.state,'undo').state,'undo').state),orig)
const signal=new AbortController().signal
const resolved=resolveCurrentDesign(accepted)
const genuine=await runRevisionAnalysis(p1.state,plantPavilionTicket(p1.state,active),signal,()=>positive)
assert.deepEqual(currentPlantPavilionOutput(resolved,p1.state,active,genuine),positive)
assert.equal(currentPlantPavilionOutput(resolved,pj.state,active,genuine),undefined)
const mixedCase=await author(pj.state)
const freshTransport=await runRevisionAnalysis(pj.state,plantPavilionTicket(pj.state,mixedCase),signal,()=>positive)
assert.equal(currentPlantPavilionOutput(resolved,pj.state,mixedCase,freshTransport),undefined)
const coldMixed=await calc(loadDesignDraft(saveDesignDraft(pj.state),'cold-check'))
json(coldMixed.bundle,mixed.bundle)
const summarize=side=>({documentHash:side.documentHash,groundHash:side.groundHash,firstHash:side.firstHash,groundSvgHash:side.groundSvgHash,firstSvgHash:side.firstSvgHash,rooms:side.rooms,
 openings:Object.fromEntries(Object.entries(side.openings).map(([name,result])=>[name,{row:result.row,hostNodes:result.model.plan.nodes,cutout:result.model.cutout.rect}])),
 holds:{status:side.bundle.plans.status,disciplineBindings:side.bundle.plans.disciplineBindings,occupiedServices:side.bundle.occupiedServices,selectedWaterEvent:side.bundle.selectedWaterEvent,stairCorrespondence:side.bundle.stairCorrespondence}})
const manifest={schema:'ade-mixed-native-independent/1',sourceFiles:Object.fromEntries(['edit.ts','plant-pavilion.ts','compile.ts','resolve.ts'].map(file=>[file,hash(readFileSync(resolve(root,'compiler/reference-house/current-design',file)))])),
 sameFinalAuthoredBytesBothOrders:true,atomicCombinedRejected:[batchOrdinary.diagnostic,batchPrivate.diagnostic],ordinaryJoinedRejected:ordinary.diagnostic,
 before:summarize(before), plantOnly:summarize(plantOnly),joinedOnly:summarize(joinedOnly),mixed:summarize(mixed),coldSameBundle:true,plant:{orig,positive,adverse,refused,oldReplyWithdrawn:true,relabeledReplyWithdrawn:true},
 effects:{plant:p1.effects,joined:pj.effects}, adverseGeometry:[badPlant.diagnostic,badJoined.diagnostic]}
for(const [label,side] of [['initial',before],['mixed',mixed],['plant-only',plantOnly]]) writeFileSync(resolve(out,label+'.GROUND.svg'),side.groundSvg)
writeFileSync(resolve(out,'mixed.FIRST.svg'),mixed.firstSvg)
writeFileSync(resolve(out,'mixed.document.json'),saveDesignDraft(pj.state))
writeFileSync(resolve(out,'native-manifest.json'),JSON.stringify(manifest,null,2)+'\n')
console.log(JSON.stringify({sameFinalAuthoredBytesBothOrders:true,ground:{before:before.groundHash,plantOnly:plantOnly.groundHash,joinedOnly:joinedOnly.groundHash,mixed:mixed.groundHash},first:mixed.firstHash,plant:{positive:{rawY:positive.rawY,sleeveMargins:positive.sleeveMargins,cargoSurplus:positive.cargoSurplus,status:positive.status},adverse:{rawY:adverse.rawY,sleeveMargins:adverse.sleeveMargins,cargoSurplus:adverse.cargoSurplus,status:adverse.status},refused},rooms:[study(before),study(mixed),cloak(before),cloak(mixed)],coldSameBundle:true,oldReplyWithdrawn:true,manifestHash:hash(JSON.stringify(manifest,null,2)+'\n')},null,2))
