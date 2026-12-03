/** Newly authored after partial recovery; no original-validator byte claim. */
const fields=['boltPatternEachXMm','boltPatternEachZMm','wallBoreMm','tapBlockWidthMm','tapBlockLengthMm','washerWidthMm','washerThicknessMm','headWidthMm','headLengthMm','socketRadiusMm','boltWithdrawalMm','localManufacturingLossMm','collarOuterRadiusMm','collarRadialFitMm','collarHalfWithdrawalMm','localJacketOpeningLengthMm','fieldAdjustmentEachMm','normalFoundationNmm3'] as const
export type GWallJointChoice=Readonly<{schema:'had-G-wall-joint-choice/1'}&Record<typeof fields[number],number>>
/** Complete authored dimensions and explicit unqualified contact foundation. */
export function admitGWallJointChoice(input:unknown):GWallJointChoice {
 if(!input||typeof input!=='object'||Array.isArray(input))throw TypeError('Complete finite G wall-joint choice required')
 const q=input as Record<string,unknown>
 if(Object.keys(q).sort().join(',')!==['schema',...fields].sort().join(',')||q.schema!=='had-G-wall-joint-choice/1'
  ||fields.some(k=>typeof q[k]!=='number'||!Number.isFinite(q[k])||(k==='normalFoundationNmm3'?Number(q[k])<0:Number(q[k])<=0)))throw TypeError('Complete positive finite G wall-joint dimensions and nonnegative foundation required')
 const c=q as unknown as GWallJointChoice
 // These bound this numerical comparison; they are not rated physical laws.
 if(c.normalFoundationNmm3>100||c.collarRadialFitMm>2||c.boltWithdrawalMm>1000)throw RangeError('G wall-joint choice exceeds the declared comparison domain')
 return structuredClone(c)
}
