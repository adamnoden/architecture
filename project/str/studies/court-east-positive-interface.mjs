import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readCollectorSource,collectorSourceIdentity,compareCollector} from './court-east-collector.mjs'

// A local source-derived STR/MAT interface reservation only. A rectangular
// bounding accommodation for the connected steel is not a tested seal.
const here=new URL('.',import.meta.url),matPath='../../mat/studies/ordinary-eave-joined.json'
const read=n=>JSON.parse(readFileSync(new URL(n,here),'utf8'))
const normalize=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(normalize):Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalize(x[k])]))
const digest=x=>createHash('sha256').update(JSON.stringify(normalize(x))).digest('hex')
const blob=x=>createHash('sha1').update('blob '+x.length+'\0').update(x).digest('hex')
const overlap=(a,b)=>[Math.min(a[2],b[2])-Math.max(a[0],b[0]),Math.min(a[3],b[3])-Math.max(a[1],b[1])]
const joined=(a,b)=>{const [x,z]=overlap(a,b);return x>=0&&z>=0&&(x>0||z>0)}
const envelope=rr=>[Math.min(...rr.map(v=>v[0])),Math.min(...rr.map(v=>v[1])),Math.max(...rr.map(v=>v[2])),Math.max(...rr.map(v=>v[3]))]
const expand=(b,d)=>[b[0]-d,b[1]-d,b[2]+d,b[3]+d]
const rec=(stage,input,result)=>({stage,inputDigest:digest(input),resultDigest:digest(result)})
const rect=b=>[b[0],b[1],b[3],b[4]]
const xz=b=>[b[0],b[2],b[3],b[5]]
const positives=v=>v.every(x=>Number.isFinite(x)&&x>0)
export function readPositiveInterfaceSource(){
 const matBytes=readFileSync(new URL(matPath,here)),collectorSource=readCollectorSource()
 return {collectorSource,baselineChoice:read('court-east-collector-inputs.json'),collectorReplay:read('court-east-collector-replay.json'),matBytes,matBlob:blob(matBytes)}
}
function authenticate(src){
 assert.equal(blob(src.matBytes),src.matBlob,'Tampered MAT source bytes')
 const m=JSON.parse(Buffer.from(src.matBytes)),s=src.collectorSource
 assert.deepEqual(s.mat.qZ,m.sections.clearBay.warmAirPolylineQZ,'Stale MAT warm-air projection')
 assert.deepEqual(s.mat.gutterWorldY,m.cold.gutterWorldY,'Stale MAT cold-side projection')
 assert.equal(src.baselineChoice.sourceIdentity,collectorSourceIdentity(s),'Stale collector source')
 assert.deepEqual(compareCollector(s,src.baselineChoice),src.collectorReplay,'Stale or altered collector replay')
 return m
}
function verticalBand(poly,shell){
 assert(Array.isArray(poly)&&poly.length>=2&&poly.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)),'Malformed authored membrane polyline')
 const [a,b]=poly
 assert(a[0]===b[0]&&a[1]>b[1],'Actual MAT leading vertical interface missing')
 return {worldY:shell-a[0],qMm:a[0],zMm:[b[1],a[1]],scope:'Leading vertical warm-air/downturn line, not a selected aperture or construction seal.'}
}
export function compilePositiveInterface(src,choice=src.baselineChoice,previous){
 const mat=authenticate(src),s=src.collectorSource,c=digest(choice)===digest(src.baselineChoice)?src.collectorReplay:compareCollector(s,choice)
 const band=verticalBand(s.mat.qZ,s.roof.shell),y=band.worldY,D=choice.settingMm+choice.movementScreenMm
 assert(choice.settingMm>=20&&choice.movementScreenMm>=3,'Weakened material reentry reserve')
 const hits=c.roof.members.filter(m=>m.box[1]<y&&m.box[4]>y).map(m=>({id:m.id,kind:m.kind,rectXZ:xz(m.box)}))
 // A component graph on the full unclipped sections: positive-width or
 // positive-height contact, never just a coincident point.
 assert(hits.every(h=>/^rail-[1-4]\/(raised|lower|web)$/.test(h.id)),'Unexpected member at warm-air interface')
 const remaining=new Set(hits),components=[]
 while(remaining.size){
  const todo=[remaining.values().next().value],group=[];remaining.delete(todo[0])
  while(todo.length){const v=todo.pop();group.push(v);for(const a of remaining)if(joined(v.rectXZ,a.rectXZ)){todo.push(a);remaining.delete(a)}}
  components.push(group)
 }
 assert.equal(components.length,4,'Not four distinct connected collector profiles')
 const profiles=components.map(g=>{
  const rail=g[0].id.split('/')[0]
  assert(g.length===3&&g.every(p=>p.id.startsWith(rail+'/'))&&new Set(g.map(p=>p.kind)).size===3,'Disconnected or mixed rail profile')
  const b=envelope(g.map(p=>p.rectXZ)),r=expand(b,D),lower=band.zMm[0]-r[1],upper=r[3]-band.zMm[1]
  return {id:rail,members:g.sort((a,b)=>a.id.localeCompare(b.id)),unclippedStockEnvelopeXZ:b,comparisonReservationXZ:r,
   widthMm:r[2]-r[0],heightMm:r[3]-r[1],oldBandLowerDeficitMm:Math.max(0,lower),oldBandUpperDeficitMm:Math.max(0,upper),oldBandContainsReservation:lower<=0&&upper<=0,
   areaOfBoundingReservationMm2:(r[2]-r[0])*(r[3]-r[1]),requiredContinuousSealingPerimeterMm:2*((r[2]-r[0])+(r[3]-r[1])),actualBootOrMembraneAccepted:false}
 }).sort((a,b)=>a.comparisonReservationXZ[0]-b.comparisonReservationXZ[0])
 const gaps=profiles.slice(1).map((p,i)=>({west:profiles[i].id,east:p.id,clearIntervalMm:[profiles[i].comparisonReservationXZ[2],p.comparisonReservationXZ[0]],grossGapMm:p.comparisonReservationXZ[0]-profiles[i].comparisonReservationXZ[2]}))
 const pocketRows=c.roof.members.filter(m=>m.kind==='header').flatMap(m=>s.had.wallStock.filter(w=>w.a[0]===w.b[0]).flatMap(w=>{
  const core=[w.core[0],Math.min(w.a[1],w.b[1]),w.core[1],Math.max(w.a[1],w.b[1])],reservation=expand(rect(m.box),D),[X,Y]=overlap(core,reservation)
  if(X<=0||Y<=0)return []
  return [{member:m.id,wall:w.id,corePlan:core,reservationPlan:reservation,wallPlanIntersection:[Math.max(core[0],reservation[0]),Math.max(core[1],reservation[1]),Math.min(core[2],reservation[2]),Math.min(core[3],reservation[3])],
   reservationZMm:[m.box[2]-D,m.box[5]+D],overlapPlanAreaMm2:X*Y,actualWallTopPocketFormed:false,loadAndMaterialContinuityAccepted:false}]
 }))
 const archMargins=c.roof.members.flatMap(m=>m.motionChecks.archChecks.map(a=>({member:m.id,...a}))).sort((a,b)=>a.marginMm-b.marginMm)
 const mastArch=c.masts.map(m=>({id:m.id,marginMm:m.seatChecks.archAfterSeparateMotionMm})).sort((a,b)=>a.marginMm-b.marginMm)
 const owner={firstFflMm:s.ownerFirstFfl,upperClearCeilingZMm:s.ceiling.finishZ,upperClearHeightMm:s.ceiling.finishZ-s.ownerFirstFfl,ceilingTopZMm:s.ceiling.topZ,
  profileBelowReservationToCeilingTopMm:Math.min(...profiles.map(p=>p.comparisonReservationXZ[1]-s.ceiling.topZ)),minRoofMemberArchAfterMotion:archMargins[0]??null,minMastArchAfterMotion:mastArch[0]??null,actualCeilingDrop:c.checks.actualCeilingDrop,
  collectorConditionalMotionClear:c.checks.motionClear,actualArchPocketAndCeilingConnectionAccepted:false}
 const material={oldBandContainsAll:profiles.every(p=>p.oldBandContainsReservation),allProfilesApart:positives(gaps.map(p=>p.grossGapMm)),gutterPlanY:mat.cold.gutterWorldY,
  planeToGutterNearYGapMm:Math.min(...mat.cold.gutterWorldY.map(a=>Math.abs(a-y))),oldBandIsNotCurrentHole:true,combinedCutCount:profiles.length,clippedCrossingCount:c.checks.matCrossings.length,
  scope:'Four connected profiles, not twelve cut holes. Gross rectangular bounding envelopes include air voids and the web/chord steps; continuity of insulation, drained roof cavity, warm air/vapour layer and water barrier at all return faces must be redesigned and tested. No cavity/gutter flow or independent receiving claim.'}
 const receipts=[rec('warm-air-band',[src.matBlob,band],band),rec('connected-profile-reservations',[c.roof.members,band,D],{profiles,gaps,material}),rec('head-pocket-reservations',[c.roof.members,s.had.wallStock,D],pocketRows),rec('owner-ceiling-and-arch',[s.native.geometry.arches,s.ceiling,c.roof.members,c.masts],owner),rec('inherited-gravity',c.receipts.inheritedGravity,c.receipts.inheritedGravity),rec('unrelated-evidence',c.receipts.inheritedUnrelated,c.receipts.inheritedUnrelated)]
 const previousEvidence=(previous?.receipts??[]).map(v=>({stage:v.stage,disposition:receipts.some(z=>z.stage===v.stage&&z.inputDigest===v.inputDigest&&z.resultDigest===v.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-positive-interface/1',sources:{matPath:'project/mat/studies/ordinary-eave-joined.json',matBlob:src.matBlob,collectorSourceIdentity:c.sourceIdentity,collectorReplayDigest:digest(c),nativeIdentity:s.native.identity},choice,band,settingAndMotionMm:D,profiles,gaps,headPockets:pocketRows,owner,material,receipts,previousEvidence,
  proposedOnly:true,HADadmitted:false,MATadmitted:false,RWTadmitted:false,structuralAdequacyAccepted:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=compilePositiveInterface(readPositiveInterfaceSource()),b=JSON.stringify(result,null,2)+'\n',p=new URL('court-east-positive-interface-replay.json',here)
 if(process.argv.includes('--write'))writeFileSync(p,b)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(p,'utf8'),b,'Stale positive interface replay')
 else process.stdout.write(b)
}
