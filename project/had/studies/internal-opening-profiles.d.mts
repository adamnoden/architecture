export type InternalOpeningProfile = {
  id:string;level:'GROUND'|'FIRST';levelIndex:number;wallId:string;alongAxis:number;wallAxisMm:number;
  roughIntervalMm:readonly[number,number];profileSource:'east-water-controls'|'authored';
  headLocalMm:number;springLocalMm:number;riseMm:number;radialRingMm:number;
  rawBottomRule:'host-structural-floor-top';sourceStoreyFFLMm:number;hostStructuralFloorTopMm:number;
  rawBottomLocalMm:number;finishedSillLocalMm:number;faceFinishMm:readonly[number,number];coreIntervalMm:readonly[number,number];
  ringCrownLocalMm:number;hostJambPlanWidthsMm:readonly[number,number];radialSideExtensionMm:number;
  ringNeedsReturnOrJunctionUnion:boolean;crossoverId:string|null;rawGeometrySelected:true;
  physicalArchSupportAccepted:false;netMasonryInventoryAccepted:false;
};
export type InternalOpeningProfileRegister = {
  schema:'had-internal-opening-profiles/1';datum:string;sourceFloorScope:string;
  profiles:InternalOpeningProfile[];
  retired:{id:string;level:'GROUND'|'FIRST';wallId:string;formerRoughIntervalMm:readonly[number,number];
    disposition:'retired-infill';priorRawHeightKnown:false;netAddedMasonryQuantity:null;reason:string;structuralResistanceAccepted:false}[];
  crossoverChecks:{id:string;openingId:string;packetAlongMm:readonly[number,number];bandLocalMm:readonly[number,number];requiredIntradosLocalMm:number;
    faces:{face:number;minimumIntradosLocalMm:number}[];minimumReserveMm:number;actualSupportFireAndClosureAccepted:false}[];
  rawGeometrySelected:true;physicalArchSupportAccepted:false;netMasonryInventoryAccepted:false;
};
export function internalOpeningIntrados(profile:Pick<InternalOpeningProfile,'roughIntervalMm'|'headLocalMm'|'riseMm'|'faceFinishMm'>,
 atMm:number,faceIndex?:number,rough?:readonly[number,number]):number|null;
export function deriveInternalOpeningProfiles(model:unknown,contract:unknown):InternalOpeningProfileRegister;
export function assertInternalOpeningCoverage(model:unknown,register:InternalOpeningProfileRegister):true;
