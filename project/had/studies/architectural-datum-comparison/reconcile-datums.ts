/** Recompile both candidate snapshots, never admit either as a physical state. */
import assert from 'node:assert/strict'
import {candidate} from './source.js'
const cases=[3675,3700].map(first=>{
 const c=candidate({ground:0,groundCeiling:3100,first,upperCeiling:first+2750})
 const d=c.data.development, r=d.rc, m=d.mat
 const radiators: {id:string;opening:string;overlap:number;sill:number;installed:number;lift:number;renewal:number;neededSill:number;maxFfl:number}[]=d.radiator.map((e:any)=>({id:e.id,opening:e.aperture,overlap:e.overlap,sill:e.sill,installed:e.installedGap,lift:e.liftGap,renewal:e.renewalGap,neededSill:e.neededSill,maxFfl:first+e.renewalGap}))
 const west=d.renewals.filter(x=>x.id==='west-window-3'&&x.first===first)
 const native=d.guard.trials.find(t=>t.first===first)
 assert.match(native!.refusal,/explicit geometry reauthoring/)
 assert.equal(r.oldPortalComplete,0);assert.equal(r.oldPortalUnresolved,28)
 assert.equal(m.crossings.length,4);assert.ok(radiators.every(e=>e.renewal<0))
 return {first,ceiling:first+2750,sourceDigest:c.digest,planDigest:c.compiled.source.planDigest,native,rc:r,roof:d.roof,mat:m,stair:d.stair.sillDeficit,radiators,parkedClashes:d.parkedClashes,windowOperation:d.windowOperation,westHead:west,otherHead:d.renewals.filter(x=>x.id==='east-window-2'),necessary:{rcMin:r.minimum,emitterMax:Math.min(...radiators.map(e=>e.maxFfl)),matMin:m.upperTop+25-2750,roofMax:r.maximumFflFor25PurlinGap}}
})
for(const c of cases){assert.ok(c.necessary.emitterMax<c.necessary.rcMin);assert.ok(c.necessary.roofMax<c.necessary.matMin)}
console.log(JSON.stringify({status:'REJECT BOTH — disjoint required datum intervals, no RC receiver admission',cases},null,2))
