/** Bounded geometric requirements for independent straight feeder renewal.
 * A carrier's withdrawal is distinct from its cable's withdrawal. Raw coil
 * geometry is not an admitted loaded transfer or any cable selection. */
export type FeederRenewalEnd={readonly stationXYMm:readonly [number,number];readonly axialClearMm:number;readonly passageClearMm:number|null}
export type FeederRenewalInput={
 readonly spanMm:number
 /** Retained raw MI comparison stock, including temporary raw tip, not installed end. */
 readonly stock:{readonly diameterMm:number;readonly capDiameterMm:number;readonly capLengthMm:number;readonly radialAllowanceMm:number;
 readonly coilRadiusMm:number;readonly coilPitchMm:number;readonly coilTurns:number;readonly coilFootprintMm:number;readonly coilStackMm:number}
 /** Distinct conventional sheathed stock trial. No inherited MI spool or cap. */
 readonly conventionalStock?:{readonly outerWHMm:readonly[number,number];readonly radiusMultiple:number}
 readonly minimumAccessGapMm:number;readonly bodySquareMm:number;readonly platformSquareMm:number
 readonly platformInventoryXYMm?:readonly[number,number]
 /** Zero is an optimistic lower bound, not a qualified cut/order length. */
 readonly tailReserveMm:number
 readonly throughClearMm:number|null
 readonly ends:{readonly west:FeederRenewalEnd;readonly east:FeederRenewalEnd}
}
type StageId='isolate'|'park-closures'|'engage-end-captures'|'release-old'|'withdraw-old'|'capture-old-coil'|'present-new'|'insert-new'|'retain-new'|'restore-closures'|'test'|'reenergise'
type Role='permanent-carrier'|'retained-feed'|'end-west'|'end-east'|'old-coil-rest'|'new-coil-presenter'|'closure-rests'|'permanent-new'
export type FeederStage={readonly id:StageId;readonly required:readonly Role[];readonly evidence:null;readonly isolationRequired:boolean;readonly midspanWorker:false;readonly purpose:string}
const base=['permanent-carrier','retained-feed'] as const
const endSupports=[...base,'closure-rests','end-west','end-east','old-coil-rest','new-coil-presenter'] as const
const stages:readonly FeederStage[]=[
 {id:'isolate',required:base,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Actual circuit and every source identified, secured against reconnection and verified dead; switching/local boundary alone insufficient.'},
 {id:'park-closures',required:[...base,'closure-rests'],evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Independent capture/rest engaged before last fixing releases; fixed enclosures, stationary tails, protective boundaries retained.'},
 {id:'engage-end-captures',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Both near/far captures, old receiving rest and new presenter independently supported; verify passage and protective head.'},
 {id:'release-old',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Disconnect, free and re-protect old ends only in dry independently accessible stations; resident wiring remains restrained.'},
 {id:'withdraw-old',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Straight supported end-only transfer; overlap positive restraint into receiving rest, no loaded turn or midspan work.'},
 {id:'capture-old-coil',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Old stock wholly received and restrained before receiver release; old cable de-forming or division held pending actual cable-specific method.'},
 {id:'present-new',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Independent measured raw presenter, protect unmade ends; establish receiver transfer overlap before feed. Coil geometry does not prove reforming.'},
 {id:'insert-new',required:endSupports,evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Reverse complete straight axial path with resident span support; never load carrier or closures onto cable.'},
 {id:'retain-new',required:[...endSupports,'permanent-new'],evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Actual permanent cable restraints, protective conductor and terminations established before temporary capture releases.'},
 {id:'restore-closures',required:[...base,'closure-rests','permanent-new'],evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Reverse independently supported closures and seals; verify last fixing and positive retention before removing rests.'},
 {id:'test',required:[...base,'permanent-new'],evidence:null,isolationRequired:true,midspanWorker:false,purpose:'Actual circuit, CPC, fault/disconnection, thermal/RCD, support, boundary and access/inspection/test evidence required.'},
 {id:'reenergise',required:[...base,'permanent-new'],evidence:null,isolationRequired:false,midspanWorker:false,purpose:'Actual evidence required throughout; source comparison is not permission to restore supply.'}
]
export type FeederProtocolState={readonly id:StageId;readonly declaredRoles:readonly Role[];readonly isolated:boolean;readonly midspanWorker:boolean;readonly loadedTurn:boolean;readonly releasesUnretained:boolean;readonly evidence:null}
/** Declared finite sequence only; cannot establish actual continuous support. */
export function screenFeederProtocol(states:readonly FeederProtocolState[]){
 const issues:string[]=[]
 if(states.length!==stages.length)issues.push('COMPLETE_FORWARD_REVERSE_STAGE_SET_REQUIRED')
 for(const [i,required] of stages.entries()){
  const actual=states[i]
  if(!actual||actual.id!==required.id){issues.push(`MISSING_OR_REORDERED_${required.id}`);continue}
  if(actual.evidence!==null)issues.push(`UNADMITTED_EVIDENCE_${required.id}`)
  if(required.isolationRequired&&actual.isolated!==true)issues.push(`UNISOLATED_${required.id}`)
  if(actual.midspanWorker!==false)issues.push(`MIDSPAN_WORKER_${required.id}`)
  if(actual.loadedTurn!==false)issues.push(`LOADED_TURN_${required.id}`)
  if(actual.releasesUnretained!==false)issues.push(`UNRETAINED_RELEASE_${required.id}`)
  if(!Array.isArray(actual.declaredRoles)||required.required.some(role=>!actual.declaredRoles.includes(role)))issues.push(`REQUIRED_OVERLAP_MISSING_${required.id}`)
 }
 return{status:issues.length?'DECLARED_HANDOVER_REJECTED':'DECLARED_SEQUENCE_ONLY_NOT_PHYSICAL_PROOF',issues,physicalAcceptance:false as const,continuousSupportQualified:false as const,actualSourceIsolationQualified:false as const}
}
const positive=(n:number)=>Number.isFinite(n)&&n>0
const nonnegative=(n:number)=>Number.isFinite(n)&&n>=0
function stationScreen(need:readonly[number,number], available:readonly[number,number]){
 const alternatives=[{orientation:'x-long',requiredXYMm:need,marginXYMm:[available[0]-need[0],available[1]-need[1]] as const},
 {orientation:'y-long',requiredXYMm:[need[1],need[0]] as const,marginXYMm:[available[0]-need[1],available[1]-need[0]] as const}]
 return{availableXYMm:available,alternatives,minimumOptimisticLinearDeficitMm:Math.max(0,-Math.max(...alternatives.map(o=>Math.min(...o.marginXYMm)))),status:alternatives.some(o=>o.marginXYMm.every(n=>n>=0))?'ORTHOGONAL_RECTANGLE_SCREEN_ONLY':'STATION_RECTANGLE_REJECTED'}
}
export function compareIndependentFeederRenewal(i:FeederRenewalInput){
 const s=i.stock,space=i.minimumAccessGapMm
 if(![i.spanMm,i.bodySquareMm,i.platformSquareMm,space,s.diameterMm,s.capDiameterMm,s.capLengthMm,s.coilRadiusMm,s.coilPitchMm,s.coilTurns,s.coilFootprintMm,s.coilStackMm].every(positive)||!nonnegative(s.radialAllowanceMm)||!nonnegative(i.tailReserveMm)||!Number.isInteger(s.coilTurns)||i.platformSquareMm<i.bodySquareMm||s.capDiameterMm<s.diameterMm)throw Error('FEEDER_RENEWAL_INVALID_INPUT')
 if(!i.ends||![i.ends.west,i.ends.east].every(e=>e&&e.stationXYMm.length===2&&e.stationXYMm.every(positive)&&nonnegative(e.axialClearMm)&&(e.passageClearMm===null||positive(e.passageClearMm))))throw Error('FEEDER_RENEWAL_INVALID_END')
 if(i.throughClearMm!==null&&!positive(i.throughClearMm))throw Error('FEEDER_RENEWAL_INVALID_PASSAGE')
 if(i.platformInventoryXYMm!==undefined&&(i.platformInventoryXYMm.length!==2||!i.platformInventoryXYMm.every(positive)))throw Error('FEEDER_RENEWAL_INVALID_PLATFORM')
 if(i.conventionalStock!==undefined&&(i.conventionalStock.outerWHMm.length!==2||![...i.conventionalStock.outerWHMm,i.conventionalStock.radiusMultiple].every(positive)))throw Error('FEEDER_RENEWAL_INVALID_CONVENTIONAL')
 const rawRequired=s.diameterMm+2*s.radialAllowanceMm,capRequired=s.capDiameterMm+2*s.radialAllowanceMm
 const screenPassage=(d:number|null)=>({clearMm:d,rawRequiredMm:rawRequired,capRequiredMm:capRequired,rawRadialReserveMm:d===null?null:(d-s.diameterMm)/2-s.radialAllowanceMm,capRadialReserveMm:d===null?null:(d-s.capDiameterMm)/2-s.radialAllowanceMm,status:d===null?'ACTUAL_CLEAR_PASSAGE_REQUIRED':d>capRequired&&d>rawRequired?'RAW_AND_CAP_DIMENSION_SCREEN_ONLY':'RAW_OR_CAP_PASSAGE_REJECTED'})
 const fullStraightStockMm=i.spanMm+s.capLengthMm+i.tailReserveMm
 const minRigidCarrierExtractionMm=i.spanMm+space
 const turnLengthMm=Math.hypot(2*Math.PI*s.coilRadiusMm,s.coilPitchMm)
 const minCoilFootprintMm=2*s.coilRadiusMm+s.diameterMm
 const minCoilStackMm=(s.coilTurns-1)*s.coilPitchMm+s.diameterMm
 const coilEnvelopePass=s.coilFootprintMm>=minCoilFootprintMm&&s.coilStackMm>=minCoilStackMm&&s.coilPitchMm>=s.diameterMm
 const storedLengthMm=turnLengthMm*s.coilTurns
 const requiredTurns=fullStraightStockMm/turnLengthMm
 const paired=(x:number,y:number)=>[x+s.coilFootprintMm+3*space,Math.max(y,s.coilFootprintMm)+2*space] as const
 const bodyAndCoil=paired(i.bodySquareMm,i.bodySquareMm),deckAndCoil=paired(i.platformSquareMm,i.platformSquareMm)
 const bodyAndTwoCoilsLinear=[i.bodySquareMm+2*s.coilFootprintMm+4*space,Math.max(i.bodySquareMm,s.coilFootprintMm)+2*space] as const
 const actualInventoryOptions=i.platformInventoryXYMm?[paired(...i.platformInventoryXYMm),paired(i.platformInventoryXYMm[1],i.platformInventoryXYMm[0])]:null
 const calcEnd=(e:FeederRenewalEnd)=>({passage:screenPassage(e.passageClearMm),axialClearMm:e.axialClearMm,fullStraightStockReserveMm:e.axialClearMm-fullStraightStockMm,
 fullStraightStockStatus:e.axialClearMm>=fullStraightStockMm?'STRAIGHT_RAW_LENGTH_SCREEN_ONLY':'FULL_STRAIGHT_STOCK_REJECTED',rigidCarrierMinimumReserveMm:e.axialClearMm-minRigidCarrierExtractionMm,rigidCarrierStatus:e.axialClearMm>=minRigidCarrierExtractionMm?'RIGID_LENGTH_LOWER_BOUND_ONLY':'RIGID_LENGTH_REJECTED',
 bodyAndCoil:stationScreen(bodyAndCoil,e.stationXYMm),sameEndTwoCoilLinearReference:stationScreen(bodyAndTwoCoilsLinear,e.stationXYMm),platformAndCoil:stationScreen(deckAndCoil,e.stationXYMm),historicalPlatformInventoryAndCoil:actualInventoryOptions?.map(opt=>stationScreen(opt,e.stationXYMm))??null})
 const ends={west:calcEnd(i.ends.west),east:calcEnd(i.ends.east)},throughPassage=screenPassage(i.throughClearMm)
 const declaration:FeederProtocolState[]=stages.map(s=>({id:s.id,declaredRoles:s.required,isolated:s.isolationRequired,midspanWorker:false,loadedTurn:false,releasesUnretained:false,evidence:null}))
 const planarBodyPass=Object.values(ends).every(e=>e.bodyAndCoil.status==='ORTHOGONAL_RECTANGLE_SCREEN_ONLY')
 const planarDeckPass=Object.values(ends).every(e=>e.platformAndCoil.status==='ORTHOGONAL_RECTANGLE_SCREEN_ONLY')
 const passages=[throughPassage,ends.west.passage,ends.east.passage]
 const conventional=i.conventionalStock?(()=>{const d=Math.hypot(...i.conventionalStock.outerWHMm),r=d*i.conventionalStock.radiusMultiple;return{stock:i.conventionalStock,diagonalMm:d,requiredEffectiveRawMouthMm:d+2*s.radialAllowanceMm,comparisonBendRadiusMm:r,comparisonPlanLoopEnvelopeMm:2*r+d+2*space,actualPullHead:null,actualCoil:null,scope:'Distinct cable trial. Conservative G43 comparison bend radius; no borrowed MI cap, coil, support or electrical admission.'}})():null
 return{spanMm:i.spanMm,rawStockRequirement:{rawRequiredMm:rawRequired,capRequiredMm:capRequired,throughPassage,scope:'Raw MI and temporary capped tip only, not fitted seal/gland or measured guide.'},
 carrier:{minRigidCarrierExtractionMm,wholeRigidCarrierPossibleLengthLowerBound:Object.values(ends).some(e=>e.rigidCarrierMinimumReserveMm>=0),actualCarrierDimensions:null,actualMovingSupportAndAnchorage:null,scope:'Rigid carrier renewal separate; uninterrupted span plus one setting is lower bound only. End parts, complete moving envelope, load and retention unqualified.'},
 straightStock:{fullStraightStockMm,tailReserveMm:i.tailReserveMm,possibleAnyEnd:Object.values(ends).some(e=>e.fullStraightStockReserveMm>=0),scope:'Full uninterrupted raw receiver equals span plus capped end length and declared tails; not loaded support.'},
 coil:{source:s,turnLengthMm,minCoilFootprintMm,minCoilStackMm,storedLengthMm,requiredTurns,capacityReserveMm:storedLengthMm-fullStraightStockMm,coilEnvelopePass,status:coilEnvelopePass&&requiredTurns<=s.coilTurns?'RAW_HELIX_CAPACITY_SCREEN_ONLY':'RAW_HELIX_CAPACITY_REJECTED',additionalEndTailsQualified:false,actualReformingAndPullForce:null,scope:'Source raw coil capacity only. Controlled winding/straightening, longitudinal force, bending cycle and temporary support unqualified. Old/new simultaneous rests and transfer may require more space.'},
 conventional,ends,stationRequirements:{bodyAndCoilMm:bodyAndCoil,platformAndCoilMm:deckAndCoil,sameEndTwoCoilLinearReferenceMm:bodyAndTwoCoilsLinear,historicalPlatformInventoryXYMm:i.platformInventoryXYMm??null,historicalPlatformInventoryAndCoilOptionsMm:actualInventoryOptions,scope:'Optimistic axis-aligned packing of one coil and one independent body or equipment footprint; not an actual selected or rated platform. No approach, assistant, tools, anchor or loaded transfer; cannot borrow protected escape. One-coil packing is an optimistic requirement, not simultaneous old/new rest evidence. A same-end two-coil linear reference is separate (not an optimum); otherwise independently park old and present new via supported, dry staged swap.'},
 comparison:{rawAndCapPassagesScreen:passages.every(p=>p.status==='RAW_AND_CAP_DIMENSION_SCREEN_ONLY'),bothPlanarBodyAndCoilScreen:planarBodyPass,bothPlanarPlatformAndCoilScreen:planarDeckPass},
 protocol:{stages,declaredSequence:screenFeederProtocol(declaration),actualIndependentSupportEvidence:null,actualNoMidspanWorkEvidence:null,actualEndAccessAndReverseEvidence:null,actualOldToParkingAndNewToPresenterTransfer:null},
 electrical:{actualBoardWayAndContinuousSourceRoute:null,actualIndependentIsolation:null,actualTerminalAndClosure:null,actualFaultCpcThermalAndTest:null},
 status:'HELD_NO_ACTUAL_END_ONLY_RENEWAL',physicalAcceptance:false as const,completeRenewalQualified:false as const,continuousStockSupportQualified:false as const,independentSourceIsolationQualified:false as const}
}
