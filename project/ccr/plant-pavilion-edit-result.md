# Plant door width and detached pavilion

CCR and HAD compared a single saved width edit on the accepted Georgian
GROUND/outer-east host. The [four-port input](studies/plant-pavilion-v1.json)
is the revised detached comparison supplied on 25 December. Only its horizontal
reservation is tested. No fitted opening, service assignment, headroom, door
swing, support, separation, maintenance route or site arrangement is established.

The [compiler](../../compiler/reference-house/current-design/plant-pavilion.ts)
matches the nominal Plant door to HAD-SERVICES-02 and checks both original
jambs against the bound cylinder schedule. The occupied schedule supplies
the 1000 mm minimum cargo width. The draft may change only the door width.
It cannot move the centre at Y4600 or the four axes at Y4335, 4495, 4705
and 4865. Allow 10 mm setting at each sleeve, then deduct its 55 mm radius
to obtain edge clearance. Minimum adjacent edge clearance after opposed
settings is 30 mm.

| Raw width (mm) | Raw Y | Each centre margin after setting | Each sleeve edge | Cargo before finishes | Port projection |
| ---: | --- | ---: | ---: | ---: | --- |
| 1400 | 3900–5300 | 425 | 370 | +400 | Geometry only |
| 1200 | 4000–5200 | 325 | 270 | +200 | Geometry only |
| 600 | 4300–4900 | 25 | −30 | −400 | Withheld |

The 1200 comparison leaves 200 mm **before** finishes. It gives no credit
against the [inherited inlet conflict](../had/inlet-resolution.md), where
the old line entered required territory by 200 mm. HAD-INLET-RESOLUTION
remains open.

## Distinct earlier evidence

The [five-port input](studies/plant-pavilion-1858.json) and
[unchanged result](studies/plant-pavilion-1858-result.json) are archived from
[proposal #1858](https://github.com/adamnoden/architecture/tree/00b1e0ddb03db8917b5c221497e7ede307a07ace/project/had/studies).
Its extreme centres lie 320 mm from the axis. For the same widths its
centre margins after setting would be 370, 270 and −30 mm. Its **edge**
margins would be 315, 215 and −85 mm. Only the original 1400 width belongs
to that archived result. The active comparison never reads it as settings.

## Replay

Use the existing edit transaction and save the draft with `saveDesignDraft`.
Pass the accepted snapshot as `design` and the parsed save as `draft` in a
`ccr-plant-pavilion-author/1` request to `--read-plant-pavilion`. Save the
returned case as `comparison` alongside the same accepted `design` in a
`ccr-plant-pavilion-request/1` request. Compile that request with
`node --import tsx scripts/compile-current-design.ts --plant-pavilion -`
on stdin. Only explicit authoring reads fresh settings. Compilation refuses
stale bindings or changed settings. A valid narrowing that fails the screen
returns signed measurements and a null projection.

The [native tests](../../compiler/reference-house/current-design-plant-pavilion.test.ts)
exercise the transaction, Undo, Redo, cold reload, revision and case identity,
adverse mutations and exact CLI replay. The source account records the active
input and predecessor separately. Live engineering wrappers retain their
designs and stages. No Study, roof, floor, public editor or physical acceptance
decision changes.

For asynchronous work, create the ticket with `plantPavilionTicket` and
admit the reply through `currentPlantPavilionOutput`. The generic revision
guard alone accepts a cached 1200 result returned under a fresh 600 ticket.
The Plant guard binds the method, full case, draft and sources, then compares
the entire reply with a fresh bounded calculation. It rejects that substitution
and a projected result relabelled with current digests. A genuine 600 diagnostic
remains available with its projection withdrawn.
