import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileEngineeringDocument} from '../../../../compiler/reference-house/current-design/engineering-document.js';
import {stableJsonStringify} from '../../../../compiler/core/identity.js';
const sourcePath=new URL('../../../../project/ccr/studies/working-house-comparison.json',import.meta.url);
const saved=JSON.parse(readFileSync(sourcePath,'utf8'));
const digest=x=>createHash('sha256').update(stableJsonStringify(x)).digest('hex');
const rows=[];
// Intentionally sequential: the same saved SW200 design, bindings, distributed-floor
// choice and Study stage form a scoped versioned document. The five unrelated
// saved stages are not requested. There is no alternate study engine.
for(const liftMm of [10,12,16]){
 console.log(`Starting scoped occupied SW200 saved-document replay: ${liftMm} mm lift`);
 const document=structuredClone(saved);document.stages={distributedFloor:document.stages.distributedFloor,studyRoomKit:document.stages.studyRoomKit};document.stages.studyRoomKit.wallReleaseMm=liftMm;
 const compiled=await compileEngineeringDocument(document);
 const study=compiled.engineering.studyRoomKit;
 assert(study,'The same saved document must produce the requested Study stage');
 const a=study.roomAssembly;
 const stock=a.walls.map(w=>({id:w.id,reserves:w.reserves,trims:w.trims,pieces:w.pieces.map(p=>({id:p.id,faceBox:p.faceBox,movingKg:p.movingKg}))}));
 rows.push({liftMm,documentDigest:digest(document),sourceFileSha256:createHash('sha256').update(readFileSync(sourcePath)).digest('hex'),
  assemblyInputDigest:a.source.inputDigest,state:a.state,releaseReserveMm:a.releaseReserveMm,
  selectedFace:a.walls.find(w=>w.id==='south').pieces.find(p=>p.id.endsWith('/south/0/0/0')),
  releaseDrawing:a.releaseDrawing?{normalLayers:a.releaseDrawing.normalLayers,selectedFace:a.releaseDrawing.faces.find(p=>p.faceId.endsWith('/south/0/0/0'))}:null,
  assemblySvgPresent:study.roomAssemblySvg!==null,diagnostics:a.diagnostics,planDigest:digest(study.plan),stockDigest:digest(stock),
  manifest:compiled.manifest.map(({stage,resultDigest})=>({stage,resultDigest}))});
 console.log(`Completed ${liftMm} mm: ${a.state}; reserve ${a.releaseReserveMm}; drawing ${a.releaseDrawing?'present':'withheld'}`);
}
assert.deepEqual(rows.map(r=>r.releaseReserveMm),[5,3,-1]);
assert.deepEqual(rows.map(r=>r.stockDigest),Array(3).fill(rows[0].stockDigest));
assert.deepEqual(rows.map(r=>r.planDigest),Array(3).fill(rows[0].planDigest));
assert(rows[0].releaseDrawing&&rows[1].releaseDrawing);
assert.equal(rows[1].releaseDrawing.selectedFace.liftedNormalZMm[1]-rows[0].releaseDrawing.selectedFace.liftedNormalZMm[1],2);
assert.equal(rows[2].releaseDrawing,null);assert.equal(rows[2].assemblySvgPresent,false);
assert(rows[2].diagnostics.some(d=>d.code==='IAS_ROOM_KIT_INDEPENDENT_RELEASE_POCKET_EXCEEDED'));
for(const row of rows.slice(1))for(const prior of rows[0].manifest.filter(m=>!['studyRoomKit','studyLighting'].includes(m.stage)))assert.equal(row.manifest.find(m=>m.stage===prior.stage)?.resultDigest,prior.resultDigest,`Unrelated ${prior.stage} changed`);
const result={schema:'drawing-offensive-sw200-release-replay/1',basis:'same saved SW200 design, bindings and exact distributedFloor/Study choices; two requested stages, five unrelated stages not requested',cases:rows};
const path=new URL('./sw200-replays.json',import.meta.url),data=JSON.stringify(result,null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),data);else writeFileSync(path,data);
console.log('PASS: source-derived envelopes change, independent stock/plan/stages stay unchanged, excessive lift withholds the drawing.');
