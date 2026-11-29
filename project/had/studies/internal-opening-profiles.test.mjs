import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {deriveWaterReplan} from './water-replan.mjs';
import {deriveInternalOpeningProfiles,assertInternalOpeningCoverage,internalOpeningIntrados} from './internal-opening-profiles.mjs';
const source=JSON.parse(readFileSync(new URL('../../mat/studies/whole-house-service-baseline.json',import.meta.url))),
 contract=source.interfaces.architecturalServices.internalOpeningChoices,current=deriveWaterReplan().model;
function rawSource(){const model=structuredClone(current);for(const r of current.internalOpeningProfiles.retired){
 const wall=model[r.level==='GROUND'?'groundWalls':'upperWalls'].find(w=>w.id===r.wallId);wall.holes.push([...r.formerRoughIntervalMm]);wall.holes.sort((a,b)=>a[0]-b[0]);}
 return model;}
test('all actual live holes have individual raw profiles and the unused pantry void is infilled',()=>{
 const r=current.internalOpeningProfiles;
 assert.equal(r.profiles.length,17);assert.equal(r.retired.length,1);assert.equal(r.crossoverChecks.length,16);
 assert.equal(assertInternalOpeningCoverage(current,r),true);
 assert.deepEqual(current.groundWalls.find(w=>w.id==='rear-east').holes,[[8250,9150]]);
 assert.equal(r.retired[0].netAddedMasonryQuantity,null,'The former unregistered height cannot earn an invented net mass');
 assert.equal(r.profiles.find(p=>p.id==='UTILITY').headLocalMm,2800);
 for(const id of ['PLANT','PLANT-SERVICE'])assert.equal(r.profiles.find(p=>p.id===id).headLocalMm,current.internalArchControls.head);
 assert.ok(r.profiles.some(p=>p.ringNeedsReturnOrJunctionUnion));
 assert.ok(r.profiles.every(p=>!p.physicalArchSupportAccepted&&!p.netMasonryInventoryAccepted));
});
test('each real service packet clears its own finished arch and a low service head rejects',()=>{
 const r=current.internalOpeningProfiles;
 assert.ok(r.crossoverChecks.every(c=>c.minimumReserveMm>=0));
 const expectedLiving=2800-487.5+Math.sqrt(460.5**2-210**2)-2680;
 assert.ok(Math.abs(r.crossoverChecks.find(c=>c.id==='living-arch').minimumReserveMm-expectedLiving)<1e-9);
 const tooLow=structuredClone(contract);tooLow.choices.find(c=>c.id==='UTILITY').headLocalMm=2700;
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),tooLow),/finished-packet-intrados\/utility-north/);
 const wrongGate=structuredClone(contract);wrongGate.crossovers.find(c=>c.id==='FD-WEST-CROSS').rough=[2947.5,3832.5];
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),wrongGate),/crossover-host-or-rough-drift/);
 const utility=r.profiles.find(p=>p.id==='UTILITY'),at=10700;
 assert.equal(internalOpeningIntrados({...utility,headLocalMm:2850},at)-internalOpeningIntrados(utility,at),50);
 const trunk=source.trunks.find(t=>t.id==='ground-front-west');
 assert.ok(trunk.selected3DProfile.some(p=>p[0]===3500&&p[1]===8852.5&&p[2]===2500),'Living drop is actual pipe geometry');
});
test('raw thresholds follow their actual host floor independently of finished sill',()=>{
 const m=rawSource(),old=deriveInternalOpeningProfiles(m,contract);
 assert.ok(old.profiles.filter(p=>p.level==='GROUND').every(p=>p.rawBottomLocalMm===-180));
 assert.ok(old.profiles.filter(p=>p.level==='FIRST').every(p=>p.rawBottomLocalMm===-80));
 m.sections.firstFloorRC.top-=20;const changed=deriveInternalOpeningProfiles(m,contract);
 assert.ok(changed.profiles.filter(p=>p.level==='FIRST').every(p=>p.rawBottomLocalMm===-100&&p.finishedSillLocalMm===0));
 assert.deepEqual(changed.profiles.filter(p=>p.level==='GROUND'),old.profiles.filter(p=>p.level==='GROUND'));
});
test('missing profiles, new source holes, duplicate choices and a still-open retired hole reject',()=>{
 const missing=structuredClone(contract);missing.choices.pop();
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),missing),/unregistered-live-source-hole/);
 const extra=rawSource();extra.groundWalls.find(w=>w.id==='cloak-east').holes.push([1300,1500]);
 assert.throws(()=>deriveInternalOpeningProfiles(extra,contract),/unregistered-live-source-hole/);
 const duplicate=structuredClone(contract);duplicate.choices.push({...duplicate.choices[0],id:'duplicate'});
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),duplicate),/unmatched-or-duplicate-choice/);
 assert.throws(()=>assertInternalOpeningCoverage(rawSource(),current.internalOpeningProfiles),/live-model-profile-coverage/);
});

test('packet height and vertical jamb limits cannot borrow a circular continuation outside the opening',()=>{
 const bad=structuredClone(contract);bad.crossovers.find(c=>c.id==='utility-north').bandZ[1]+=1000;
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),bad),/invalid-crossover/);
 const badTop=structuredClone(contract),g=badTop.crossovers.find(c=>c.id==='utility-north');g.bandZ=[g.bandZ[0]+100,g.bandZ[1]+100];
 assert.throws(()=>deriveInternalOpeningProfiles(rawSource(),badTop),/invalid-crossover/);
 const p=current.internalOpeningProfiles.profiles.find(p=>p.id==='UTILITY');
 assert.equal(internalOpeningIntrados(p,11155),null);
 assert.equal(internalOpeningIntrados(p,10260),null);
 assert.ok(Number.isFinite(internalOpeningIntrados(p,10700)));
});
