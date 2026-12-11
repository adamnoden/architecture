/** Browser-safe authored choice admission; no file, model or solver authority. */
interface NormalFields{readonly liningNormalShellThicknessMm:number;readonly minimumAdditionalInstallationRadialReserveMm:number}
interface CommonChoice{readonly units:'mm';readonly wallId:string;readonly wayId:string;readonly roomMouthClearDiameterMm:number;readonly farMouthClearDiameterMm:number;readonly liningOpeningRadialAllowanceMm:number}
export type FirstLightingLiningChoice=CommonChoice&(
 {readonly schema:'ias-study-lining-bellmouth/1';readonly liningRadialShellThicknessMm:number}|
 ({readonly schema:'ias-study-lining-bellmouth/2'}&NormalFields)|
 ({readonly schema:'ias-study-lining-bellmouth/3';readonly straightLiningLandMm:number}&NormalFields)|
 ({readonly schema:'ias-study-lining-bellmouth/4';readonly straightLiningLandMm:number;readonly coreSleeveOuterDiameterMm:number}&NormalFields)|
 ({readonly schema:'ias-study-lining-bellmouth/5';readonly straightLiningLandMm:number;readonly protectedTipDiameterMm:number;readonly protectedTipLengthMm:number;readonly liningFaceId:string;readonly frontFixingInsetMm:number}&NormalFields)
)
const common=['schema','units','wallId','wayId','roomMouthClearDiameterMm','farMouthClearDiameterMm','liningOpeningRadialAllowanceMm'] as const
export function admitFirstLightingLiningChoice(input:unknown):FirstLightingLiningChoice|null{
 if(input===null)return null
 const schema=input&&typeof input==='object'&&'schema'in input?input.schema:undefined
 const fields=[...common,...(schema==='ias-study-lining-bellmouth/1'?['liningRadialShellThicknessMm']:['liningNormalShellThicknessMm','minimumAdditionalInstallationRadialReserveMm']),...(schema==='ias-study-lining-bellmouth/3'||schema==='ias-study-lining-bellmouth/4'||schema==='ias-study-lining-bellmouth/5'?['straightLiningLandMm']:[]),...(schema==='ias-study-lining-bellmouth/4'?['coreSleeveOuterDiameterMm']:[]),...(schema==='ias-study-lining-bellmouth/5'?['protectedTipDiameterMm','protectedTipLengthMm','liningFaceId','frontFixingInsetMm']:[])]
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k)))throw TypeError('IAS_LINING_PROFILE_DOMAIN: complete versioned choice or explicit null required')
 const v=input as Record<string,unknown>
 if((typeof v.schema!=='string'||!['ias-study-lining-bellmouth/1','ias-study-lining-bellmouth/2','ias-study-lining-bellmouth/3','ias-study-lining-bellmouth/4','ias-study-lining-bellmouth/5'].includes(v.schema))||v.units!=='mm'||typeof v.wallId!=='string'||!v.wallId||typeof v.wayId!=='string'||!v.wayId||(schema==='ias-study-lining-bellmouth/5'&&(typeof v.liningFaceId!=='string'||!v.liningFaceId))||fields.slice(4).filter(k=>k!=='liningFaceId').some(k=>typeof v[k]!=='number'||!Number.isFinite(v[k])||(v[k]as number)<0||((v[k]as number)===0&&k!=='minimumAdditionalInstallationRadialReserveMm')))throw TypeError('IAS_LINING_PROFILE_DOMAIN')
 // Reject an impossible manufactured choice before it can be atomically saved.
 if(schema==='ias-study-lining-bellmouth/4'&&(v.coreSleeveOuterDiameterMm as number)<=2*(v.liningNormalShellThicknessMm as number))throw TypeError('IAS_LINING_PROFILE_DOMAIN: the through-core throat must be positive')
 return{...v}as unknown as FirstLightingLiningChoice
}
