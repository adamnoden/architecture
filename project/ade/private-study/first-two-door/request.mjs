// Accept only the exact wire format emitted by this viewer. Reject aliases
// before any numeric conversion, including exponents, signs and padded IDs.
export function request(url) {
  const m = /^\/plan\?w=(975|1050)&c=([1-9][0-9]{3})&b=([1-9][0-9]{3})&v=([1-9][0-9]{0,8})&t=([a-f0-9]{32})$/.exec(url)
  if (!m || m[0] !== url || +m[2] < 8537 || +m[2] > 8636 || +m[3] < 3350 || +m[3] > 4150) return null
  return m
}
