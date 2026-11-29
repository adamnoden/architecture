/** Pure internal rough-opening geometry. No facade, resistance or net-mass authority. */
const finiteTuple=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const key=(level,wall,rough)=>JSON.stringify([level,wall,rough]);
const fail=message=>{throw Error('INTERNAL_OPENINGS/'+message);};

/** Finished segmental intrados at an actual along-wall coordinate and face. */
export function internalOpeningIntrados(profile,atMm,faceIndex=0,rough=profile.roughIntervalMm){
 if(!finiteTuple(rough,2)||rough[1]<=rough[0]||!Number.isFinite(atMm)||![0,1].includes(faceIndex)
  ||!Number.isFinite(profile.headLocalMm)||!finiteTuple(profile.faceFinishMm,2)||profile.faceFinishMm.some(v=>v<0))fail('invalid-intrados-request');
 const half=(rough[1]-rough[0])/2,rise=profile.riseMm;
 if(!(rise>0&&rise<=half))fail('invalid-segmental-rise');
 const radius=(half*half+rise*rise)/(2*rise),inside=radius-profile.faceFinishMm[faceIndex],dx=atMm-(rough[0]+rough[1])/2;
 if(atMm<rough[0]+profile.faceFinishMm[faceIndex]||atMm>rough[1]-profile.faceFinishMm[faceIndex])return null;
 return inside>0&&Math.abs(dx)<=inside?profile.headLocalMm-radius+Math.sqrt(inside*inside-dx*dx):null;
}

