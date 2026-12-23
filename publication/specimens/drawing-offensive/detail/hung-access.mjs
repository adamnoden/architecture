import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {prepareCurrentDesignCompile} from '../../../../compiler/reference-house/current-design/compile.js'
import {readEngineeringEditDocument} from '../../../../compiler/reference-house/current-design/engineering-edit.js'
import {sha256SemanticFingerprint} from '../../../../compiler/core/identity.js'
import {drawAccess} from './hung-access-plate.mjs'

const root=new URL('../../../../',import.meta.url)
const read=p=>readFileSync(new URL(p,root),'utf8')
const json=p=>JSON.parse(read(p))
const digest=p=>createHash('sha256').update(read(p)).digest('hex')
const edges=([x,y,w,h])=>[x,y,x+w,y+h]
const shifted=([x,y,x1,y1],dx,dy)=>[x+dx,y+dy,x1+dx,y1+dy]
const mid=(a,b)=>(a+b)/2
const id='GROUND/G-STUDY/room-kit/wall/south/0/0/0'
const box=b=>assert.ok(b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3])
// Positive on a separating axis, negative when both projections overlap.
const gap=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])

export async function readAccess(){
 const path='project/ccr/studies/working-house-comparison.json'
 const d=readEngineeringEditDocument(json(path))
 const {kit:k,roomAssembly:a}=await prepareCurrentDesignCompile(d.design).studyRoomKit(
  {schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit},d.stages.distributedFloor)
 const s=k.structuralConsequence,u=k.floor.structuralRenewal
 assert.equal(s.source.native.widthMm,200)
 assert.equal(u.contextDigest,s.digest)
 assert.equal(u.status,'computed-geometry-witnesses')
 const receipt=JSON.parse(readFileSync(new URL('./source-receipt.json',import.meta.url)))
 assert.equal(receipt.inputs[path],digest(path))
 const wall=a.walls.find(w=>w.id==='south')
 const piece=wall.pieces.find(p=>p.id===id)
 assert.deepEqual(piece,receipt.selectedFace)
 assert.equal(piece.family,'gravity-hung-cassette')
 const drawing=a.releaseDrawing,release=drawing.faces.find(f=>f.faceId===id)
 assert.equal(release.upperFaceId,id.replace('/0/0/0','/0/1/0'))
 const upper=wall.pieces.find(p=>p.id===release.upperFaceId)
 assert.equal(release.upperFaceGapMm,upper.faceBox[1]-piece.faceBox[3])
 assert.equal(drawing.retainedFinishDatumMm,s.source.finishDepthMm)
 assert.equal(wall.normal,1)
 const core=wall.fixedMm-drawing.retainedFinishDatumMm
 const xyz=([back,z,front,top])=>[piece.faceBox[0],core+back,z,piece.faceBox[2],core+front,top]
 const poses=[release.installedNormalZMm,release.liftedNormalZMm,release.drawnNormalZMm].map(xyz)
 const floor=json('project/ias/studies/workable-study-floor.json')
 assert.deepEqual(floor.study.bands,s.source.baseBands)
 assert.deepEqual(floor.study.occupied,s.source.baseOccupied)
 assert.deepEqual(u.dailyOccupied,k.occupied)
 const base=Object.fromEntries(s.source.baseOccupied),daily=Object.fromEntries(k.occupied)
 const {deskEastShiftMm,renewalPreparation:prep}=s.source.layoutDecision
 const desk=shifted(base['study-desk'],deskEastShiftMm,0)
 assert.deepEqual(desk,daily['study-desk'])
 assert.deepEqual(u.preparation.dailyDeskXYXYMm,desk)
 assert.deepEqual(u.preparation.conflictingPhaseIds,[])
 assert.deepEqual(u.furniture.conflictingPhaseIds,[])
 assert.ok(u.preparation.socketIsolatedAndUnplugged&&u.preparation.restorationUsesReverseSweeps&&u.furniture.reverseUsesSameSweeps)
 const west=shifted(desk,-prep.deskWestTranslationMm,0)
 assert.deepEqual(west,u.preparation.preparedDeskXYXYMm)
 const windowPath=u.furniture.turnReceiptPath
 assert.equal(windowPath,'project/mat/studies/study-coupled-window.json')
 assert.equal(digest(windowPath),u.furniture.turnReceiptSha256)
 const park={desk:shifted(west,0,prep.deskNorthParkingTranslationMm),chair:edges(json(windowPath).service.chairPark)}
 assert.deepEqual(park.desk,u.furniture.candidate.deskParkXYXYMm)
 assert.deepEqual(park.chair,u.furniture.candidate.chairParkXYXYMm)
 // The floor stage labelled occupied already follows the west translation.
 const stage=name=>u.boardPlanObstructions.find(p=>p.stage===name).obstacles
 assert.deepEqual(stage('occupied')['study-desk'].boxXYXYMm,west)
 const obstacles=stage('desk-and-chair-parked')
 for(const key of ['desk','chair'])assert.deepEqual(obstacles['study-'+key].boxXYXYMm,park[key])
 const fixed=Object.fromEntries(Object.entries(obstacles).filter(([name])=>!['study-chair','study-desk'].includes(name)).map(([name,v])=>[name,v.boxXYXYMm]).filter(([,b])=>k.bands.some(row=>gap(b,row)<=0)))
 const last=u.furniture.phases.at(-1)
 assert.equal(last.id,'return-to-closed-door')
 assert.equal(last.worker.radius,floor.release.workerRadiusMM)
 const {lowShoulderMm,reachMm}=json('project/ias/studies/lighting-component-references.json').circuitDesign.installation
 return {source:{document:digest(path),room:k.caseDigest,assembly:a.source.inputDigest,context:s.digest,
  preparation:u.requestDigest,chair:u.furniture.turnReceiptSha256},piece,release,core,finish:wall.fixedMm,poses,
  baseBands:s.source.baseBands,bands:k.bands,fixed,inlet:k.floor.installedInlet.components.map(v=>v.xyzxyzMm),
  daily:{desk,chair:daily['study-chair']},west,park,returnPoint:last.worker.points.at(-1),
  crew:{radius:last.worker.radius,setting:release.settingMm,shoulder:lowShoulderMm,reach:reachMm}}
}

