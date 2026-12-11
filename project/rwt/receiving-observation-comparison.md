# East receiving fault observation

**11 December 2026. Owner-directed pre-site comparison under RWT-FAILURE-REPLAY.** Starting main is `bed78169f6e509ba472f02a313d95fafaf35047e`. This comparison starts at the E ground outlet. It changes neither the roof seat, stair, browser editor nor the independent compiler-export lane.

**Prefer an exposed target in the high apron, viewed from a deliberately located dry standing place. Do not cut an inspection hole through the existing deck merely to make the hidden mouths visible.** An exposed target can preserve the deck and occupied strip while showing that the exceptional high route is carrying water. Its position, guard and approach must be drawn together. Neither the word “daylight” at X16000 nor empty space in plan establishes visibility. Warning before damage remains withheld because the first connected harmful entry is not authored.

## Sources and their limits

All coordinates and levels are millimetres in the occupied HAD house datum, ground finished floor Z0. The nominal Georgian house is a separate source; it supplies no missing sill or receiving level here.

| Owning source | Exact baseline Git blob | What it supplies |
| --- | --- | --- |
| `studies/selected-receiving-interface.json` | `847eecc74b95fc189dab3f45e02f54cdb41c6d29` | E basin, chute, conditional ordinary/fault water limits, two external receiving territories, null qualified first harm. Its original full-width spill reservation is not the later two-mouth detail. |
| `studies/east-ground-outfall.mjs` | `85fc0521a066d24570806238407189edbbacb8df` | Later 400 ordinary / 1100 high-crest comparison, head method, deck and proposed landing/stair reservations. Its hydraulic reach ends at X16000. |
| `../had/studies/receiver-selection.json` | `f43ca5bc2bb8d5800d80c2dd6951ac7c3f5e8354` | Current permanent west receiver; separate assigned duties 3.60375 and 4.43895 L/s; `limits.firstSusceptible:null`. |
| `../had/studies/water-replan.json` | `089f0dac2f2e89272dc2ea85a10c2208f2fd797d` | Retained occupied geometry, service portal, deck and release route. Historical wet pans are superseded by the current receiver selection. |
| `../mat/studies/plant-threshold.json` | `58c0c78aa8985d4299c8d8b8750e55c98a129de2` | Separate plant dock opening and local drain event. This is not an E-basin first-harm level. |
| `studies/selected-water-event.mjs` | `de40b284d0891a17180401c51581107a3e6b54db` | Existing current-intake reader and separate qualified-first-harm / physical-admission boundaries. |

The high lane is Y6125–7225 and the low lane Y7275–7675. The deck continues to X16200. Both X16000 mouths therefore sit beneath it. The proposed upper landing starts at X16200 and Y7325, covering most of the low lane farther out. The middle of the high apron near X16800/Y6675 is a potentially exposed wet target; it is not a standing place. The earlier sources reserve lined continuation to X17400 but do not author the X16800 apron profile or local water stage. Any newly drawn extension is a labelled design proposal, not recovered existing geometry.

## The proposed section and standing place

The authored comparison is [east-ground-observation.json](studies/east-ground-observation.json), section `RWT-EAST-OBS-X16800`. That versioned input owns these values; the table is its inspection key, not another geometry source.

| Component ID | Proposed geometry and role |
| --- | --- |
| `E-HIGH-APRON-EXPOSED` | New lined continuation from X16000/Z−1725 to X17400/Z−1795, clear Y6125–7225. Its 1:20 profile derives target bed Z−1765 at X16800. No target water stage is inferred. |
| `E-HIGH-APRON-WET-WITNESS` | Target X16800/Y6675, middle of the high lane. Minimum visible wet depth remains null. Normal rain, splash, deposits or standing tailwater may defeat the intended normal-dry / exceptional-wet distinction. |
| `E-OBS-UPPER-LANDING` | Feet (16800,7725,0), R300 body with 5 mm body tolerance; eye 1500 above feet with ±50 height and ±25 XY comparison envelope. This is a standing observer comparison, not seated access or a universal eye height. |
| `E-OBS-CLOSED-UPPER-APPROACH` | Source release station (13100,7800,0), then Y7775 via X15775 and X16500, ending 50 south at the standing point. All rated walking covers closed; E assembled; temporary rack, staging and active service loads absent. No ground approach or active-maintenance observation is credited. |
| `E-OBS-SOUTH-GUARD` | Y7325, toe Z0–100, top rail Z1075–1125; 16 mm vertical bars include X16755 and X16845, leaving the deliberately aligned 74 mm central gap. No intermediate horizontal rail. Solid tolerance 5 mm. A moved bar, opaque panel or added middle rail can invalidate the view. |
| `E-OBS-PORTAL-RESERVATIONS` | Beam lines X16200 and X17400; pier centres Y5900 and Y9350, outside the wet continuation. Complete foundations are unknown. These are spatial/load-path reservations, not selected or rated members. |

