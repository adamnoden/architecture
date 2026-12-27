declare module 'virtual:ade-persistent-joined-source' {
  const source: ReturnType<typeof import('./persistent-joined-wall-source.js').readPersistentJoinedWallSource>
  export default source
}
