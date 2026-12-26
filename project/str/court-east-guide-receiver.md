# Court west guide through P28 and P29

**Reject a compression-only two-head receiver for the reversible comparison.** Keep the floor, roof, four material seals and all service reservations unchanged. Neither this trial nor the [prior loaded study](court-east-loaded-bearing-decision.md) qualifies an installed bearing or releases the roof.

## One trial through the current floor

Use the [#1103 envelope](https://github.com/adamnoden/architecture/issues/1103#issuecomment-8084275063) at X4343.5–4413.5, Y8238–8818 mm. Its north chord centre Y8748 falls in the rear-W-end crossbeam junction of the loggia-W girder. P28 ends at Y8350. A full cap would need more than 488 mm extra length with 20 mm setting, or more than 492 mm including the 4 mm toe, before any development. Plan overlap with the girder supplies no anchorage.

For mass only, put two closed 70 × 140 rectangles on 440 mm centres inside that envelope. Use the existing mast wall thickness of 6 mm and the header diaphragm thickness of 12 mm for one 300 mm clear web. At 7,850 kg/m³ the 8,352 mm² bare section from Z−180 to 6840 weighs 460.254 kg. This is an explicit trial section. It excludes links, anchors and any allowance for stock availability, welds or actual stiffness.

The mast is 110.5 mm away from the proposed spine face. The top force at Z6840 is a mathematical end action. A finite shoe centred at 6824.5 would need a new coupled solution. No force is transplanted there. The Ø57.4 tool leaves 6.3 mm per side in 70 mm stock, short by 13.7 mm under independent 20 mm setting.

All 41 planks and 88 closures are checked in plan. Including 20 mm relative setting, 3 mm movement and a 4 mm toe leaves 0.6 mm to closure 87 and 0.75 mm to over-loggia/P1. Moving 1 mm south or east fails by 0.4 or 0.25 mm respectively. With adverse independent 20 mm settings for both objects, six plan envelopes conflict. At the shared Y interval the 127.5 mm slot between west-gallery-north/P1 and over-loggia/P1 would need 164 mm. No X translation alone recovers the 36.5 mm deficit. This is a conditional envelope check, separate from the retained co-form and connector limits.

The entire nominal rectangle is inside the retained upper rear-west-return structural core. The wall has no authored opening there. A formed slot, fire protection and thermal closure still need evidence. The nearest of the four MAT transitions begins 2592 mm beyond the spine. That separation gives no credit for seal movement or rail 4 withdrawal.

## Signed actions at girder top

Reverse the two existing 50 kN/mm comparison reactions at Z6680 and 6840 onto the independent receiver. For a simply supported 1825 mm span, take moments at P28. With compression positive, P29 normal equals (478 W − 1000 Mx) / 1825 and P28 takes the remainder of the bare weight W. The emitted yaw and weight eccentricity remain additional obligations. This is a necessary single-plane equilibrium check only.

| Control | Shear kN | Mx kNm | P28 kN | P29 kN |
|---|---:|---:|---:|---:|
| Pressure | −2.514 | +20.282 | +14.446 | −9.931 |
| Suction | +2.515 | −20.294 | −7.787 | +12.302 |

Both head normals in the existing foundation evidence are zero in both named suction states. Test zero preload separately for both directions. These controls are **not simultaneous house combinations**. Even filling the whole envelope with solid steel would still require 5.365 kN of hold-down at P29 under pressure, though suction alone would then have positive normals. No other house weight, tension shaft, crossbeam redistribution or rigid base is credited.

Require actual crossing cage, reinforcement, splice and form geometry, reversible connection and shaft resistance, same-state stiffness and rotation, and accessible supported capture before reconsideration. Retain the two-cheek equilibrium, pin float, stop, relief and supported 196.588/230 withdrawal holds. No smaller gap or shifted contact has been selected.

## Reproduction

Run from repository root with the locked runtime.

```sh
node project/str/studies/court-east-guide-receiver.mjs
node --test project/str/studies/court-east-guide-receiver.test.mjs
```

The recovered historical chain used an older source account. With the post-IAS working-house watch, the haunch, rail renewal, rail host, pin-first, loaded pin, loaded native and loaded interface producers regenerated 19 provenance fields. No engineering input, shared account or historical geometry was changed. Repeat their normal checks alongside the loaded section, joined base and court-east suites.
