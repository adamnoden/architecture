declare module 'virtual:ade-projected-draft-source' {
  const source: ReturnType<typeof import('./projected-draft-source.js').readProjectedDraftSource>
  export default source
}
