import {cableStudyPose} from './study-cable-installation.js'
import type {compareFirstLightingLining,FirstLightingLiningChoice} from './first-lighting-lining.js'
type Result=ReturnType<typeof compareFirstLightingLining>
export function drawFirstLightingLining(r:Result,f:Parameters<typeof cableStudyPose>[0],R:number,c:FirstLightingLiningChoice){
 const p=r.profile,full=p.fullWallYMm,axis=p.axisXZMm[0],x=(normal:number)=>52+normal-full[0],y=(radial:number)=>120-radial,fmt=(n:number)=>Number(n.toFixed(3)),pts=(a:readonly (readonly number[])[])=>a.map(p=>p.map(fmt).join(',')).join(' ')
 const polygon=(a:readonly (readonly number[])[],fill:string)=>`<polygon points="${pts(a)}" fill="${fill}" stroke="#111" stroke-width="0.25"/>`
 const dim=(a:number,z:number,yy:number,label:string)=>`<path d="M${fmt(x(a))} ${yy-2}v4m0-2h${fmt(z-a)}m0-2v4" fill="none" stroke="#111" stroke-width="0.2"/><text x="${fmt((x(a)+x(z))/2)}" y="${yy-2}" text-anchor="middle">${label}</text>`
 const wall=p.pieces.map(piece=>{
  const a=x(piece.fromYMm),z=x(piece.toYMm),[ra,rz]=piece.clearRadiusMm,oa=ra+c.liningRadialShellThicknessMm,oz=rz+c.liningRadialShellThicknessMm,opening=piece.id==='structural-core'?[p.coreBoreDiameterMm/2,p.coreBoreDiameterMm/2]:[oa+c.liningOpeningRadialAllowanceMm,oz+c.liningOpeningRadialAllowanceMm],fill=piece.id==='structural-core'?'#d5d5d5':'#eeeeee'
  return polygon([[a,85],[z,85],[z,y(opening[1]!)],[a,y(opening[0]!)]],fill)+polygon([[a,155],[z,155],[z,y(-opening[1]!)],[a,y(-opening[0]!)]],fill)+polygon([[a,y(oa)],[z,y(oz)],[z,y(rz)],[a,y(ra)]],'#555')+polygon([[a,y(-oa)],[z,y(-oz)],[z,y(-rz)],[a,y(-ra)]],'#555')
 }).join('\n')
 const pose=cableStudyPose(f,0,R,.5),north=[axis,full[1]+12,p.axisXZMm[1]],curve=[north,...pose.pathMm].filter(p=>p[1]!>=full[0]-32&&p[1]!<=full[1]+12&&Math.abs(p[0]!-axis)<=45).map(p=>[x(p[1]!),y(p[0]!-axis)])
 return`<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210" data-view-id="IAS-FIRST-LIGHTING-LINING" data-source-digest="${r.designDigest}" role="img" aria-labelledby="title desc">
<title id="title">Actual first-lighting sleeve and lining comparison</title><desc id="desc">Source-bound1:1 longitudinal section, actual complete wall/core/lining, explicit clear/body/opening profiles and final nominal cable. Geometry comparison only.</desc>
<style>text{font-family:Arial,sans-serif;font-size:3.1px;fill:#111}.note{font-size:2.7px}</style>
<rect width="297" height="210" fill="white"/><text x="18" y="15" style="font-size:4px">First lighting · core sleeve and shaped lining transition</text>
<text x="18" y="23" class="note">Unadopted geometry · full wall retained · seal / fire / material / installed acceptance absent</text>
${dim(full[0],full[1],43,fmt(full[1]-full[0])+' mm complete wall')}
${dim(p.coreYMm[0]!,p.coreYMm[1]!,55,fmt(p.coreYMm[1]!-p.coreYMm[0]!)+' mm actual core')}
${dim(full[0],p.coreYMm[0]!,67,fmt(p.coreYMm[0]!-full[0])+' mm lining')}
${dim(p.coreYMm[1]!,full[1],67,fmt(full[1]-p.coreYMm[1]!)+' mm lining')}
${wall}<path d="M18 120H270" stroke="#777" stroke-width="0.2" stroke-dasharray="3 2"/>
<clipPath id="crop"><rect x="18" y="79" width="252" height="82"/></clipPath><g clip-path="url(#crop)"><polyline points="${pts(curve)}" fill="none" stroke="#a0a0a0" stroke-width="${f.cable.diameterMm}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts(curve)}" fill="none" stroke="#111" stroke-width="0.2" stroke-dasharray="2 1"/></g>
<text x="18" y="77" class="note">Room mouth: ${c.roomMouthClearDiameterMm} clear / ${c.roomMouthClearDiameterMm+2*c.liningRadialShellThicknessMm} body / ${p.liningOpenings[0]!.requiredOpeningDiameterMm[0]} lining opening</text>
<text x="147" y="96" text-anchor="middle" class="note">${2*p.pieces[1]!.clearRadiusMm[0]} clear / ${p.coreOuterDiameterMm} body / ${p.coreBoreDiameterMm} bore</text>
<text x="254" y="96" class="note">${c.farMouthClearDiameterMm} clear</text>
<text x="18" y="175" class="note">Grey curve: final nominal ${f.cable.diameterMm} mm cable; allowances are computed separately across all${r.phases.length} phases.</text>
<text x="18" y="182" class="note">Minimum interval-covered cable reserve: ${r.minimumCableReserveMm.toFixed(3)} mm. Core-body reserve after authored allowance: ${p.coreBodyToBoreReserveMm.toFixed(3)} mm.</text>
<text x="18" y="189" class="note">Radial shell envelope; cone normal thickness differs. Joints, support and boundary performance remain unqualified.</text>
<text x="18" y="201" class="note">1:1 at A4 landscape · normal coordinate along section · radial X cut at cable high level</text></svg>\n`
}