The guard remains between observer and wet target. Its open infill permits the view without exposing an unguarded deck hole. The proposed north pier face is only 50 mm south of goods territory Y9450; actual foundations, fixing projections or larger members can invalidate that service clearance. The check must reserve the goods lift, cartridge stage and hoist movements from the same input, then withhold active-maintenance observation rather than treating a noncollision in the closed-cover state as permission for every operation.

The geometric check and dimensioned plan/section must consume this same input and the same derived ray. They can establish bounded approach/visibility facts. They cannot supply the absent X16800 water stage, visible wet-depth threshold or first-harm level.

## The hydraulic event that can be replayed

The native method compares a rectangular channel's critical control and maximum tailwater plus a bounded loss budget. The high crest calculation uses critical depth plus velocity head and an additional local-loss head, with a 5 mm adverse level. This is a bounded energy comparison, not a falling-jet, splash, jump or transient solver. `faultWater` is the required basin stage; it is not water at the observation target.

At the E basin, the ordinary limit is −1400 and declared fault limit −1250. The source requires far-end water no higher than −1600 at **X16000**. The bed runs −1650 at X14500 to −1725 at X16000. That boundary level must not be copied to X16800. At maximum tailwater the source retains 50 mm static water above the basin bed; no drain-dry storage is credited.

| State at the same E receiving route | 3.60375 L/s | 4.43895 L/s | Meaning |
| --- | ---: | ---: | --- |
| Ordinary, 400 mm clear | −1574.220 | −1571.669 | Required basin level; compare with −1400. |
| Ordinary, 200 mm clear after obstruction | −1560.375 | −1549.157 | Required basin level; reserves 160.375 / 149.157 to −1400. |
| Ordinary fully blocked; 550 mm high crest remains clear | −1262.286 | −1257.409 | Required basin level; reserves only 12.286 / 7.409 to declared −1250. |
| Ordinary fully blocked; only 400 mm high crest clear | −1254.548 | **−1248.518** | Larger event exceeds declared −1250 by 1.482. Reject this adverse comparison. |
| Both ground mouths blocked, or common flood submerges them | Unknown | Unknown | E is unavailable. No finite safe stage, storage or time-to-harm is supplied by this method. |

The two source duties are alternatives: whole inward-roof/court event and the separate N-renewal contingency. They are not summed. The 4.43895 L/s contingency governs this arithmetic. Neither duty includes the outer roof or the plant threshold's separate local discharges. A green energy comparison cannot enlarge that duty scope.

The high crest is −1300; the source assumes no co-flow through the plugged ordinary opening. Once high-route delivery is actually established, water in the exposed high target can indicate exceptional flow. The present arithmetic does not calculate the first visible film, travel time or detectable depth there. A sightline to a dry bed alone does not prove a useful fault signal.

**A permitted normal-state counterexample remains:** the proposed target bed −1765 is 165 mm below the allowed X16000 tailwater −1600. The source does not exclude that water extending into the exposed continuation. Consequently, normal standing tailwater could wet the target while the low outlet still operates. This does not assign −1600 to X16800; it shows why the missing local boundary matters. The current candidate earns a view of the high route, not reliable normal-dry / blocked-wet discrimination. A raised exposed witness above the maximum communicated normal water is a possible further comparison, but changes the high-route control and must rerun the joined head calculation; it is not a cosmetic change to the drawing.

## Why the exposed target is preferable to a deck opening

| Arrangement | Useful property | Cost or hold |
| --- | --- | --- |
| Exposed high-apron target, independently guarded dry view | Leaves the existing mouths and deck intact; can show exceptional high-route flow without looking below a closed deck. The target is outside the occupied standing footprint. | Requires an authored apron profile, visible target area, dry route and standing place, guard/support sightline and proof the same event actually wets it. |
| New deck inspection opening above a mouth | Could expose the mouth directly if its geometry and cover permit. | Cuts a deck already used for service movements, needs captured cover and guard, and must avoid loaded track and occupied escape strip. No such opening is currently sourced. An open hole is neither a dry standing place nor proof of visible water. |
| Side view from unspecified open land | Can appear clear in plan. | Reject as evidence until approach grade, wet territory, body clearance, guard and supports are drawn in section. |

