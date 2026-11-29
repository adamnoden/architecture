import {produceInletCabinetOutputs} from './inlet-cabinet-copper.js'
import {drawOpenClosedOutfallProfiles} from '../../../compiler/reference-house/current-design/inlet-open-closed-outfall.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { readCurrentDesignResolution, readFixedInletProductionResolution, type CurrentDesignResolution } from '../../../compiler/reference-house/current-design/resolve.js'
import { fileURLToPath } from 'node:url'
import {sha256SemanticFingerprint} from '../../../compiler/core/identity.js'
import {readHouseVerticalProfileCase,runHouseVerticalProfileCase} from '../../../compiler/reference-house/current-design/house-vertical-profile.js'
import { readInletSourceEnvelopeCase, runInletSourceEnvelopeCase, readLocalUtilityPocketSettings } from '../../../compiler/reference-house/current-design/inlet-source-envelope.js'
import { readGroundSectionCase, runGroundSectionCase } from '../../../compiler/reference-house/current-design/structural-ground.js'
export function produceInletSourceEnvelopeOutputs(resolved:CurrentDesignResolution,check=false){
const request = readInletSourceEnvelopeCase(resolved)
const { reviewSvg, ...result } = runInletSourceEnvelopeCase(resolved, request.sourceEnvelope)
const { ground: groundCase } = readGroundSectionCase(resolved), ground = runGroundSectionCase(resolved, groundCase)
if (ground.native.levelsMm.ffl !== 530 || JSON.stringify((ground.native.levelsMm as unknown as Record<string, unknown>).accessibleDistribution) !== '[450,515]') throw new Error('The local530 Utility pocket requires its unchanged global ground530/65 reference')
const localRequest={...request.sourceEnvelope,settings:readLocalUtilityPocketSettings()},unjoined=runInletSourceEnvelopeCase(resolved,localRequest,ground),
 profile=runHouseVerticalProfileCase(resolved,readHouseVerticalProfileCase(resolved,groundCase).profile),localResult=runInletSourceEnvelopeCase(resolved,localRequest,ground,profile),
 unjoinedPlant=unjoined.splitPlantRoom.comparison,joinedPlant=localResult.splitPlantRoom.comparison
if(!unjoinedPlant||!joinedPlant||unjoinedPlant.state!=='unadopted-threshold-drainage-successor'||joinedPlant.state!=='unadopted-threshold-drainage-successor')throw Error('Unsupported joined/unjoined Plant producer controls')
if(sha256SemanticFingerprint([unjoined.bound,unjoined.branches,unjoined.roomCatchment,unjoinedPlant.pocket,unjoinedPlant.storedRelease])!==sha256SemanticFingerprint([localResult.bound,localResult.branches,localResult.roomCatchment,joinedPlant.pocket,joinedPlant.storedRelease]))throw Error('Joining the house profile changed an unchanged source/Utility/floor/stored control')
const unjoinedProfileControl={schema:'had-unjoined-plant-profile-control/1',inputChange:'Omit only the recomputed houseVerticalProfile; same530ground, source settings and complete Plant choice.',source:unjoined.source,groundCaseDigest:ground.source.caseDigest,implicitTranslationCredited:false,
 rawArchVerticalReservation:unjoinedPlant.rawArchVerticalReservation,frameVerticalDatum:unjoinedPlant.actualFittedFrame.verticalDatum,frameSourceFixedCountercase:unjoinedPlant.actualFittedFrame.sourceFixedCountercase,
 necessaryDoorGeometryScreen:unjoinedPlant.fittedDoor.necessaryDeclaredDoorAndParkedGoodsGeometryScreen,diagnostics:unjoinedPlant.diagnostics,completeOccupiedArrangementQualified:false}
const local = { schema: 'had-local-room-pocket-receipt/1', source: localResult.source, authoredSettings: localResult.settings,
  ground: { source: ground.source, method: ground.method, authoredCase: ground.authoredCase },
  houseVerticalProfile:{source:profile.source,method:profile.method,authoredCase:profile.authoredCase,geometryOnly:true,selectedHouseAdmitted:false},unjoinedProfileControl,
  sourceOnlyEvent: localResult.bound, branches: localResult.branches, roomCatchment: localResult.roomCatchment, indoorCuts:localResult.joinedDirection.room.indoorCuts, indoorRoutes:localResult.joinedDirection.room.indoorRoutes, bankReceiver:localResult.joinedDirection.room.bankReceiver, bankShelfCarrier:localResult.joinedDirection.room.bankShelfCarrier, splitPlantRoom:localResult.splitPlantRoom, storeDrain:localResult.storeDrain,knownGravityInventory:localResult.knownGravityInventory,outfallProfiles:localResult.outfallProfiles,
  houseAdopted: false, physicalInstallationAdmitted: false }
const outfallReview=drawOpenClosedOutfallProfiles([...(localResult.outfallProfiles.utility?[{label:'Utility · own cold-branch fault',profile:localResult.outfallProfiles.utility.sourceOnly[0]}]:[]),...(localResult.outfallProfiles.plant?[{label:'Plant · own cold-branch fault',profile:localResult.outfallProfiles.plant.sourceOnly[0]},{label:'Plant · optional combined-cold stress',profile:localResult.outfallProfiles.plant.combinedColdStress[0]}]:[])])
for (const [name, content] of [['inlet-open-closed-outfalls.svg',outfallReview+'\n'],['inlet-source-envelope.results.json', JSON.stringify(result, null, 2) + '\n'],
  ['inlet-source-envelope.svg', reviewSvg + '\n'],
  ['inlet-indoor-cuts.svg', result.joinedDirection.room.indoorCuts.reviewSvg + '\n'],
  ['inlet-split-plant-branch.svg',(result.joinedDirection.room.indoorRoutes.splitStationComparison.branchDevelopment.comparison?.reviewSvg??'<svg xmlns="http://www.w3.org/2000/svg"><text x="20" y="30">Unsupported current Plant branch; no historical route is substituted.</text></svg>')+'\n'],
  ['inlet-store-drain.svg',(localResult.storeDrain.state==='cold-maintenance-drawdown-comparison'?localResult.storeDrain.comparison.reviewSvg:'<svg xmlns="http://www.w3.org/2000/svg"><text x="20" y="30">No supported saved cold-store drain comparison.</text></svg>')+'\n'],
  ['inlet-split-plant-room.svg',(localResult.splitPlantRoom.comparison?.reviewSvg??'<svg xmlns="http://www.w3.org/2000/svg"><text x="20" y="30">Unsupported Plant floor; no historical result substituted.</text></svg>')+'\n'],
  ['inlet-split-plant-station.svg', result.joinedDirection.room.indoorRoutes.splitStationComparison.normal.reviewSvg+'\n'],
  ['inlet-indoor-routes.svg', result.joinedDirection.room.indoorRoutes.reviewSvg + '\n'],
  ['inlet-route-candidate.svg', (result.joinedDirection.room.indoorRoutes.candidateComparison.comparison?.reviewSvg??'<svg xmlns="http://www.w3.org/2000/svg"><text x="20" y="30">Unsupported candidate/current connections; no adoption.</text></svg>')+'\n'],
  ['inlet-bank-receiver.svg', result.joinedDirection.room.bankReceiver.reviewSvg + '\n'],
  ['inlet-bank-carrier.svg', result.joinedDirection.room.bankShelfCarrier.reviewSvg + '\n'],
  ['inlet-bank-carrier.results.json', JSON.stringify({source:result.source,comparison:result.joinedDirection.room.bankShelfCarrier},null,2)+'\n'],
  ['inlet-local-pan.svg', localResult.roomCatchment.state === 'whole-room-development-comparison' ? localResult.roomCatchment.room.actualGradedPanSvg + '\n' : ''],
  ['inlet-local-pocket.results.json', JSON.stringify(local, null, 2) + '\n'],
  ['inlet-local-pocket.svg', localResult.roomCatchment.state === 'whole-room-development-comparison' ? localResult.roomCatchment.localPocketSvg + '\n' : ''],
  ['inlet-frame-support.svg', result.joinedDirection.room.electricalScreen.supportFrame.reviewSvg + '\n']]) {
  const path = new URL(name, import.meta.url)
  if (check) { if (readFileSync(path, 'utf8') !== content) throw new Error('Stale source-and-room decision: ' + name) }
  else writeFileSync(path, content)
}
console.log(result.state + '; whole internal wet station, actual source and material acceptance remain open.')

}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]) {
  if(process.argv.slice(2).length===1 && process.argv[2]==='--write-fixed-inlet-outputs') {
    const resolved=readFixedInletProductionResolution()
    produceInletCabinetOutputs(resolved)
    produceInletSourceEnvelopeOutputs(resolved)
  } else if(process.argv.slice(2).every(arg=>arg==='--check') && process.argv.slice(2).length<=1) {
    produceInletSourceEnvelopeOutputs(readCurrentDesignResolution(),process.argv.includes('--check'))
  } else throw new Error('Use --check or --write-fixed-inlet-outputs')
}