// A separating cut is sufficient to disprove a continuous in-room approach.
// Absence of this cut is never evidence of a traversable route.
function crossing(bands,desk,chair,y0,y1,width){
 const low=Math.max(desk[1],chair[1],y0),high=Math.min(desk[3],chair[3],y1)
 if(high<=low)return null
 const y=mid(low,high)
 const row=bands.find(b=>b[1]<=y&&y<b[3])
 assert.ok(row)
 const [left,right]=[desk,chair].sort((a,b)=>a[0]-b[0])
 const gaps=[left[0]-row[0],right[0]-left[2],row[2]-right[2]]
 return {y,limits:[row[0],row[2]],gaps,largest:Math.max(...gaps),blocked:Math.max(...gaps)<width}
}

export function compareAccess(input,centreY=850){
 const {piece,poses,bands,crew,park,daily,fixed}=input
 assert.equal(piece.id,id)
 const {radius,setting,shoulder,reach}=crew
 assert.ok([radius,shoulder,reach].every(n=>Number.isFinite(n)&&n>0)&&Number.isFinite(setting)&&setting>=0&&Number.isFinite(centreY))
 for(const b of [...bands,...Object.values(daily),...Object.values(park),...Object.values(fixed)])box(b)
 const half=radius+setting,[x0,,z0,x1,,z1]=poses[0],x=mid(x0,x1)
 const body=[x-half,centreY-half,x+half,centreY+half]
 const swept=[x0,poses[0][1],z0,x1,poses[2][4],poses[2][5]]
 const sweepPlan=[x0,swept[1],x1,swept[4]]
 const bandsTouched=bands.filter(b=>body[1]<b[3]&&body[3]>b[1])
 const inRoom=bandsTouched.length>0&&body[1]>=bands[0][1]&&body[3]<=bands.at(-1)[3]&&
  bandsTouched.every(b=>body[0]>=b[0]&&body[2]<=b[2])
 const gaps=Object.entries({...fixed,...park}).map(([name,b])=>({name,axisGap:gap(body,b)})).sort((a,b)=>a.axisGap-b.axisGap)
 const inletPlanGap=Math.min(...input.inlet.map(([x,y,,r,t])=>gap(body,[x,y,r,t])))
 const [west,south,east,north]=daily.desk
 const minX=Math.min(...bands.map(b=>b[0]))+half,minY=bands[0][1]+half
 // Any nonintersecting axis-aligned square must be on at least one of four sides.
 // Even grant reach to the nearest point anywhere on the swept face.
 const limits={minX,minY,westMax:west-half,southMax:south-half,eastMin:east+half,northMin:north+half}
 const dailyExcluded=limits.westMax<minX&&limits.southMax<minY&&limits.eastMin-x1>reach&&limits.northMin-swept[4]>reach
 const distances=poses.map(p=>Math.hypot(centreY-p[4],shoulder-mid(p[2],p[5])))
 const cut=crossing(bands,park.desk,park.chair,centreY,input.returnPoint[1],2*half)
 const panelGap=gap(body,sweepPlan)
 const furnitureGap=layout=>Math.min(...Object.values(layout).map(b=>gap(sweepPlan,b)))
 const dailySweepGap=furnitureGap(daily),parkSweepGap=furnitureGap(park)
 const pointOnly=parkSweepGap>=0&&inletPlanGap>=0&&inRoom&&gaps[0].axisGap>=0&&panelGap>=0&&Math.max(...distances)<=reach
 const result={dailySweepGap,parkSweepGap,schema:'sw200-hung-face-access/1',input,body,swept,inletPlanGap,
  liftSweep:[x0,swept[1],z0,x1,poses[1][4],poses[1][5]],
  drawSweep:[x0,swept[1],poses[1][2],x1,swept[4],swept[5]],
  remainingUpperGap:input.release.upperFaceGapMm-(poses[1][5]-z1),limits,dailyExcluded,
  dailyLateral:east+half-x1,dailyNormal:north+half-swept[4],panelGap,distances,
  bodyGaps:gaps.filter(g=>g.axisGap<reach),pointOnly,cut,
  firstRest:null,grip:null,continuousSupport:null,accessProved:false,operationQualified:false}
 return {...result,digest:sha256SemanticFingerprint(result)}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const r=compareAccess(await readAccess())
 for(const [ext,content] of [['json',JSON.stringify(r,null,2)+'\n'],['svg',drawAccess(r)]]){
  const path=new URL('./hung-access.'+ext,import.meta.url)
  if(process.argv.includes('--write'))writeFileSync(path,content)
  else assert.equal(readFileSync(path,'utf8'),content,'Stale '+ext)
 }
 console.log(r.digest,r.dailyExcluded,r.pointOnly,r.cut)
}
