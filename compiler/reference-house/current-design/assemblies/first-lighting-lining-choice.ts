/** Browser-safe authored choice admission; no file, model or solver authority. */
export interface FirstLightingLiningChoice{
 readonly schema:'ias-study-lining-bellmouth/1';readonly units:'mm';readonly wallId:string;readonly wayId:string
 readonly roomMouthClearDiameterMm:number;readonly farMouthClearDiameterMm:number;readonly liningRadialShellThicknessMm:number;readonly liningOpeningRadialAllowanceMm:number
}
const fields=['schema','units','wallId','wayId','roomMouthClearDiameterMm','farMouthClearDiameterMm','liningRadialShellThicknessMm','liningOpeningRadialAllowanceMm'] as const
export function admitFirstLightingLiningChoice(input:unknown):FirstLightingLiningChoice|null{
 if(input===null)return null
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k)))throw TypeError('IAS_LINING_PROFILE_DOMAIN: complete versioned choice or explicit null required')
 const v=input as Record<string,unknown>
 if(v.schema!=='ias-study-lining-bellmouth/1'||v.units!=='mm'||typeof v.wallId!=='string'||!v.wallId||typeof v.wayId!=='string'||!v.wayId||fields.slice(4).some(k=>typeof v[k]!=='number'||!Number.isFinite(v[k])||(v[k]as number)<=0))throw TypeError('IAS_LINING_PROFILE_DOMAIN')
 return{...v}as unknown as FirstLightingLiningChoice
}
