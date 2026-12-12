/** One source-bound sleeve/lining comparison, without product/seal acceptance. */
import {sha256SemanticFingerprint} from '../../../core/identity.js'
import {segmentBoxDistance} from '../../../../project/had/studies/service-interface-geometry.mjs'
import {cableStudyPose,cablePathIndex,type StudyCableInstallationDesign} from './study-cable-installation.js'
import type {LightingBasis} from './study-lighting.js'
import {admitFirstLightingLiningChoice,type FirstLightingLiningChoice} from './first-lighting-lining-choice.js'
export type {FirstLightingLiningChoice} from './first-lighting-lining-choice.js'
type P=readonly number[]
type F=Parameters<typeof cableStudyPose>[0]
type Piece={id:string;fromYMm:number;toYMm:number;clearRadiusMm:readonly[number,number]}
const dist=(a:P,b:P)=>Math.hypot(...a.map((v,k)=>v-b[k]!))
export function deriveLiningProfile(f:F,wall:LightingBasis['electrical']['walls'][number],q:StudyCableInstallationDesign,c:FirstLightingLiningChoice){
 if(c.schema==='ias-study-lighting-feed/1')throw TypeError('IAS_LINING_PROFILE_DOMAIN: ordinary feed uses its owning proposal checker')
 const positive=(v:number)=>Number.isFinite(v)&&v>0
 const normal=c.schema!=='ias-study-lining-bellmouth/1',land='straightLiningLandMm' in c?c.straightLiningLandMm:0,thickness=normal?c.liningNormalShellThicknessMm:c.liningRadialShellThicknessMm
 // Version 4 changes this guide body only. The shared setup still owns the baseline and sibling guide.
 const coreOuterDiameterMm=c.schema==='ias-study-lining-bellmouth/4'?c.coreSleeveOuterDiameterMm:q.sleeveOuterMm
 if(admitFirstLightingLiningChoice(c)===null||q.schema!=='ias-study-cable-installation/2'||![q.sleeveOuterMm,q.sleeveWallMm].every(positive)||q.sleeveOuterMm<=2*q.sleeveWallMm||!positive(coreOuterDiameterMm)||coreOuterDiameterMm<=2*q.sleeveWallMm||thickness!==q.sleeveWallMm)throw TypeError('IAS_LINING_PROFILE_DOMAIN')
 const crossing=f.wallCrossings.find(v=>v.wallId===c.wallId)
 if(f.way!==c.wayId||wall.id!==c.wallId||wall.a[1]!==wall.b[1]||!crossing||!Number.isFinite(wall.t)||wall.t<=0||crossing.coreNormalRangeMm.length!==2||!crossing.coreNormalRangeMm.every(Number.isFinite)||!Number.isFinite(crossing.boreDiameterMm)||crossing.boreDiameterMm<=0)throw TypeError('IAS_LINING_PROFILE_CURRENT_SOURCE_REQUIRED')
 const full:[number,number]=[wall.a[1]!-wall.t/2,wall.a[1]!+wall.t/2],core=crossing.coreNormalRangeMm
 if(!(full[0]<core[0]!&&core[0]!<core[1]!&&core[1]!<full[1]))throw TypeError('IAS_LINING_PROFILE_REQUIRES_ACTUAL_LINING')
 if(wall.structuralCore&&wall.structuralCore.some((v,i)=>v!==core[i]))throw TypeError('IAS_LINING_PROFILE_CORE_SOURCE_CONTRADICTION')
 const coreRadius=(coreOuterDiameterMm-2*q.sleeveWallMm)/2,roomRadius=c.roomMouthClearDiameterMm/2,farRadius=c.farMouthClearDiameterMm/2
 if(land>0&&!(full[0]<core[0]!-land&&core[1]!+land<full[1]))throw TypeError('IAS_LINING_LAND_EXCEEDS_ACTUAL_LINING')
 const pieces:Piece[]=[
  {id:'room-lining',fromYMm:full[0],toYMm:core[0]!-land,clearRadiusMm:[roomRadius,coreRadius]},
  ...(land>0?[{id:'room-lining-land',fromYMm:core[0]!-land,toYMm:core[0]!,clearRadiusMm:[coreRadius,coreRadius] as const}]:[]),
  {id:'structural-core',fromYMm:core[0]!,toYMm:core[1]!,clearRadiusMm:[coreRadius,coreRadius]},
  ...(land>0?[{id:'far-lining-land',fromYMm:core[1]!,toYMm:core[1]!+land,clearRadiusMm:[coreRadius,coreRadius] as const}]:[]),
  {id:'far-lining',fromYMm:core[1]!+land,toYMm:full[1],clearRadiusMm:[coreRadius,farRadius]}]
 const maximumRadiusSlope=Math.max(...pieces.map(v=>Math.abs(v.clearRadiusMm[1]-v.clearRadiusMm[0])/(v.toYMm-v.fromYMm)))
 const radiusAt=(y:number)=>{if(y<=full[0])return roomRadius;if(y>=full[1])return farRadius;const p=pieces.find(p=>y>=p.fromYMm&&y<=p.toYMm)!;return p.clearRadiusMm[0]+(p.clearRadiusMm[1]-p.clearRadiusMm[0])*(y-p.fromYMm)/(p.toYMm-p.fromYMm)}
 // Parallel normal-offset faces, with conservative miter intersections. Clipping
 // each face independently at the old core planes would lose normal thickness.
 // This is a geometric enclosure, not a formed sheet, bend or axial-joint design.
 const outerFaces=land>0?[pieces[0]!,{id:'cylindrical-through-core',fromYMm:core[0]!-land,toYMm:core[1]!+land,clearRadiusMm:[coreRadius,coreRadius] as const},pieces.at(-1)!]:pieces
 const lines=outerFaces.map(p=>{const slope=(p.clearRadiusMm[1]-p.clearRadiusMm[0])/(p.toYMm-p.fromYMm);return{slope,intercept:p.clearRadiusMm[0]-slope*p.fromYMm+thickness*(normal?Math.hypot(1,slope):1)}})
 const joins=outerFaces.slice(1).map((p,i)=>{
  const a=lines[i]!,z=lines[i+1]!
  if(land>0){
   // Equal-slope adjacent faces leave the authored plane unchanged. For a
   // corner, rationalize the difference of the two normal offsets.
   return a.slope===z.slope?p.fromYMm:p.fromYMm-thickness*(a.slope+z.slope)/(Math.hypot(1,a.slope)+Math.hypot(1,z.slope))
  }
  return Math.abs(a.slope-z.slope)<1e-12?p.fromYMm:(z.intercept-a.intercept)/(a.slope-z.slope)
 })
 const outerAt=(i:number,y:number)=>{const line=lines[i]!,piece=outerFaces[i]!;return land>0?piece.clearRadiusMm[0]+thickness*Math.hypot(1,line.slope)+line.slope*(y-piece.fromYMm):line.slope*y+line.intercept}
 const outerYs=[full[0],...joins,full[1]]
 if(outerYs.some((y,i)=>!Number.isFinite(y)||(i>0&&y<=outerYs[i-1]!)))throw TypeError('IAS_LINING_NORMAL_OFFSET_JUNCTION_DOMAIN')
 const outerPieces=outerFaces.map((p,i)=>({id:p.id,fromYMm:outerYs[i]!,toYMm:outerYs[i+1]!,outerRadiusMm:[outerAt(i,outerYs[i]!),outerAt(i,outerYs[i+1]!)] as const}))
 const maximumOuterAtCore=Math.max(...outerPieces.flatMap((p,i)=>{const a=Math.max(p.fromYMm,core[0]!),z=Math.min(p.toYMm,core[1]!);return a<=z?[outerAt(i,a),outerAt(i,z)]:[]}))
 const coreReserve=(crossing.boreDiameterMm-2*maximumOuterAtCore)/2-c.liningOpeningRadialAllowanceMm
 const extraReserve=normal?c.minimumAdditionalInstallationRadialReserveMm:0
 const integrate=(a:number,z:number,h:number)=>h*(a*a+a*z+z*z)/3
 const reserveAfterRequirementMm=coreReserve-extraReserve,explicitBody=c.schema==='ias-study-lining-bellmouth/4'
 // The first published normal-shell choices used the intermediate value in
 // remainingUnallocatedRadialReserveMm. Preserve their receipts; v4 names
 // that step explicitly and reserves "unallocated" for real spare capacity.
 const installationBudget={sourceCoreBoreDiameterMm:crossing.boreDiameterMm,maximumBodyDiameterWithinCoreMm:2*maximumOuterAtCore,authoredConstructionRadialAllowanceMm:c.liningOpeningRadialAllowanceMm,minimumAdditionalRadialReserveMm:extraReserve,...(explicitBody?{reserveAfterConstructionBeforeAdditionalDemandMm:coreReserve}:{}),remainingUnallocatedRadialReserveMm:explicitBody?Math.max(0,reserveAfterRequirementMm):coreReserve,reserveAfterRequirementMm,requiredCoreBoreDiameterMm:2*(maximumOuterAtCore+c.liningOpeningRadialAllowanceMm+extraReserve),suppliedDimensionalTolerances:null,junctionScope:'Conservative parallel-face miter enclosure; finite bend radius, joints, manufacture and supplied tolerance remain unqualified.'}
 // The straight-land versions charge the actual miter envelope in both linings, split at
 // its own breakpoints rather than interpolating through a kink.
 const miterOpenings=land>0?[[full[0],core[0]!],[core[1]!,full[1]]].flatMap(([lo,hi],side)=>outerPieces.flatMap((p,i)=>{
  const fromYMm=Math.max(lo!,p.fromYMm),toYMm=Math.min(hi!,p.toYMm)
  return fromYMm<toYMm?[{id:(side?'far':'room')+'-lining/'+p.id,fromYMm,toYMm,clearRadiusMm:[radiusAt(fromYMm),radiusAt(toYMm)] as const,
   requiredOpeningDiameterMm:[fromYMm,toYMm].map(y=>2*(outerAt(i,y)+c.liningOpeningRadialAllowanceMm+extraReserve))}]:[]
 })):undefined
 const shell:Partial<{normalShellThicknessMm:number;outerPieces:typeof outerPieces;installationBudget:typeof installationBudget;radialShellThicknessMm:number}>=normal?{normalShellThicknessMm:thickness,outerPieces,installationBudget}:{radialShellThicknessMm:thickness}
 return{wallId:wall.id,wayId:f.way,fullWallYMm:full,coreYMm:core,axisXZMm:[crossing.centreMm[0]!,crossing.centreMm[2]!] as const,pieces,maximumRadiusSlope,gradientBound:Math.hypot(1,maximumRadiusSlope),radiusAt,
  coreBoreDiameterMm:crossing.boreDiameterMm,coreOuterDiameterMm,coreBodyToBoreReserveMm:normal?coreReserve:(crossing.boreDiameterMm-coreOuterDiameterMm)/2-c.liningOpeningRadialAllowanceMm,
  ...shell,
  conicalInteriorNormalThicknessMm:pieces.map(p=>({id:p.id,thicknessMm:normal?thickness:thickness/Math.hypot(1,(p.clearRadiusMm[1]-p.clearRadiusMm[0])/(p.toYMm-p.fromYMm))})),
  liningOpenings:miterOpenings??pieces.filter(p=>p.id!=='structural-core').map(p=>({...p,requiredOpeningDiameterMm:p.clearRadiusMm.map(r=>2*(r+thickness*(normal?Math.hypot(1,(p.clearRadiusMm[1]-p.clearRadiusMm[0])/(p.toYMm-p.fromYMm)):1)+c.liningOpeningRadialAllowanceMm+extraReserve))})),
  shellVolumeMm3:normal?Math.PI*(outerPieces.reduce((n,p)=>n+integrate(...p.outerRadiusMm,p.toYMm-p.fromYMm),0)-pieces.reduce((n,p)=>n+integrate(...p.clearRadiusMm,p.toYMm-p.fromYMm),0)):pieces.reduce((n,p)=>{const [a,z]=p.clearRadiusMm,t=thickness;return n+Math.PI*(p.toYMm-p.fromYMm)/3*((a+t)**2+(a+t)*(z+t)+(z+t)**2-a*a-a*z-z*z)},0)}
}
export function compareFirstLightingLining(b:LightingBasis,f:F,s:{bendRadiusMm:number;settingMm:number;clearanceMm:number},q:StudyCableInstallationDesign,c:FirstLightingLiningChoice,obstacles:readonly{id:string;box:P}[],rawSibling:{pathMm:readonly P[];curveErrorMm:number},existingHands:{necessaryHandAndArmGeometry:boolean;hands:readonly{id:string;boxMm:P}[]}){
 if(c.schema==='ias-study-lighting-feed/1')throw TypeError('IAS_LINING_PROFILE_DOMAIN: ordinary feed uses its owning proposal checker')
 const point=(p:P,n:number)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite)
 if(!Array.isArray(f.verticesMm)||f.verticesMm.length<5||!f.verticesMm.every(p=>point(p,3))||!point(f.entryMm,3)||obstacles.some(o=>!point(o.box,6)||o.box.slice(3).some(v=>v<=0))||!q.hands||![q.hands.lowerFingerSizeMm,q.hands.lowerPalmSizeMm,q.hands.upperFingerSizeMm,q.hands.upperPalmSizeMm].every(p=>point(p,3)&&p.every(v=>v>0))||![q.hands.upperContactBeforeRiserMm,q.firstLighting?.lowerBendContactAngleDeg,q.firstLighting?.armRadiusMm].every(Number.isFinite)||q.firstLighting.armRadiusMm<=0||q.firstLighting.lowerBendContactAngleDeg<=-90||q.firstLighting.lowerBendContactAngleDeg>=0||!point(q.firstLighting.lowOperatorXYMm,2)||!point(q.upperOperatorXYMm,2))throw TypeError('IAS_LINING_ACTUAL_FAMILY_REQUIRED')
 if(![s.bendRadiusMm,s.settingMm,s.clearanceMm,q.roomwardMm,q.phaseStepMm,q.spatialStepMm,q.guideEccentricityMm,q.guideRadialClearanceMm,q.capOuterMm,f.cable.diameterMm,rawSibling.curveErrorMm].every(Number.isFinite)||s.bendRadiusMm<=0||s.settingMm<5||s.clearanceMm<5||q.roomwardMm<0||q.phaseStepMm<.25||q.phaseStepMm>10||q.spatialStepMm<.1||q.spatialStepMm>5||q.guideEccentricityMm<0||q.guideRadialClearanceMm<0||q.capOuterMm<=0||f.cable.diameterMm<=0||rawSibling.curveErrorMm<0||!obstacles.length)throw TypeError('IAS_LINING_COMPARISON_DOMAIN')
 const wall=b.electrical.walls.find(w=>w.id===c.wallId)
 if(!wall)throw TypeError('IAS_LINING_PROFILE_CURRENT_SOURCE_REQUIRED')
 const profile=deriveLiningProfile(f,wall,q,c),rad=f.cable.diameterMm/2,count=Math.max(1,Math.ceil(q.roomwardMm/q.phaseStepMm)),cover=q.phaseStepMm,spatial=q.spatialStepMm/2
 const heightBound=f.verticesMm.at(-3)![2]!-s.bendRadiusMm-f.entryMm[2]!-(f.verticesMm.at(-2)![0]!-f.entryMm[0]!)
 if(heightBound<=0||q.roomwardMm/heightBound>.2)throw TypeError('IAS_LINING_PHASE_BOUND_DOMAIN')
 const phases=Array.from({length:count+1},(_,j)=>{
  const D=q.roomwardMm*(1-j/count),pose=cableStudyPose(f,D,s.bendRadiusMm,q.spatialStepMm)
  if(pose.bow.status!=='closed')throw TypeError('IAS_LINING_LOCAL_BOW_REQUIRED')
  // Include the unchanged upstream straight through the actual far lining.
  const north=[profile.axisXZMm[0],profile.fullWallYMm[1]+rad+cover+spatial+1,profile.axisXZMm[1]],path=[north,...pose.pathMm],dense:number[][]=[]
  for(let i=1;i<path.length;i++){const a=path[i-1]!,z=path[i]!,n=Math.max(1,Math.ceil(dist(a,z)/q.spatialStepMm));for(let k=0;k<=n;k++)dense.push(a.map((v,t)=>v+(z[t]!-v)*k/n))}
  const expansion=rad+pose.errorMm+cover+spatial,points=dense.filter(p=>p[1]!>=profile.fullWallYMm[0]-expansion&&p[1]!<=profile.fullWallYMm[1]+expansion)
  const checks=points.map(p=>({centreMm:p,profileClearRadiusMm:profile.radiusAt(p[1]!),axisDistanceMm:Math.hypot(p[0]!-profile.axisXZMm[0],p[2]!-profile.axisXZMm[1]),reserveMm:profile.radiusAt(p[1]!)-Math.hypot(p[0]!-profile.axisXZMm[0],p[2]!-profile.axisXZMm[1])-profile.gradientBound*(rad+pose.errorMm+cover+spatial)-q.guideEccentricityMm-q.guideRadialClearanceMm}))
  if(!checks.length)throw TypeError('IAS_LINING_WALL_CROSSING_MISSING')
  return{offsetMm:D,spatialCoverMm:spatial,phaseCoverMm:cover,curveErrorMm:pose.errorMm,profileGradientBound:profile.gradientBound,minimum:checks.reduce((a,z)=>a.reserveMm<z.reserveMm?a:z)}
 })
 const rawIndex=cablePathIndex(rawSibling.pathMm),radialThickness=c.schema==='ias-study-lining-bellmouth/1'?c.liningRadialShellThicknessMm:0,hardware=(profile.outerPieces??profile.pieces.map(p=>({...p,outerRadiusMm:p.clearRadiusMm.map(r=>r+radialThickness)}))).map(p=>{
  const outer=Math.max(...p.outerRadiusMm),a=[profile.axisXZMm[0],p.fromYMm,profile.axisXZMm[1]],z=[profile.axisXZMm[0],p.toYMm,profile.axisXZMm[1]],rows=obstacles.map(o=>({id:o.id,reserveMm:segmentBoxDistance(a,z,o.box)-outer-2*s.settingMm}))
  return{id:p.id,axisMm:[a,z],maximumOuterRadiusMm:outer,outerEnvelopeScope:'Filled enclosing capsule; conservative for the tapered shell and its ends.',minimumRetained:rows.reduce((a,z)=>a.reserveMm<z.reserveMm?a:z),rawSocketReserveMm:rawIndex.segment(a,z)-outer-q.capOuterMm/2-rawSibling.curveErrorMm-2*s.settingMm}
 })
 const hand=q.hands,x=f.verticesMm.at(-2)![0]!,run=x-f.entryMm[0]!,angle=q.firstLighting.lowerBendContactAngleDeg*Math.PI/180,lowerMin=x-run*(1-Math.cos(angle)),upper=x-hand.upperContactBeforeRiserMm
 const seat=existingHands.hands.filter(v=>v.id==='east-seat-fingers'||v.id==='east-seat-palm')
 if(seat.length!==2)throw TypeError('IAS_LINING_ACTUAL_HAND_FAMILY_REQUIRED')
 const handMinX=Math.min(lowerMin-hand.lowerFingerSizeMm[0]!/2,lowerMin-hand.lowerPalmSizeMm[0]!/2,upper-hand.upperFingerSizeMm[0]!/2,upper-hand.upperPalmSizeMm[0]!/2,x-hand.upperFingerSizeMm[0]!/2,x-hand.upperPalmSizeMm[0]!/2,...seat.map(v=>v.boxMm[0]!))
 const armMinX=Math.min(...q.firstLighting.lowOperatorXYMm.slice(0,1),...q.upperOperatorXYMm.slice(0,1),lowerMin,upper,x)-q.firstLighting.armRadiusMm,hardwareMaxX=Math.max(...hardware.map(p=>profile.axisXZMm[0]+p.maximumOuterRadiusMm))
 const handProjection={minimumHandXMm:handMinX,minimumArmXMm:armMinX,maximumHardwareXMm:hardwareMaxX,handReserveMm:handMinX-hardwareMaxX-2*s.settingMm,armReserveMm:armMinX-hardwareMaxX-2*s.settingMm,scope:'Uniform X-projection bound for every declared existing contact/arm pose. B<=entry run bounds the lower contact; upper/vertical/seat X and hand widths are fixed in the same family. Existing reach/retained/raw-sibling checks remain required.'}
 const min=Math.min(...phases.map(p=>p.minimum.reserveMm)),bodyOK=hardware.every(h=>h.minimumRetained.reserveMm>=s.clearanceMm&&h.rawSocketReserveMm>=s.clearanceMm),handOK=existingHands.necessaryHandAndArmGeometry&&Math.min(handProjection.handReserveMm,handProjection.armReserveMm)>=s.clearanceMm,axialCapEnvelopeReserveMm=Math.min(...profile.pieces.flatMap(p=>p.clearRadiusMm))-q.capOuterMm/2-q.guideEccentricityMm-q.guideRadialClearanceMm
 const {radiusAt,...serialProfile}=profile
 return{schema:'ias-first-lighting-lining-result/1',units:'mm',designDigest:sha256SemanticFingerprint({b,f,s,q,c,obstacles,rawSibling,existingHands}),profile:serialProfile,phases,minimumCableReserveMm:min,hardware,handProjection,axialCapEnvelopeReserveMm,coreBoreUnchanged:true,necessaryGeometry:min>=0&&(profile.installationBudget?.reserveAfterRequirementMm??profile.coreBodyToBoreReserveMm)>=0&&axialCapEnvelopeReserveMm>=0&&bodyOK&&handOK,
  continuousBound:'g=r(y)-radialDistance has Lipschitz bound sqrt(1+maxRadiusSlope²). This multiplies cable radius plus spatial/curve/nearest-phase allowances. The same2mm/mm local family bound gives one full phase-step cover. Endpoint radii extend constantly only for tube points straddling the actual wall faces.',
  qualifications:{wholeCutTransferAccepted:false,ownCableSelfContactAccepted:false,suppliedHardwareAccepted:false,sealFireAirAcousticAccepted:false,materialAdmission:false,installedAcceptance:false,ownerAcceptance:false}}
}
