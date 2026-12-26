// Bounded TypeScript interface for the independent source-backed study adapter.
export interface SignedStudySource {
  readonly beam: unknown
  readonly p1: unknown
  readonly joined: {readonly source: {readonly nativeGravityIdentity: string}}
}
export function readSignedSource(): SignedStudySource
export function readSignedGeometry(): unknown
export function compileSignedPath(source: SignedStudySource,geometry: unknown): {
  readonly gravity: {readonly sourceLedgerResidual: readonly number[]}
  readonly structuralAcceptance: false
}
