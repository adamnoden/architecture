# Owner-selected heights, retained roof

The ground floor has 3100 mm clear height and the first floor 2750 mm beneath
the retained roof; first FFL is +3800. The north corridor remains selected as
a nominal plan. No loft, raised roof, storage deck or additional house
selection follows.

Three **different** bases are retained: Rev 02 nominal roof/stair; the selected
north corridor candidate plan; and the occupied water-replan and historical
steel host. The ordinary compiler provides schematic candidate geometry only.
In particular the occupied stair starts 600 mm north of its nominal counterpart.
The historical steel case lifts its roof and is used for floor section and
local stock geometry only. The full occupied roof stack is not transferred.

The generated result replays the source-bound structural comparison, then
records geometric trials in the occupied source only. The crossbeam footprint
contains the illustrative outboard anchor reservation, but existing end
cantilever geometry, signed joint and dry restraint cannot be inferred from
that plan fit. The stair and guard remain geometry trials, the Study head and
bed remain unqualified, and the fixed openings need guard and service relocation.
Six low radiator positions and the high principal-east one remain unresolved.
The occupied raw window stations and the nominal façade windows are not swapped.

Read the held joins in the generated receipt. The owner-selected level is
not evidence of a combined structural, fire, water or installed pass.

Replay from repository root:

```sh
node --import tsx project/had/studies/owner-fixed-roof-height/proof.ts --check
node --test project/had/studies/owner-fixed-roof-height.test.mjs
```

The receipt independently fingerprints its exact input and implementation
blobs. It is intentionally outside the active accepted-source coverage graph:
adding a discipline binding for this inactive contrast specimen would change
the accepted engineering-document binding map and invalidate unrelated saved
stair and Study receipts. A future actual occupied design migration must
register the owning source and regenerate the affected receipts together.
