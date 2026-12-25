import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {readCurrentDesignResolution} from '../../../compiler/reference-house/current-design/resolve.js'
import {readSteelPrecastCase,runSteelPrecastCase} from '../../../compiler/reference-house/current-design/structural-steel-precast.js'
import type {SteelPrecastSettings} from '../../../compiler/reference-house/current-design/steel-precast-kernel.js'

const read=(name:string)=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const ids=['portal-court/west','portal-court/east','portal-garden/west','portal-garden/east'] as const
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7
function must(condition:unknown,message:string):asserts condition{if(!condition)throw Error(message)}
type LoadEdit=Partial<Pick<SteelPrecastSettings,'imposedLoadKnM2'|'finishLoadKnM2'>>
/** Recompute the real authored /10 gravity budget and terminal seats; this
 * source is not a site wind model or a measured rail load. No prior reaction
 * is reassigned to new stock. Distinct G and Q retained through the native run. */
export function readLoadedNativeBudget(edit:LoadEdit={}){
 for(const [k,v] of Object.entries(edit)){
  if(!['imposedLoadKnM2','finishLoadKnM2'].includes(k)||typeof v!=='number'||!Number.isFinite(v)||v<=0)throw Error('Unsupported positive native load edit')
 }
 const resolved=readCurrentDesignResolution(),request=readSteelPrecastCase(resolved)
 const settings:SteelPrecastSettings={...request.comparison.settings,caseId:'rear-endplate-upper-envelope-core-budget',schema:'str-steel-precast-settings/10',serviceSpineSupport:'masonry-ns-east',camberReserveMm:25,rearEndPlate:read('rear-endplate-inputs.json'),upperWallEdits:read('upper-wall-termination-inputs.json'),upperEnvelopeCore:read('upper-envelope-core-inputs.json'),...edit}
 const run=runSteelPrecastCase(resolved,{...request.comparison,settings}),g=run.wholeFloorGravity
 if(g.status!=='computed-boundary-ledger')throw Error('Native gravity is unresolved')
 const stock={units:run.precastFloor.units.map(v=>({id:v.id,rect:v.rect,bearings:v.bearings.map(b=>[b.supportId,b.nominalMm,b.afterPositionLossMm,b.centreMm])})),closures:run.precastFloor.closures.map(v=>({id:v.id,kind:v.kind,rect:v.rect})),section:[run.section.plankEndBottomMm,run.section.plankEndTopMm,run.section.portalSteelBottomMm,run.section.portalSteelTopMm]}
 const seats=ids.map(id=>{
  const s=g.locatedPadInterfaces.find(v=>v.padId===id)
  if(!s?.planContactContained)throw Error('Missing finite native seat: '+id)
  const b=g.beamTransfers.find(v=>v.id===s.memberId)
  if(!b)throw Error('Missing actual beam: '+s.memberId)
  const cuts=g.terminalCuts.filter(v=>v.receiverId==='pad/'+id+'/beam-seat')
  if(!cuts.length)throw Error('Missing located native terminal delivery: '+id)
  const G=cuts.reduce((sum,v)=>sum+v.permanentKn,0),Q=cuts.reduce((sum,v)=>sum+v.variableKn,0)
  must(near(G,b.permanent.reactionsKn[s.end])&&near(Q,b.variable.reactionsKn[s.end]),'Native terminal/beam force mismatch: '+id)
  const ULS=settings.permanentFactor*G+settings.variableFactor*Q
  must(near(ULS,b.ultimate.reactionsKn[s.end]),'Native factor/reaction mismatch: '+id)
  return {id,member:s.memberId,end:s.end,geometry:{atXYMm:s.reactionXYMm,rect:s.rectXYXYMm,contact:s.beamContactXYXYMm,planContactContained:s.planContactContained},GKn:G,QKn:Q,serviceGPlusQKn:G+Q,ULSKn:ULS,terminalCutCount:cuts.length,terminalDigest:digest(cuts),completePadDemand:false,belowPadLoadPathAccepted:false,receiverResistanceAccepted:false}
 })
 const p=g.envelopeFloorProductDemands?.find(v=>v.id==='east-gallery-north/P1')
 if(!p)throw Error('Missing actual native P1 load')
 const {permanent,variable,ultimate}=p
 const p1={id:p.id,G:permanent,Q:variable,ULS:ultimate,productResistanceAccepted:false}
 const source={schema:'str-court-east-loaded-native-budget/1',basis:run.source,geometry:{stock,seats:seats.map(v=>({id:v.id,...v.geometry})),owner:{firstFfl:run.vertical.firstFflMm,groundClear:run.vertical.groundCeilingMm}},settings:{imposedLoadKnM2:settings.imposedLoadKnM2,finishLoadKnM2:settings.finishLoadKnM2,plankSelfWeightKnM2:settings.plankSelfWeightKnM2,permanentFactor:settings.permanentFactor,variableFactor:settings.variableFactor,steelEMpa:settings.steelEMpa,steelYieldComparatorMpa:settings.steelYieldMpa},nativeLedgerDigest:digest(g),ledger:{source:g.audit.source,delivered:g.audit.delivered,maximumAbsoluteResidual:g.audit.maximumAbsoluteResidualKnOrKnm,unlocatedCuts:g.terminalCuts.filter(v=>v.status==='unlocated-cut').length,coupleObligations:g.unresolvedCoupleObligations.length},seats,p1,
  scope:'Actual authored native /10 included gravity-budget actions, not actual measured complete house, roof/wind, rail or ground loads; characteristic G/Q and source factored ULS only'}
 return {...source,identity:digest(source)}
}
export type LoadedNativeBudget=ReturnType<typeof readLoadedNativeBudget>
type LoadedReceipts={geometry:string;seatPermanent:string;seatVariable:string;floorP1Permanent:string;floorP1Variable:string;factoredActions:string;nativeAccounting:string;railPinGeometry:string}
export function compileLoadedNativeBudget(source:LoadedNativeBudget,previous?:LoadedReceipts){
 const {identity,...body}=source
 must(identity===digest(body),'Stale native budget identity')
 must(source.seats.length===4&&source.seats.every((s,i)=>s.id===ids[i]&&s.geometry.planContactContained&&Number.isFinite(s.GKn)&&Number.isFinite(s.QKn)&&near(s.ULSKn,source.settings.permanentFactor*s.GKn+source.settings.variableFactor*s.QKn)),'Invalid native seat actions')
 must(source.ledger.maximumAbsoluteResidual<1e-7,'Native ledger does not conserve force and first moments')
 const prior=read('court-east-positive-native-source.json'),saved=read('steel-precast-upper-envelope-core.json'),pin=read('court-east-positive-pin-first-replay.json'),collector=read('court-east-collector-replay.json'),reverse=read('court-east-positive-rail-host-replay.json')
 must(prior.basis.caseDigest===saved.source.caseDigest&&pin.independent.schema==='str-court-east-pin-first-comparison/1'&&collector.actions.cases.length===2,'Missing exact G121 sources')
 const matches=source.basis.caseDigest===prior.basis.caseDigest
 if(matches)must(source.nativeLedgerDigest===saved.fullLedgerSemanticSha256,'Matched case but native ledger changed')
 const receipts:LoadedReceipts={geometry:digest(source.geometry),seatPermanent:digest(source.seats.map(s=>[s.id,s.GKn])),seatVariable:digest(source.seats.map(s=>[s.id,s.QKn])),floorP1Permanent:digest(source.p1.G),floorP1Variable:digest(source.p1.Q),factoredActions:digest([source.settings.permanentFactor,source.settings.variableFactor,source.seats.map(s=>s.ULSKn),source.p1.ULS]),nativeAccounting:source.nativeLedgerDigest,railPinGeometry:digest([pin.independent.receipts.retainedPin,pin.independent.receipts.standbyRelief,pin.independent.receipts.retainedToolEnvelope,pin.independent.receipts.retainedHead,pin.independent.receipts.recomputedRoute])}
 const previousEvidence=previous?Object.entries(previous).map(([k,v])=>({stage:k,state:v===receipts[k as keyof LoadedReceipts]?'retained':'withdrawn'})):[]
 return {schema:'str-court-east-loaded-native-receipt/1',sourceIdentity:source.identity,nativeCaseDigest:source.basis.caseDigest,exactG121CaseMatches:matches,settings:source.settings,ledger:source.ledger,seats:source.seats,p1:source.p1,receipts,previousEvidence,priorComparison:{collectorCaseIdentity:collector.sourceIdentity??null,railHostIdentity:reverse.sourceIdentity??null,priorNormalizedControlsMatchNativeBasis:matches,oldActionReceiptsApplicableToRealLoads:false,oldActionReceiptsAreNormalizedOnly:true,physicalAcceptance:false,scope:matches?'Matches native basis; G121 wind and rail probes are still normalized comparisons only.':'Native case changed; do not reuse old signed collector/lower or rail reactions; recompute from the changed gravity inventory.'},actualRoofPressureAvailable:false,actualRailLoadsAvailable:false,actualReceiverResistanceAvailable:false,structuralAcceptance:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=compileLoadedNativeBudget(readLoadedNativeBudget()),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-loaded-native-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else if(process.argv.includes('--check')){if(readFileSync(out,'utf8')!==bytes)throw Error('Stale loaded native gravity receipt')}
 else process.stdout.write(bytes)
}
