declare module 'virtual:ade-mixed-draft-source' {
  const source: ReturnType<typeof import('./mixed-draft-source.js').readMixedDraftSource>
  export default source
}
