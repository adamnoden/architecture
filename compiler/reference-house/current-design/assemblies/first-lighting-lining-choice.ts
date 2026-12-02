/** Browser-safe authored choice admission; no file, model or solver authority. */
interface CommonChoice{readonly units:'mm';readonly wallId:string;readonly wayId:string;readonly roomMouthClearDiameterMm:number;readonly farMouthClearDiameterMm:number;readonly liningOpeningRadialAllowanceMm:number}
export type FirstLightingLiningChoice=CommonChoice&(
 {readonly schema:'ias-study-lining-bellmouth/1';readonly liningRadialShellThicknessMm:number}|
 {readonly schema:'ias-study-lining-bellmouth/2';readonly liningNormalShellThicknessMm:number;readonly minimumAdditionalInstallationRadialReserveMm:number}
)
const common=['schema','units','wallId','wayId','roomMouthClearDiameterMm','farMouthClearDiameterMm','liningOpeningRadialAllowanceMm'] as const
export function admitFirstLightingLiningChoice(input:unknown):FirstLightingLiningChoice|null{
 if(input===null)return null
 const schema=input&&typeof input==='object'&&'schema'in input?input.schema:undefined
 const fields=[...common,...(schema==='ias-study-lining-bellmouth/1'?['liningRadialShellThicknessMm']:['liningNormalShellThicknessMm','minimumAdditionalInstallationRadialReserveMm'])]
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k)))throw TypeError('IAS_LINING_PROFILE_DOMAIN: complete versioned choice or explicit null required')
 const v=input as Record<string,unknown>
 if(!['ias-study-lining-bellmouth/1','ias-study-lining-bellmouth/2'].includes(String(v.schema))||v.units!=='mm'||typeof v.wallId!=='string'||!v.wallId||typeof v.wayId!=='string'||!v.wayId||fields.slice(4).some(k=>typeof v[k]!=='number'||!Number.isFinite(v[k])||(v[k]as number)<0||((v[k]as number)===0&&k!=='minimumAdditionalInstallationRadialReserveMm')))throw TypeError('IAS_LINING_PROFILE_DOMAIN')
 return{...v}as unknown as FirstLightingLiningChoice
}
