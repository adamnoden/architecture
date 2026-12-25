# A joined Study and Cloak partition in a candidate draft

CCR and ADE tested one nominal edit against the Georgian source at
`9563cec7d54f9387e20271a155f5b89c17a61a5e`. The [draft editor](../../compiler/reference-house/current-design/edit.ts)
accepts a single `move-joined-wall` operation on `GROUND/cloak-south`.
The caller supplies the candidate document basis, wall and room identities
and a new Y coordinate. The editor derives the connected endpoints and
room boxes from that document. No wall or opening is deleted or rehosted.

At Y 1200 → 1300 mm both ends of the partition and three incident ends
move together. The Study gains a 1400 × 100 mm strip from the Cloak.
The two room records still cover the same 4800 × 2650 mm rectangle
without overlap. The east host starts at Y 1300 while the Cloak door
retains its raw Y 1700–2500 interval and cutout. The nominal GROUND plan
changes and FIRST recompiles identically.

The [native regression](../../compiler/reference-house/current-design-joined-wall.test.ts)
checks seven changed fields in one history position. Its declared plan
and opening consumers recompute and dependent fitted evidence becomes stale.
A saved draft carries geometry only. Reopening starts a fresh session.
Replaying the portable operation on the original saved basis with a fresh
session ticket recreates the undo and redo position. A new reverse operation
also restores the original document from the moved draft. An old ticket or
an operation bound to a different document cannot substitute for that replay.

The editor rejects incomplete incidence, extra contacts in the sweep,
conflicting room reservations, collapsed runs, door intrusion, mixed
operations and stale inputs without emitting effects. The compiler returns
candidate nominal plans without discipline bindings. Occupied services and
the selected water event remain unavailable. No stair correspondence,
fitted clearance, public editor, occupied use or physical acceptance follows.

## Reproduction

Run `node --import tsx --test compiler/reference-house/current-design-joined-wall.test.ts`
and `node --import tsx --test project/ccr/studies/source-coverage.test.mjs` from the repository root.

The editor Git blob is `505538341ad40ecfdbaefa49fbe443ceb298e4a1`.
Only that implementation binding changed in the eight live engineering
documents. The [working comparison](studies/working-house-comparison.json)
is `73caf296b054eaba60e82ec10d1c0c6910f48bf8`. The
[source account](studies/source-coverage.json) pins it alongside the other
811 verified inputs. The archived stair document is unchanged. Its test
refreshes the implementation binding in memory and retains the saved stages.
