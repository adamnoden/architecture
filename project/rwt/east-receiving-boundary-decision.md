# East receiving boundary decision

15 December 2026. Current source baseline `5c3633b0a45061d7a59423e16f4c57b0ec621a04`; bounded successor to the [warning comparison](water-failure-comparison.md#east-outlet-warning-decision-13-december-2026). This record closes the design choice by rejection; it does not close the broad receiving/access hold in [#1674](https://github.com/adamnoden/architecture/issues/1674).

The [20 December receiving and access section](east-receiving-site-section.md) adds the finite downstream sight reservation, separate flood and exit limits, and a drainable high-floor comparison at the same outlet elevation.

Reject the shared receiving arrangement. Choose the smallest change that addresses its common failure: after the emergency outlet at X20100, divert its water into a distinct, nonconnecting receiving corridor and receiving territory. Retain the ordinary low outlet in its own corridor. Do not adopt a numerical plan spacing: separation is continuous hydraulic separation through the receiving boundary, including floors, walls, ends, levels and flood connections. No site outfall is selected by this decision.

At X20100 the emergency band is Y6125–6725 and the ordinary band is Y7275–7675. Their 550 mm plan gap does not prove separation. A continuous divider could only qualify with a closed bottom, joined ends and side containment through every possible reconnection, plus independently bounded stages beyond it. A divider ending in a shared trench, chamber or flooded ground simply moves the common failure downstream. The hypothetical 100 mm divider is not adopted: at shared stage Z−1739 its trial crest at Z−1740 is overtopped by 1 mm, while the emergency outlet loses its strict free-discharge boundary at Z−1760 by 21 mm. Raising that crest alone cannot restore the outlet's free discharge. Prefer the separate emergency receiving route because it removes this shared boundary rather than enlarging its local wall.

Check three faults separately. A blocked low route must leave the emergency route available at its assigned event. A blocked emergency route must reject emergency availability, regardless of ordinary operation. A shared downstream obstruction or common flood connection must reject independence. Trace the first reconnection and its controlling level, not just capacity at design flow. Equality at a required strict crest or free-discharge limit rejects.

This decision does not close warning before harm. The trial warning lip is at X16800/Y6125–6725/Z−1515, observed from feet (16935,7725,0) and eye Z1500. The declared sight fan and closed-cover approach screen can be clear without proving reliable fault wetting, discrimination from ordinary rain or safe installed access. Current source still leaves both qualified warning and first harmful wetting null. The HAD east service portal is at X12000, finished Y6300–7500, with walking deck Z0 and no authored sill. Its wet arch bed is not a dry sill. Bind the lowest connected susceptible joint/opening, its spill path and adverse tolerances before computing warning margin.

Keep inspection and clearing on the dry side, above the wet routes. The deck underside at Z−180 leaves only 1070 mm above declared fault water Z−1250; human entry below it is rejected. Author independent removable inspection/clearing openings for both mouths, apron and the full separated downstream controls. Specify cover removal, tools, captured debris and first rest without cutting permanent fabric or occupying the escape strip. Existing sources do not yet locate these critical access openings.

The proposed dry route is not installed or site-proved. Existing rack feet leave 600 mm clear and clip an R300 worker on Y7775 by 25 mm; the comparison shifts the whole rack, fixings and pad 75 mm north to reserve Y7450–8100 = 650 mm. The proposed upper landing is X16200–17400/Y7325–9400/Z0; its 900 mm clear stair at Y8350–9250 uses twelve 150 mm rises and eleven 300 mm goings, reaching a lower landing ending X21900/Z−1800. The 650 mm plan gap to wet corridor Y7700 is a comparison, not proof of dry escape under flooding. Survey and bind the lower landing and onward exit outside both flood domains.

The compiler must derive route connectivity and separating surfaces from versioned source geometry. Divider/outlet/receiver edits withdraw independence and affected hydraulic, warning and threshold results until recomputed. Missing bottom/end geometry, an unbound opening or downstream stage, or an intersecting/common obstruction yields an explicit withheld or rejected result; a gap and two outlet IDs cannot earn a pass. Preserve unchanged upstream controls without reopening the short catch-pipe lane.

Required bounds remain explicit: emergency terminal downstream water must stay strictly below Z−1760; the upstream native reference mouths at X16000 use receiving water at or below Z−1600 for their own comparison. That is not a downstream bound for the low terminal at X20100, whose receiving bed and stage remain unbound. At each separating boundary its lowest crest must exceed the adverse water stage plus the separately qualified splash/wave/movement/construction allowance, with continuous bottom and end closure. The site must supply level and connectivity measurements for both receiving corridors, their worst connected flood/backwater stages, the dry lower landing and onward exit. Site information is not the only outstanding input: building-side first harm, reliable warning wetting and dry-side inspection geometry are still unbound.

This selects a required geometric revision, not an approved constructed solution or an invented site discharge.


## Checked boundary and handoff

The unchanged local screen at declared tail Z−1800 has +40 mm free-discharge reserve. Shared Z−1739 changes that comparison to −21 mm. The chosen separation has **no earned after-margin** until its independent receiving stage is bound; the necessary condition is positive reserve against the strict Z−1760 limit. Z−1761 gives +1 mm only in the integer sensitivity, not as a selected site level or adequate construction tolerance.

| Case | First controlling result | Decision |
| --- | --- | --- |
| High route fully blocked | Zero credited emergency capacity; no invented equilibrium stage | Reject emergency availability; ordinary operation does not prove safe backup |
| Low route blocked | Full 4.43895 L/s adverse event requires chamber stage strictly between Z−1693.690761 and Z−1633.066727 and tail below Z−1760 | Withhold: high receiving route remains unbound |
| Shared flood | Free discharge first fails at Z−1760, before trial crest Z−1740 is reached | Reject common reception; at Z−1739 margins are −21 mm outlet / −1 mm divider |
| Shared drain/trench/chamber/outfall obstruction | Common downstream failure regardless of declared low stage | Reject independence and emergency availability |

`studies/east-ground-downstream.json` owns the explicit missing continuation, separator, opening, egress and clearing references plus the labelled rejected sensitivity. The method in `studies/east-ground-downstream.mjs` is a bounded falsifier: it detects known finite end/bottom/crest bypasses and shared objects, but cannot award independence to different names, rectangles or truthy fields. Unknown geometry remains unknown. It deliberately has no positive route-admission branch. Warning visibility continues to use the existing authored sight/support method; first-harm and dry-exit margins remain null. A nominal closed separator in the regression is synthetic mutation evidence, never an adopted detail.

The existing `eastGroundReceiving` compiler stage consumes this contract through its optional warning comparison. `downstreamFailure` supports `high-blocked`, `low-blocked` and `shared-obstruction`; `shared-flood` is a reproducible replay combining common obstruction with the declared adverse stage. The hydraulic result remains the original positive-width local screen: under a blocked-high scenario it earns no emergency capacity. No second engine or browser capability is introduced.

Both new source and checker enter the warning source digest. Editing a divider or outlet rejects a previously saved digest. Explicit refresh recomputes the changed result. The isolated compiler regression proves a shortened divider end of 1 mm changes its bypass margin 0 → 1 mm and rejects; a 1 mm outlet-width reduction changes mouth gap 550 → 551 mm while independence stays withheld. Native upstream schedule, basin containment, source receipt and drawings remain equal. A roof/layout change still withdraws current-stage applicability under the existing compiler contract. Missing or malformed mouth references fail explicitly; a missing unrelated join cannot hide a known bypass.

The [dimensioned plan, terminal section and failure diagram](studies/.private/east-receiving-boundary.svg) are retained as a private comparison. The dot directory is excluded by the existing public gallery collector. Public gallery entries and asset bytes remain unchanged; no public drawing or book admission follows this decision.

Reproduce from repository root:

```sh
node --test project/rwt/studies/east-ground-downstream.test.mjs
node --import tsx --test compiler/reference-house/current-design-east-ground-downstream.test.ts compiler/reference-house/current-design-east-ground-warning.test.ts
node project/rwt/studies/east-ground-downstream-sweep.mjs --repo . --downstream project/rwt/studies/east-ground-downstream.json --chamber -1663
python3 project/rwt/studies/east-boundary-rejection.py --evidence project/rwt/studies/.private/east-ground-downstream-sweep.json --check
node --import tsx project/rwt/studies/east-ground-warning-replay.ts shared-flood > /tmp/east-shared-flood.json
node --import tsx scripts/compile-current-design.ts --bundle /tmp/east-shared-flood.json
```

For deliberate regeneration after an owning source edit, write a new sweep with `--write project/rwt/studies/.private/east-ground-downstream-sweep.json`, inspect the changed bounds, then run the drawing command without `--check`. The renderer rejects stale method/geometry evidence. Its geometry and level labels derive from those inputs.

Remaining computational debt is the absent physical receiving continuation and its supported representation, not an invitation to fill nulls with guessed terrain. The minimum next design input is a continuous independent emergency receiving corridor from X20100, its bounded flood/backwater domain and dry inspection edge; ordinary route bed/stage, lowest connected susceptible opening, reliable warning and dry escape must be coordinated with it. The current broad packet remains held for that evidence. The short catch-pipe, roof, stair and Study lanes are unchanged.


The ordinary CI gate detected the global implementation receipt held by eight active saved documents. After independent applicability review, each refresh changes only the binding for `compiler/reference-house/current-design/east-ground-warning.ts`; their design, authored stages and defaults remain identical. The working-house source-account pin follows its changed document blob. Two lighting receipts change only their saved-document digest; the saved Study plate views also refresh only their document and source-bindings digests. Their plan digest and all physical results remain identical, as do all nine dependent Study/lining SVGs. Six fresh ordinary CLI replays (three native RWT, three Plant exchange) reproduce all prior result JSON and drawing bytes. Their provenance sidecars now pin the replayed document hashes and distinguish the code baseline from the reviewed metadata refresh. This is required source reconciliation, not a new Study or Plant design.

The private plate also follows the finite mouth width rather than the wider channel band. A 600 → 599 mm terminal edit draws the same 550 → 551 mm gap computed by the compiler, and a report carrying the old mouth geometry rejects even when its other source hashes match. The current full-width plate and hydraulic sweep remain unchanged.
