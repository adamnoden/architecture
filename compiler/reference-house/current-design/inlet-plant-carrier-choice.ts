/** Complete authored finite-carrier choices; derived geometry and passes are never inputs. */
import {admitGWallJointChoice,type GWallJointChoice} from './inlet-plant-G-wall-joint-choice.js'
const fields = ['schema','sourceGuideXMm','upperStoreGuideXMm','lowerStoreGuideZMm','treeTipOffsetMm','lowerPostReleaseZMm','clearanceTargetMm','sectionsMm','dimensionsMm','hangerLaw'] as const
const dimensions = ['collarAxialWidth','collarLoadOffset','wallPlate','hangerPlate','lowerHeadPlate','plateThickness','lowerJointPlate','lowerPostOffsetX','lowerPostOffsetY','lowerBraceOffsetX','lowerBraceOffsetY','hangerHalfSpread','hangerKneeRise','railKneeOffset','railBraceRise','backingToolSize','backingToolStandOff','lowerReleaseToolSize'] as const
const keys=(v:unknown,k:readonly string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...k].sort().join(',')
const positive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0
interface PlantCarrierGeometryChoice {
 readonly sourceGuideXMm:number; readonly upperStoreGuideXMm:number; readonly lowerStoreGuideZMm:number
 readonly treeTipOffsetMm:number; readonly lowerPostReleaseZMm:number; readonly clearanceTargetMm:number
 readonly sectionsMm:{readonly post:readonly[number,number];readonly brace:readonly[number,number]}
 readonly dimensionsMm:Readonly<Record<typeof dimensions[number],number>>
 readonly hangerLaw:'braced-rhs'
}
export type PlantCarrierChoice=PlantCarrierGeometryChoice&(
 {readonly schema:'had-plant-carrier-choice/1'}|
 {readonly schema:'had-plant-carrier-choice/2';readonly referenceGuideLaw:'G-Z-seized'}|
 {readonly schema:'had-plant-carrier-choice/3'|'had-plant-carrier-choice/4';readonly referenceGuideLaw:'G-Z-seized';readonly wallJoint:GWallJointChoice})
export function admitPlantCarrierChoice(value:unknown):PlantCarrierChoice {
 const schema=!!value&&typeof value==='object'&&!Array.isArray(value)?(value as Record<string,unknown>).schema:null,withJoint=schema==='had-plant-carrier-choice/3'||schema==='had-plant-carrier-choice/4',advanced=withJoint||schema==='had-plant-carrier-choice/2'
 if(!keys(value,withJoint?[...fields,'referenceGuideLaw','wallJoint']:advanced?[...fields,'referenceGuideLaw']:fields)||(advanced?value.referenceGuideLaw!=='G-Z-seized':value.schema!=='had-plant-carrier-choice/1')||value.hangerLaw!=='braced-rhs'
  ||fields.filter(k=>!['schema','hangerLaw','sectionsMm','dimensionsMm'].includes(k)).some(k=>!positive(value[k]))
  ||!keys(value.sectionsMm,['post','brace'])||Object.values(value.sectionsMm).some(v=>!Array.isArray(v)||v.length!==2||!v.every(positive)||v[0]<=2*v[1])
  ||!keys(value.dimensionsMm,dimensions)||!Object.values(value.dimensionsMm).every(positive))throw TypeError('Complete positive finite Plant carrier choice required; unbraced rods and derived fields are unsupported')
 const c=value as unknown as PlantCarrierChoice
 if('wallJoint' in c)admitGWallJointChoice(c.wallJoint)
 if(c.clearanceTargetMm<5||c.dimensionsMm.collarAxialWidth<c.sectionsMm.post[0]||c.dimensionsMm.hangerKneeRise<=c.dimensionsMm.collarLoadOffset)throw RangeError('Finite Plant carrier choices exceed the declared collar/clearance domain')
 return structuredClone(c)
}
