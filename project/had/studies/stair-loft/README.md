# A permanent stair to the west loft: two nominal trials

**Disposition: retain the 25° stacked west flight for roof-envelope review only. Do not select a new stair, loft or roof. Reject the west gallery insertion.** The current ring roof cannot support a 2 m standing destination on the represented storage deck. Reaching one with the least disruptive of these stair plans adds **1,950 mm to both eaves** at the retained pitch, lifting the eaves from +6,800 to +8,750 and ridge from +7,791 to +9,741. That is a substantially different building silhouette and roof-to-wall interface, not a minor stair revision. The proposal assumes no dormer or flat roof.

[Read the matched plan and section plate](loft-route-comparison.svg). Ground-to-first is the separate unadopted NORTH-200 nominal comparison from [#1695](https://github.com/adamnoden/architecture/pull/1695), not a new choice for the occupied scheme. This study does not give plant or habitable occupancy to the loft.

## Two first-to-loft routes

Both comparison flights are 850 mm in the geometric model (no finished handrail or tolerance deduction), with 18 × 181.2 mm rises and a 250 mm going from the nominal first floor +3,450 to the nominal storage deck +6,712. Seventeen goings yield a 4,250 mm run. The 850 mm launch and arrival landings, new ceiling opening and the route to a small standing bay are drawn as finite geometry, not inferred from a roof annotation.

| Case | What is represented | Result |
| --- | --- | --- |
| **A. Stack above the west lower flight** | X800–1650, Y3800–8050; ceiling opening X800–1650, Y5000–8050. Loft arrival Y8050–8900, connected by a separate authored deck to a 1,100 × 1,100 mm standing bay. Retained slope 25°; both ring eaves raised 1,950 mm. | **2,048.9 mm** controlling clearance at the ceiling lip; **2,111.0 mm** under the roof at the arrival edge. The modeled path avoids the existing first-floor aperture and room routes. Partial overlap above the lower stair leaves at least 3,377.3 mm in the trial with a declared 250 mm new-flight underside reserve. None of those values qualifies a finished structure. |
| **B. Put the straight flight in the west gallery** | X2950–3800 on the same run. Raise both eaves 2,100 mm so the upper passage has enough overhead clearance. | **Reject.** The same vertical walking test clears 2,048.9 mm, but the new stair intercepts the checked Bedroom 4 approach; the nominal side space cannot reconstitute the 600 mm comparison body route beside it. Raising the roof does not fix the first-floor conflict. |

A geometric trace descends the same stair to its first-floor launch, crosses the nominal bridge to the NORTH-200 upper arrival, and follows that study’s lower run to the native south front door. At the two stair/landing transitions, the square-body plan trace meets the stair section boundary; the continuous pitch and landing envelope, rather than an assumed flat floor in the aperture, controls. The trial assumes the final door open and traces across its native represented jambs and door leaves. This is explicitly **not** protected escape. The route to the door does not earn a protected enclosure, final exit provision, door operation, smoke protection or compliance. The represented loft deck is materially above the 4.5 m decision level in [Approved Document B, volume 1](https://www.gov.uk/government/publications/fire-safety-approved-document-b); use an applicable dwellinghouse fire strategy if the programme proceeds. The 2 m dimension here is a geometric comparison screen, not a finding under [Approved Document K](https://www.gov.uk/government/publications/protection-from-falling-collision-and-impact-approved-document-k).

## A taller ring or a much steeper roof

At +6,800 eaves, 25° pitch and a 300 mm represented vertical roof band, the maximum clear height above +6,712 is **778.9 mm at a point on the ridge**, or **522.4 mm across a centred 1,100 mm strip**. These bounds describe the source roof, not a claim that all imaginable roofs or floor positions are impossible.

Holding the eaves at +6,800, A's 800 mm controlling roof distance requires tan(pitch) ≥ 2,212 / 800, or at least **70.12°** and ridge at least **+12,676**. The authored 71° control passes the same finite comparison, with a ridge at **+12,971**. Even before laying out any stairs, an optimally centred 1,100 mm ridge strip at fixed eaves needs **54.55°** and ridge at least **+9,784**. Thus neither keeping the roof nor simply retaining the eaves and steepening the roof affords a low-impact change to the existing section. Keep A as the simpler route to study only if a visibly taller ring is architecturally acceptable; otherwise retain the loft hold.

## Reproducible comparison

On current test base `6633220f88095bfebe4cd70b3718b2a0951491cb`, from the repository root with installed dependencies:

```sh
bash project/had/studies/stair-loft/replay.sh
```

The read adapter uses `readStairRouteDocument` and the repository's ordinary compile function and **ordinary CLI** for the exact retained nominal and NORTH-200 ground-to-first documents. It checks both full stair results and both candidate views, and requires prior nominal evidence to be marked withheld for the competing geometry. The added straight-flight and roof/layout alternatives remain an **isolated study driver**, not an installed production compiler or browser-editor stage. It shares the current roof height law and reads the nominal stair, source walls, openings, section, levels, and prior checked paths from the compiler. A pinned nominal geometric digest rejects accidental rebasing of the claimed measurements. The authored trial parameters, checked plan/section values and rendered plate derive from the same review.

The seven runs establish two geometry-only passes (A at 25°/+1,950 and A at 71°/fixed eaves) and five failures: retained roof (161.0 mm on A), raise only 1,750 (1,911.0 mm), B's severed room approach, ceiling cut 80 mm too late (1,990.9 mm), and an independently shortened connector deck (headroom unchanged; connection withdrawn). Earlier lower-stair geometry is unchanged by these roof, opening and deck-only perturbations.

**Still held:** a coherent full roof and wall/roof/rainwater assembly; aperture trimmers, stiffness and support; guards and handrail intrusion; vertical service clearance; usable loft room, permitted occupation and fire strategy; physical carrying and owner decision. Do not use this packet as fabrication, construction, whole-house code, protected escape, owner or external professional acceptance. Moving beyond this study requires coordinated owning design inputs, one ordinary compiler representation for a straight loft stair, and invalidation/replay of affected consumers before any new design is relied on.
