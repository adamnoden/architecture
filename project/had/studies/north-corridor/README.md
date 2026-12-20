# North corridor; historical loft comparisons

**Owner scope, 20 December 2026:** retain the existing roof and the selected north corridor, with independent bedroom doors and no walk-in wardrobe. The ground-to-first stair stays; no loft, loft stair or storage deck is selected. This document preserves the earlier loft comparisons and their limits, not an active loft workstream.

The selected first-floor arrangement gives Bedroom 4 and the principal bedroom independent entrances from a corridor north of the courtyard. The former walk-in wardrobe belongs to the principal bedroom. Both returns remain in the plan to close the bedroom boundaries. The courtyard and the principal suite's route to the en-suite remain part of the brief.

This study gives the arrangement its own versioned plan and keeps the installed stair and load paths at their evidenced states. It starts from Reference House main `b82f217965650974f366b879ccec1dddd6d6dcd2`. The [retained roof and deck rejection](../../stair-route-result.md) remains the comparator for the unchanged house. The nominal plan and the separate occupied concrete comparison use different lower wall and stair layouts.

## What the plan can establish

The 125 mm plan reservation at Y9205 gives a 975 mm finished corridor screen. After the 50 mm trial allowance, 925 mm remains against the 900 mm target. The two 1050 mm rough openings screen at 924 mm with the comparison lining and leaf. The door hardware and the masonry assembly remain open.

The [authored plan](source.ts) reuses the rear bedroom door identities, with Bedroom 4 at X3225–4275 and the principal at X8085–9135. The west return is centred at X2732.5 and the east cap at X9220. The separate wardrobe room, its two exclusive partitions and its door leave the model together. The [plan](plan.svg) and [witness](result.json) give 1037.5 mm at the west turn and 990 mm at the east. The 600 mm body has 187.5 mm radial reserve through both turns, 140 mm at each parked bedroom leaf and 65 mm at the retained en-suite threshold. Both trial leaves swing in and clear the represented walls and beds throughout their sweep. The 22.5 mm principal rough-jamb-to-cap margin still needs a fixing and closure detail.

The existing occupied 194 mm wall build-up is a sensitivity. On the same centreline it leaves 940.5 mm, or 890.5 mm after the trial allowance. At the unchanged X9220 axis, a 194 mm east cap overlaps the principal rough opening by 12 mm. Moving the north wall to Y9239.5 and the cap to X9254.5 preserves the selected 975 mm finished depth and the 22.5 mm jamb margin. This moves the supply of support and changes the section to prove. The actual jamb still needs a closure and fixing detail.

## What holds the installed scheme

| Gate | Disposition |
| --- | --- |
| Walking under the retained roof | At +5675 the bare roof's continuous 2 m headroom region admits a disk of at most 582.404 mm diameter, below the native 600 mm body. At the peak, the 300 mm diagrammatic build-up leaves 1815.904 mm. |
| Furniture arrival | The historical 531.5 mm width is 18.5 mm short of the proxy's smaller 550 mm side. Under retained nominal roof geometry even the bare ridge falls below the upright 2300 mm carry envelope. Tilting wholly on the 1100 mm landing gains no vertical clearance. |
| East cap and collector | The nominal layout has no lower west receiver at the Y9205 station. The occupied comparison supplies projected support locations but no admitted seat, no load transfer from the full cap into the collector and no conflict-free crossing detail. |
| West return and revised stair edge | At X2670 the revised nominal opening and the retained occupied concrete have different edges. The return needs a source-owned slab edge, bearing and supported infill detail. |
| Ground Study | The 1050 mm rough slider opening and bare shifted stair are layout screens. The cased SpecSlide comparison falls short of 900 mm fitted clear. Track backing, parked assembly, fitted stair/rail and closure of a same-basis old opening remain to be bound. |

The [east section](east-section.svg) separates the nominal kitchen below the cap from the occupied concrete comparison. That comparison has a 4045 mm axis span, 70 mm projected floor-to-core overlap at the east edge and 95 mm gross between the slab soffit and the service trunk. An occupied cut at Y9450 loses that overlap to the window. The timber family has its own framing reservation and needs its own members and seats. See the [east receipt](east-section.json).

The [west section](west-section.svg) shows the 600 mm difference between the two aperture projections. In the occupied comparison, a slab in the lower landing's envelope would leave 1445 mm below its bare soffit. A 194 mm shoulder with its south finish flush to the nominal stair edge needs Y8264.5 as a zero-loss axis and leaves 27 mm gross before its masonry core starts. See the [west receipt](west-section.json).

The [Study receipt](study-interface.result.json) gives 876.3 mm for the largest listed SpecSlide row within 1050 mm rough. The separate Hawa section comparison screens at 950 mm with 772.5 mm gross west park. Its guide, track backing, pull and interference with the fitted stair remain to be supplied. The nominal compiler has no admitted physical aperture to use as an old slab cut.

The previous loft study would have needed one coordinated first-floor-to-loft section. That follow-up is superseded by the owner scope above. It needs the actual treads and landings, finished roof underside, supported first-floor opening and fitted rail and guard. Keep the main roof and use the retained-roof clearance bound to eliminate routes before detailing a carrying transition. A lower deck trial needs its ceiling and floor stack and confirmation that first-floor rooms still meet the brief. Where one deck overlies a first-floor walk, stacking both 2 m clearances with the 162 mm trial deck and 300 mm roof reserve falls short by 121.096 mm even at the ridge. The selected plan's overlap with that lower walk remains to be defined.

The [local platform comparison](local-platform.json) bounds one lower destination without cutting room area. Its 1100 mm square at +5200, X1575–2675 and Y6200–7300, sits in the earlier NORTH-200 opening. This separate trial has 2034.435 mm under the represented roof and 2834.313 mm over the lower stair. Moving it 1500 mm south creates a lower-route conflict in the same compiler. The pocket needs a connecting flight and a real bearing, and upright carry still fails before side and handling allowances. To keep the retained roof and room ceilings, a useful lower destination must fit within available voids. The nominal +6712 storage deck cannot serve that route.

The east receiver and west infill need a common revision before the plan reservation can become masonry. The 194 mm sensitivity needs a 9.5 mm north shift to meet the 900 mm allowance-adjusted target, or 34.5 mm to retain the full drawn corridor depth, before the other affected interfaces are rechecked.

For the shifted east section, test a north–south transfer at X7400 over the nominal court-north and garden-wall piers. Both land in the common X7200–7600 solid band. This offers testable end locations and keeps a new pier out of the kitchen. The collector joint, masonry and arch interfaces, actual end contacts and load pickup along the 1009.5 mm cap still need one finite design.

See [the stair work record](https://github.com/adamnoden/architecture/issues/1673) for coordination and [Approved Document K](https://www.gov.uk/government/publications/protection-from-falling-collision-and-impact-approved-document-k) for the walking screen's regulatory context.

## Replay

```sh
node --import tsx project/had/studies/north-corridor/proof.ts --design |
  node --import tsx scripts/compile-current-design.ts --bundle -
node --import tsx project/had/studies/north-corridor/requirements-proof.ts
node --test project/had/studies/north-corridor.test.mjs
```

The ordinary bundle returns candidate plan geometry and withdraws occupied service, water-event and stair correspondence from this source. The plan study also runs the existing finite occupation kernel with the candidate's partitions, doors and routes. The 15 plan obligations bind to that same native plan. Edits recompute local door and privacy evidence, preserve unrelated receipts and recover the original digests after undo. The roof, Study and support receipts retain their own stated source basis and their installed fields remain withheld. The [carry receipt](carry-screen.json) records the weather-face and finite landing bounds separately.