The source already prohibits workers beneath the deck: its underside at −180 is only 1070 above declared fault water. No blind reach, wet-flume entry or below-deck observation is credited. Inspection and clearing are separate operations: isolate E, demonstrate N and protect the dry walkout before releasing a blocked part.

## Actual first-harm ledger

No source identifies a lowest vulnerable opening on this E-ground event with a complete ID, XYZ, installed tolerance and connected flood route. Preserve that absence rather than choosing the lowest convenient number.

| Source feature | Located information | Missing connection or threshold |
| --- | --- | --- |
| E receiving interface | `qualifiedFirstHarm:null`; posts at X13500/Y6350 and Y7450 | Susceptible joints/penetrations, post Z, footing territory, first harmful wetting and tolerance are not specified. |
| `east-outdoor-water-portal` | Outer-east wall plane X12000; raw Y6273–7527, finished Y6300–7500 | No sill/invert or adverse installed tolerance; no connected E-pool spill path proving it is first. |
| `plant-replacement` | Outer-east opening, centre Y4600; plant source clear Y4100–5100, service top Z0 | No first harmful entry level or connected flood route from the E pool. |
| Plant local collector | X12030–12130 / Y3800–5350; invert −120 south to −101 north, relief crest −95, dry backdam −20 | These are local drainage geometry for the separate 0.4851 L/s event, not proof of harm or an E-ground threshold. |
| Occupied court protective assembly | `constructed Nshoe/portalcollar/weep + southsill geometric crest`, Z+15; court south weeps Z−5 | Upstream court event and unqualified protective geometry; not a surveyed E receiving-pool threshold. Qualified first susceptible remains null. |

**One resolving drawing:** produce a continuous E-receiver-to-house flood-path plan and section in this datum, starting at both mouths and the proposed target. Give every potentially lower connected entry—portal/door sill, liner or retained-post collar, service penetration and exposed susceptible joint—a stable ID, XYZ, adverse installed tolerance and wet-path connection. Include retaining/divider/channel joins and the first uncontrolled escape. Rank only connected harmful entries; distinguish designed drains and harmless wet surfaces. That one coordinated drawing can establish which opening is reached first, or explicitly show no defined entry before an uncontrolled external escape. Physical wetting qualification remains distinct from its geometric level.

## Commands observed and hold conditions

The following native replay was run successfully on the pinned main:

```sh
node project/rwt/studies/east-ground-outfall.mjs
```

The adverse 400 mm high-crest calculation reused the same exported method; it did not create another solver:

```sh
node --input-type=module <<'JS'
import { eastGround, lane } from './project/rwt/studies/east-ground-outfall.mjs';
const { wet } = eastGround();
for (const event of wet.flows) {
  const channel = lane(event.flowLps, 400, wet.bed, wet.endBed, wet.tail, 1500);
  const basinWaterMm = wet.crest + 5 + 2 * channel.yc;
  console.log({ flowLps: event.flowLps, basinWaterMm,
    reserveToDeclaredFaultMm: -1250 - basinWaterMm });
}
JS
```

These commands establish only the recorded native arithmetic. The ordinary saved-document replays and compiler visibility/dry-access checks belong to the integrated candidate's execution evidence; a command listed as a reproduction instruction is not a claimed observed pass.

Retain these explicit holds:

1. Do not claim warning before harm while the connected first-harm inventory or tolerance is unknown.
2. Do not claim the high target is wet merely from its position in plan. Establish the proposed profile and actual event delivery without copying the X16000 water level.
3. Do not credit a standing place or approach inside the event wet envelope; test body footprint, guard, posts, supports and service movement reservations together.
4. Do not credit a sightline through an opaque guard, toe board, deck edge or unspecified gap. Both drawings and checks must consume the same proposed geometry.
5. Keep retaining continuity, splash/air/jump, wave/movement/construction allowance, support/erosion, common flooding and downstream disposal unqualified until their named evidence exists. A lower-rim or hidden-target replay must withdraw the corresponding earlier evidence.
6. Keep E unavailable if both mouths or its external receiver are closed. Do not convert an unobserved state into a safe state or start route-dependent maintenance on it.

This comparison can decide and test the pre-site observation arrangement before a plot is selected. It grants no drainage, construction, physical-event or whole-route admission.
