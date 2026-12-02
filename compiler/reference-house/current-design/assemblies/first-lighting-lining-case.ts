import {readFileSync}from 'node:fs'
import {sha256SemanticFingerprint}from '../../../core/identity.js'
import type {CurrentDesignResolution}from '../resolve.js'
import type {compileStudyRoomKitProjection}from './study-room-kit-projection.js'
import {compileStudyLighting,lightingBasis,readLightingComponents}from './study-lighting.js'
import {admitFirstLightingLiningChoice}from './first-lighting-lining-choice.js'
import {prepareFirstLightingLiningContext}from './first-lighting-lining-context.js'
import {drawFirstLightingLining}from './first-lighting-lining-view.js'
export const firstLightingLiningDefaultsPath='project/ias/studies/first-lighting-lining-inputs.json'
export function readFirstLightingLiningCase(){return{schema:'ias-first-lighting-lining-case/1' as const,units:'mm' as const,choice:admitFirstLightingLiningChoice(JSON.parse(readFileSync(new URL('../../../../'+firstLightingLiningDefaultsPath,import.meta.url),'utf8')))}}
export function compileFirstLightingLiningCase(resolved:CurrentDesignResolution,input:unknown,lightingInput:unknown,kit:ReturnType<typeof compileStudyRoomKitProjection>){
 if(!input||typeof input!=='object'||Object.keys(input).sort().join('|')!=='choice|schema|units'||!('schema'in input)||input.schema!=='ias-first-lighting-lining-case/1'||!('units'in input)||input.units!=='mm'||!('choice'in input))throw TypeError('Expected complete versioned first-lighting lining case')
 const choice=admitFirstLightingLiningChoice(input.choice),lighting=compileStudyLighting(resolved,lightingInput,kit),ctx=prepareFirstLightingLiningContext(lightingBasis(resolved,kit),lighting,readLightingComponents()),baseline=ctx.baseline
 const originalStraightControl={designDigest:baseline.designDigest,phaseCount:baseline.phaseCount,failedPhases:baseline.phases.filter(p=>p.failures.length).length,failures:[...new Set(baseline.phases.flatMap(p=>p.failures))]},comparison=choice===null?null:ctx.compare(choice)
 const outsideSleeve=choice===null?false:baseline.phases.every(p=>p.failures.every(id=>id==='wall/'+choice.wallId)),necessaryGeometry=Boolean(comparison?.necessaryGeometry&&outsideSleeve)
 const diagnostics=[{code:'IAS_LINING_UNADOPTED',message:'Optional component geometry only; supplied hardware/support, own-cable, seal/fire/air/acoustic, material, installed and owner acceptance remain unqualified.'},...(choice===null?[{code:'IAS_LINING_DISABLED_STRAIGHT_CONTROL',message:'Explicit null retains the original full-wall straight-throat control; no profile is used.'}]:necessaryGeometry?[]:[{code:'IAS_LINING_GEOMETRY_REJECTED',message:'The candidate fails its actual aperture/body/hand or unchanged full-cut comparison; inspect the retained numerical diagnostics.'}])]
 return{schema:'ias-first-lighting-lining-case-result/1',units:'mm',choice,enabled:choice!==null,status:choice===null?'original-straight-control':necessaryGeometry?'computed-unadopted-comparison':'geometry-rejected',source:{id:resolved.design.source.id,planDigest:sha256SemanticFingerprint(resolved.design),coordinateDatum:'occupied-local-FFL' as const,lightingInputDigest:sha256SemanticFingerprint(lightingInput)},originalStraightControl,comparison,necessaryGeometry,
  unchanged:{physicalCutLengthsMm:ctx.cuts,rawSiblingDigest:ctx.rawSiblingDigest,crewDigest:ctx.crewDigest,entryMm:ctx.f.entryMm},svg:comparison&&choice?drawFirstLightingLining(comparison,ctx.f,ctx.s.bendRadiusMm,choice):null,diagnostics,
  integration:{savedOptionalStage:true,sharedPublicCompiler:true},candidateAdopted:false as const,installedAcceptance:false as const,ownerAcceptance:false as const}
}
