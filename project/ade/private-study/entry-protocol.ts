export const protocol = 'study-private/1'
// Compare the entry protocol and the reviewed source, never a self-referential HTML hash.
export const entry = '/architecture/room-use.html'

export function matchesEntry(response: Response, url: string, html: string, revision: string) {
  const marker = '<meta name="study-entry" content="' + protocol + '/' + revision + '">'
  return /^[a-f0-9]{64}$/.test(revision) && response.type === 'basic' &&
    response.status === 200 && !response.redirected && response.url === url &&
    response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'text/html' &&
    html.startsWith('<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  ' + marker + '\n') &&
    html.match(/study-entry/gi)?.length === 1 && html.endsWith('</html>\n')
}
