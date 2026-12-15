/** Optional rigid-gauge comparator. These default dimensions are proposed, not installed evidence. */
export function compareLodgeSweep({
  x = [100, 320], y = [215, 385], height = 120, bottom = 670,
  allowance = 10, travel = 500, lower = 20,
  rest = { x: [70, 350], y: [650, 970], top: 650 },
  park = { x: [50, 370], y: [-360, -40] },
} = {}) {
  const range = r => Array.isArray(r) && r.length === 2 &&
    r.every(Number.isFinite) && r[0] < r[1]
  if (![x, y, rest?.x, rest?.y, park?.x, park?.y].every(range) ||
      ![height, bottom, allowance, travel, lower, rest.top].every(Number.isFinite) ||
      height <= 0 || allowance < 0 || travel <= 0 || lower <= 0) {
    throw new RangeError('Expected finite ordered geometry and positive motion')
  }
  const expand = ([a, b]) => [a - allowance, b + allowance]
  const endY = y.map(v => v + travel)
  const horizontal = { x: expand(x), y: expand([y[0], endY[1]]), z: expand([bottom, bottom + height]) }
  const lowering = { x: expand(x), y: expand(endY), z: expand([bottom - lower, bottom + height]) }
  if (![...Object.values(horizontal), ...Object.values(lowering)].every(range)) {
    throw new RangeError('Derived swept bounds must be finite and ordered')
  }
  const overlaps = (a, b) => a[0] < b[1] && b[0] < a[1]
  const missesPark = r => !(overlaps(r.x, park.x) && overlaps(r.y, park.y))
  const clearHorizontalPark = missesPark(horizontal)
  const clearLoweringPark = missesPark(lowering)
  const restPlanOverlap = overlaps(horizontal.x, rest.x) && overlaps(horizontal.y, rest.y)
  const restReserve = restPlanOverlap ? horizontal.z[0] - rest.top : null
  const terminalGap = bottom - lower - rest.top
  const restMargins = [lowering.x[0] - rest.x[0], rest.x[1] - lowering.x[1],
    lowering.y[0] - rest.y[0], rest.y[1] - lowering.y[1]]
  if (![...restMargins, terminalGap, ...(restReserve === null ? [] : [restReserve])].every(Number.isFinite)) {
    throw new RangeError('Derived margins must be finite')
  }
  const geometry = !clearHorizontalPark ? 'REJECT_HORIZONTAL_PARK_SWEEP'
    : !clearLoweringPark ? 'REJECT_LOWERING_PARK_SWEEP'
    : restReserve !== null && restReserve < 0 ? 'REJECT_HORIZONTAL_REST_RESERVE'
    : restMargins.some(v => v < 0) ? 'REJECT_REST_CONTAINMENT'
    : terminalGap !== 0 ? 'REJECT_NO_TERMINAL_CONTACT'
    : 'FITS_NECESSARY_GAUGE'
  return {
    horizontal, lowering, geometry, restReserve, restMargins, terminalGap,
    endpointParkClear: [expand(y), expand(endY)].every(y => missesPark({ x: horizontal.x, y })),
    carriedHardware: null, actualOpenCover: null, actualClearanceReceipt: null,
    hoist: null, capture: null, load: null, continuousSupport: null,
    restCapacity: null, grade: null, adopted: false,
    verdict: geometry === 'FITS_NECESSARY_GAUGE' ? 'HOLD_NO_CONTINUOUS_SUPPORTED_EXTRACTION' : geometry,
  }
}
