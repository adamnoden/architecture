import { verifyProjectedPlantReply, type ProjectedPlantRequest, type ProjectedPlantReply } from './plant-projection-contract.js'
import type { MixedBasis } from './mixed-draft-contract.js'

/** Ephemeral same-origin bridge identity, not persistent or external authentication. */
let bridgeKey: Promise<CryptoKey>|undefined
async function responseJson(response:Response):Promise<unknown> {
  const value:unknown=await response.json()
  if(!response.ok) {
    const error=value && typeof value==='object' && 'error' in value ? value.error : undefined
    throw new Error(typeof error==='string'?error:'Private native bridge refused ('+response.status+').')
  }
  return value
}
function getBridgeKey():Promise<CryptoKey> {
  if(!bridgeKey) {
    bridgeKey=(async()=>{
      const value=await responseJson(await fetch('/private/projected-plant/key',{cache:'no-store',credentials:'same-origin'}))
      if(!value || typeof value!=='object' || !('kty' in value) || value.kty!=='EC' || !('crv' in value) || value.crv!=='P-256')
        throw new TypeError('Invalid private bridge verification key.')
      return crypto.subtle.importKey('jwk',value as JsonWebKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
    })().catch(reason=>{bridgeKey=undefined;throw reason})
  }
  return bridgeKey
}
function signatureBytes(signature:string) {
  if(!/^[A-Za-z0-9_-]{86}$/.test(signature)) throw new TypeError('Invalid private native reply signature.')
  return Uint8Array.from(atob(signature.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0))
}
export async function requestProjectedPlant(active:ProjectedPlantRequest,basis:MixedBasis,signal:AbortSignal):Promise<ProjectedPlantReply> {
  const key=await getBridgeKey()
  signal.throwIfAborted()
  const value=await responseJson(await fetch('/private/projected-plant',{method:'POST',cache:'no-store',credentials:'same-origin',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(active),signal}))
  signal.throwIfAborted()
  if(!value || typeof value!=='object' || Object.getPrototypeOf(value)!==Object.prototype
    || Object.keys(value).length!==2 || !('reply' in value) || !('signature' in value) || typeof value.signature!=='string')
    throw new TypeError('Invalid signed native reply envelope.')
  const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signatureBytes(value.signature),
    new TextEncoder().encode(JSON.stringify(value.reply)))
  if(!valid) throw new Error('Private native reply signature refused. Refresh the page if the bridge restarted.')
  const projected=await verifyProjectedPlantReply(active,value.reply,basis)
  signal.throwIfAborted()
  if(!projected) throw new Error('Private native reply does not match the current mixed document and independent projected identity.')
  return projected
}
