# Two northern roof seats: plan contact, not a load path

A narrow paired heel fits the existing structural model in plan. The wider outer heel does not. Neither establishes a roof bearing, and the narrow heel was tested at a height the current structural model does not qualify.

## Receiving plan

This is a comparison against the nominal Reference House steel/precast `/10` [upper-envelope-core case](studies/steel-precast-upper-envelope-core.json) on `5075938dabdf177621ab4e357ebb73b64231be4d`, not a change to the accepted house. Dimensions are in millimetres.

| Compared heel | Centre (X, Y, Z) | Area and nominal owner |
| --- | --- | --- |
| Court, 60 × 100 | (7505.625, 8082.5, 7005) | 6 disjoint native cells, all 6,000 mm² to `portal-court` |
| Outer, 60 × 100 | (7505.625, 11667.5, 7005) | 12 disjoint native cells, all 6,000 mm² to `portal-garden` |
| Outer control, 100 × 100 | (7540.625, 11667.5, 7005) | 6,187.5 mm² to `portal-garden`; 3,812.5 mm² has no allocation in this envelope |

The wider outer case projects 38.125 mm beyond the T at X7552.5. The unmatched area does not establish another receiver. Both narrower faces are 35 mm west of the corresponding lower pad origins at X7540.625. Both nominal paths run through their respective east pads to the `loggia-east-weather` wall. That describes location, not how an eccentric reaction is distributed.

The tested heel is 105 mm above the current stock envelope budget at Z6900. The narrower plan result does not extend that budget or prove a receiver if the heel is lowered. It supplies neither vertical contact, bearing or load distribution at the wall heads, nor a connection, tension restraint or signed route to the lower structure. The native below-pad and signed-load flags remain false. Keep the roof choice and structural interface open.

## Repeat the receiving check

From the pinned source, with the repository's locked Node dependencies, run the current compiler and intersect its actual nominal core cells with the labelled comparison footprints above. This reads the current saved case and changes no model or saved receipt.

```sh
TSX_DISABLE_CACHE=1 node --import tsx --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareCurrentDesignCompile } from './compiler/reference-house/current-design/compile.ts'
import { readGeorgianDesignSnapshot } from './compiler/reference-house/current-design/georgian-source.ts'

const saved = JSON.parse(readFileSync('project/str/studies/steel-precast-upper-envelope-core.json', 'utf8'))
const compiler = prepareCurrentDesignCompile(readGeorgianDesignSnapshot())
const base = (await compiler.readSteelPrecastCase()).comparison
const current = await compiler.steelPrecastCase({ ...base, settings: saved.settings })
assert.deepEqual(current.source, saved.source)
assert.equal(current.source.caseDigest, '57054e85b68ffb83e99426dbe73fd52dd24050ab9579665cee45f40ce71af596')
const native = current.wholeFloorGravity
assert.equal(native.upperEnvelopeCoreStock.actualVerticalGeometryAccepted, false)
assert.equal(native.completeSignedLoadEnvelope, false)

function receivers(wallId, x, y, width) {
  const wall = native.upperEnvelopeCoreStock.walls.find(item => item.id === wallId)
  const cells = []
  for (const cell of wall.pieces) {
    const [a, b, c, d] = cell.rectXYXYMm
    const rect = [Math.max(a, x-width/2), Math.max(b, y-50), Math.min(c, x+width/2), Math.min(d, y+50)]
    const [west, south, east, north] = rect
    if (west >= east || south >= north) continue
    const routes = native.envelopeReceiverPaths.filter(r => r.pieceId === cell.id && r.wallId === wallId)
    assert.equal(routes.length, 1)
    const [route] = routes
    assert.equal(route.kind, 'finite-steel-plan-contact')
    assert.equal(route.distributionAndVerticalContactAccepted, false)
    for (const { rect: other } of cells) {
      assert.ok(Math.min(east, other[2]) <= Math.max(west, other[0]) ||
        Math.min(north, other[3]) <= Math.max(south, other[1]))
    }
    cells.push({ rect, owner: route.receiverId, area: (east-west)*(north-south) })
  }
  return cells
}

for (const [wall, y, receiver, count] of [
  ['court-north', 8082.5, 'portal-court', 6],
  ['outer-north', 11667.5, 'portal-garden', 12]
]) {
  const cells = receivers(wall, 7505.625, y, 60)
  const pad = native.locatedPadInterfaces.find(p => p.padId === receiver+'/east')
  assert.deepEqual(pad.reactionXYMm, [7540.625, y])
  assert.equal(pad.belowPadLoadPathAccepted, false)
  assert.equal(current.portalBearings.pads.find(p => p.id === pad.padId).wallId, 'loggia-east-weather')
  assert.equal(cells.length, count)
  assert.ok(cells.every(cell => cell.owner === receiver))
  assert.equal(cells.reduce((sum, cell) => sum+cell.area, 0), 6000)
}
const outer = receivers('outer-north', 7540.625, 11667.5, 100)
assert.ok(outer.every(cell => cell.owner === 'portal-garden'))
assert.equal(10000 - outer.reduce((sum, cell) => sum+cell.area, 0), 3812.5)
assert.equal(7540.625 + 50 - current.geometry.upperWalls.find(w => w.id === 'rear-divider').core[0], 38.125)
assert.equal(7005 - (current.vertical.firstFflMm + native.upperEnvelopeCoreStock.heightBudgetMm), 105)
console.log('Paired plan contact reproduced; wider outer heel and stock-height limit fail. Structural release withheld.')
JS
```