export function deriveInternalOpeningProfiles(model,contract){
 if(contract?.schema!=='internal-opening-profile-choices/1'||contract.rawBottomRule!=='host-structural-floor-top'
  ||contract.finishedSillLocalMm!==0||!Array.isArray(contract.choices)||!Array.isArray(contract.crossovers))fail('explicit-source-contract-required');
 const levels=[{name:'GROUND',walls:model.groundWalls,ffl:model.sections.groundFFL,base:model.sections.groundFloorRC.top},
  {name:'FIRST',walls:model.upperWalls,ffl:model.sections.firstFFL,base:model.sections.firstFloorRC.top}];
 if(levels.some(l=>!Array.isArray(l.walls)||!Number.isFinite(l.ffl)||!Number.isFinite(l.base)||l.base>l.ffl))fail('actual-host-floor-base-required');
 const sourceHoles=new Map();
 for(let level=0;level<levels.length;level++)for(const wall of levels[level].walls){
  const holes=wall.holes===undefined?[]:wall.holes;
  if(!Array.isArray(holes))fail('invalid-wall-hole-array/'+wall.id);
  for(const rough of holes){const k=key(level,wall.id,rough);if(sourceHoles.has(k))fail('ambiguous-source-hole');sourceHoles.set(k,wall);}
 }
 const seen=new Set(),ids=new Set(),profiles=[],retired=[];
 for(const choice of contract.choices){
  if(!choice||typeof choice.id!=='string'||!choice.id||ids.has(choice.id)||![0,1].includes(choice.level)
   ||typeof choice.wallId!=='string'||!finiteTuple(choice.roughIntervalMm,2)||choice.roughIntervalMm[1]<=choice.roughIntervalMm[0])fail('invalid-choice');
  ids.add(choice.id);const k=key(choice.level,choice.wallId,choice.roughIntervalMm),wall=sourceHoles.get(k),level=levels[choice.level];
  if(!wall||seen.has(k))fail('unmatched-or-duplicate-choice/'+choice.id);seen.add(k);
  if(choice.disposition==='retired-infill'){
   if(choice.crossoverId!==null||typeof choice.reason!=='string'||!choice.reason.trim())fail('retired-opening-needs-reason-and-no-services');
   retired.push({id:choice.id,level:level.name,wallId:wall.id,formerRoughIntervalMm:[...choice.roughIntervalMm],
    disposition:'retired-infill',priorRawHeightKnown:false,netAddedMasonryQuantity:null,
    reason:choice.reason,structuralResistanceAccepted:false});continue;
  }
  if(choice.disposition!=='active'||!finiteTuple(wall.a,2)||!finiteTuple(wall.b,2)||!finiteTuple(wall.faceFinish,2)
   ||wall.faceFinish.some(v=>v<0)||!finiteTuple(wall.structuralCore,2)||wall.structuralCore[1]<=wall.structuralCore[0])fail('actual-wall-and-finish-required/'+choice.id);
  const along=wall.a[0]===wall.b[0]?1:0;
  if(wall.a[1-along]!==wall.b[1-along]||wall.a[along]===wall.b[along])fail('axis-aligned-wall-required');
  const control=choice.profileSource==='east-water-controls'?model.internalArchControls:choice;
  if(!['east-water-controls','authored'].includes(choice.profileSource))fail('unknown-profile-source');
  const head=choice.profileSource==='east-water-controls'?control.head:control.headLocalMm,
   rise=choice.profileSource==='east-water-controls'?control.rise:control.riseMm,
   ring=choice.profileSource==='east-water-controls'?control.radialRing:control.radialRingMm,
   half=(choice.roughIntervalMm[1]-choice.roughIntervalMm[0])/2;
  if(![head,rise,ring].every(Number.isFinite)||rise<=0||rise>half||ring<=0||head-rise<=contract.finishedSillLocalMm)fail('invalid-raw-profile/'+choice.id);
  const radius=(half*half+rise*rise)/(2*rise),radialSideExtension=half*ring/radius,
   host=[Math.min(wall.a[along],wall.b[along]),Math.max(wall.a[along],wall.b[along])],rough=choice.roughIntervalMm,
   jambs=[rough[0]-host[0],host[1]-rough[1]];
  if(jambs.some(v=>v<0))fail('opening-outside-host/'+choice.id);
  profiles.push({id:choice.id,level:level.name,levelIndex:choice.level,wallId:wall.id,alongAxis:along,wallAxisMm:wall.a[1-along],
   roughIntervalMm:[...rough],profileSource:choice.profileSource,headLocalMm:head,springLocalMm:head-rise,riseMm:rise,radialRingMm:ring,
   rawBottomRule:contract.rawBottomRule,sourceStoreyFFLMm:level.ffl,hostStructuralFloorTopMm:level.base,rawBottomLocalMm:level.base-level.ffl,
   finishedSillLocalMm:contract.finishedSillLocalMm,faceFinishMm:[...wall.faceFinish],coreIntervalMm:[...wall.structuralCore],
   ringCrownLocalMm:head+ring,hostJambPlanWidthsMm:jambs,radialSideExtensionMm:radialSideExtension,
   ringNeedsReturnOrJunctionUnion:jambs.some(v=>v<radialSideExtension),crossoverId:choice.crossoverId,
   rawGeometrySelected:true,physicalArchSupportAccepted:false,netMasonryInventoryAccepted:false});
 }
 if(seen.size!==sourceHoles.size)fail('unregistered-live-source-hole');
 const gateIds=new Set(),crossoverChecks=[];
 for(const gate of contract.crossovers){
  if(!gate||typeof gate.id!=='string'||gateIds.has(gate.id)||![0,1].includes(gate.level)||!finiteTuple(gate.xy,2)
   ||!finiteTuple(gate.rough,2)||!finiteTuple(gate.bandZ,2)||gate.bandZ[1]<=gate.bandZ[0]||!['x','y'].includes(gate.orientation)||!Number.isFinite(gate.bandWidth)||gate.bandWidth<=0||!Number.isFinite(gate.bandHeight)||gate.bandHeight<=0
   ||Math.abs(gate.bandZ[1]-gate.bandZ[0]-gate.bandHeight)>1e-9
   ||!Number.isFinite(gate.requiredIntradosMinimum)||gate.requiredIntradosMinimum<gate.bandZ[1])fail('invalid-crossover');
  gateIds.add(gate.id);const matches=profiles.filter(p=>p.crossoverId===gate.id&&p.levelIndex===gate.level);
  if(matches.length!==1)fail('unmatched-crossover/'+gate.id);const p=matches[0],normal=1-p.alongAxis;
  if(gate.xy[normal]!==p.wallAxisMm||(gate.orientation==='y'?0:1)!==p.alongAxis||!same(gate.rough,p.roughIntervalMm))fail('crossover-host-or-rough-drift/'+gate.id);
  const packet=[gate.xy[p.alongAxis]-gate.bandWidth/2,gate.xy[p.alongAxis]+gate.bandWidth/2],required=gate.requiredIntradosMinimum-levels[gate.level].ffl;
  const faces=p.faceFinishMm.map((_,face)=>({face,minimumIntradosLocalMm:Math.min(...packet.map(at=>internalOpeningIntrados(p,at,face)??-Infinity))}));
  const reserve=Math.min(...faces.map(f=>f.minimumIntradosLocalMm))-required;
  if(!Number.isFinite(reserve)||reserve<0)fail('finished-packet-intrados/'+gate.id);
  crossoverChecks.push({id:gate.id,openingId:p.id,packetAlongMm:packet,bandLocalMm:gate.bandZ.map(v=>v-levels[gate.level].ffl),requiredIntradosLocalMm:required,faces,minimumReserveMm:reserve,
   actualSupportFireAndClosureAccepted:false});
 }
 if(profiles.some(p=>p.crossoverId!==null&&!gateIds.has(p.crossoverId)))fail('opening-missing-crossover');
 return{schema:'had-internal-opening-profiles/1',datum:'storey-local-Z with explicit source storey and host structural floor top',
  sourceFloorScope:'Occupied RC reference. No steel nominal end/camber datum is an admitted masonry bedding surface.',
  profiles,retired,crossoverChecks,rawGeometrySelected:true,physicalArchSupportAccepted:false,netMasonryInventoryAccepted:false};
}

export function assertInternalOpeningCoverage(model,register){
 const actual=[];
 for(const [level,walls]of [['GROUND',model.groundWalls],['FIRST',model.upperWalls]])for(const w of walls)for(const rough of (w.holes??[]))actual.push(key(level,w.id,rough));
 const registered=register.profiles.map(p=>key(p.level,p.wallId,p.roughIntervalMm));
 if(actual.length!==registered.length||new Set(actual).size!==actual.length||actual.some(k=>!registered.includes(k)))fail('live-model-profile-coverage');
 for(const r of register.retired)if(actual.includes(key(r.level,r.wallId,r.formerRoughIntervalMm)))fail('retired-hole-still-live');
 return true;
}
