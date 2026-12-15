// Remove original byte spans from trusted, generated SVG; do not reserialize it.
export function omitPlateLabel(svg: string, key: string, path: string): string {
  const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?([A-Za-z_][\w:.-]*)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/g
  const spans: [number, number][] = []
  let start: number | undefined
  const fail = () => new Error('Print Edition label selection requires inspection: ' + path + ' / ' + key)
  for (const token of svg.matchAll(tokens)) {
    if (token[1] !== 'text') continue
    if (token[0].startsWith('</')) {
      if (start !== undefined) {
        spans.push([start, token.index! + token[0].length])
        start = undefined
      }
      continue
    }
    if (start !== undefined) throw fail()
    const attrs = [...token[0].slice(5).matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    const entity = attrs.filter(a => a[1] === 'data-entity')
    if (!entity.some(a => (a[2] ?? a[3]) === key)) continue
    if (entity.length !== 1 || /\/>$/.test(token[0])) throw fail()
    start = token.index!
  }
  if (start !== undefined || spans.length !== 1) throw fail()
  return svg.slice(0, spans[0][0]) + svg.slice(spans[0][1])
}
