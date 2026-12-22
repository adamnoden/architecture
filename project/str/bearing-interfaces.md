# Study and court · finite bearing interfaces

[Dimensioned sections](studies/bearing-interfaces.svg) · [Signed results](studies/bearing-interfaces.json) · [Native replay](studies/bearing-interfaces-proof.ts)

**The full Study flange can fit in projection, but the proposed local host consumes the finish allowance. At the court, retain the eccentric action in any next joint model.** Moving the mineral header to the beam axis breaks both core coverage and drainage geometry. These are conditional comparisons in mm. They change no floor level, roof, loft provision, room or published design.

## Study · keep all of the contact

The [previous section](stair-south-base.md) fixes A (2942.5, 2650) and X2868.85–3016.15 / Y2580–2720. For each interface, independent ±1 placement of both bodies gives 2 relative movement either way. Add 4 per dimension at each step. With free centring the geometric minima are 151.3 × 144 pad and 155.3 × 148 host. These minima say nothing about pressure or edge distance. With host west fixed at J and pad west at J+2, the minimum X lengths rise to 198.65 and 202.65 respectively.

Retain the 300 length. The original west edge would miss by 2. Shift the pad east 2 to X2819.5–3119.5, widen to Y2578–2722 and give it a 304 × 148 hard host X2817.5–3121.5 / Y2576–2724. The worst flange-to-pad X margins are 47.35 and 101.35, both Y margins zero. All worst pad-to-host margins are zero. A 143 pad or 147 host loses 0.5 each side at the adverse setting. A is now 27 west of pad centre. No reduced contact or previous pressure is carried forward.

The 215 starter leaves 33.5 on either Y side nominally. The X ends coincide at J on the west. Independent ±1 host and starter placements could still miss by 2 there. Locate that end or prove an actual bonded return before assuming continuous bearing. Resolve the pad depth, bedding, splitting restraint and connection for the chosen upper floor. The historical steel FFL3800 terminal is a plan source only. The separate FFL3450 RC reference supplies no corresponding seat.

### Can the finished planes stay fixed?

The [occupied walls](../had/studies/water-replan.json), [ground room split](../had/studies/inhabited-service-rooms.mjs) and [dry lining schedule](../mat/studies/interiors-whole-house-assembly.json) place Study south at Y2553 and protected circulation north at Y2747. The north face is exposed only east of the L-return finish X2914.5. The local widening ends 181.5 before cloak-west's X3303 finish. At A both exposed faces use W-D. Each loses 4 of 27, leaving 23.

| Per face | Required | Spare |
|---|---:|---:|
| Named 10 scratch + 10 float + 4 finish + 1 preparation + 2 fit | 27 | −4 |
| Named lime alone | 24 | −1 |
| Trial 10 + 8 + 2 plus existing 1 + 2 territories | 23 | 0 |
| Extra 1 in any coat or additional preparation | 24 | −1 |

[Cornish Lime CLM28, issue 3](https://cornishlime.co.uk/wp-content/uploads/2018/04/Cornish-Lime-CLM28-Data-Sheet.pdf) gives 10–12 scratch and 8–10 float on suitably prepared backgrounds, with separate dubbing out where necessary. [CLM66, issue 2](https://cornishlime.co.uk/wp-content/uploads/2018/04/Cornish-Lime-CLM66-Data-Sheet.pdf) targets **2 total** in two tight layers, maximum 3, over a float already brought to plane. Both read 22 December 2026. These are application targets only. The retained preparation allowance does not qualify a BEECK finish over that combination.

A 1 host shift toward a fixed face leaves 22 there. Preserving the full 2 fit allowance then fails by 1. Spending part of that allowance needs a defined tolerance budget. Demonstrate the mixed substrate, suction, key, curing, movement, protected lining performance and transition back to 27 on a finite sample. Any extra depth for harling, levelling or mesh breaks nominal fit. Keep services dry and accessible without embedding them or chasing either face.

## Court · separate the cut, the strip and the action

The [retained heel](east-heel.md) gives core X8012.5–8152.5. The [ground grid](studies/current-house-grid.json) has court-E X7650–8250 / Y3950–8050 / Z−630..−180. Core margins are 362.5 and 97.5. P36 (7950, 6100) has the same X bounds, Y5775–6425 and top −180. Count the shared footprint once. Passage-S starts at X9300, 1050 beyond the east beam edge. No named transverse grid member intersects the checked band here.

For one downward kN at core centre take Fz = −1, Mx = (6100 − Y)/1000 and My = (8082.5 − 7950)/1000 about P36. The [native transport](../../compiler/reference-house/current-design/structural-floor-interfaces.ts) gives **My +0.1325 kNm** and even the core edges give +0.0625 to +0.2025. These are transported external actions, with opposite balancing demand on an isolated body. There is no inferred P36 reaction or allocated beam torque.

| 250 strip centre Y | Mx kNm per kN | Within court Y5865–6135 | Worst ±10 Y |
|---|---:|---:|---:|
| 5972.645 | +0.127354516 | 232.645 | 222.645 |
| 6125 | −0.025 | 135 | 125 |

The full-ring exclusion is an along-wall screen. Both strips project beyond it. In the retained section even the highest FIRST trial crown Z6515 is 107.406 below the minimum raw roof underside, so projection alone cannot establish heel collision. No lifted roof datum enters this comparison.

### Keep the water path visible

The [MAT straight section](../mat/studies/floor-pour-boundary.results.json) is at Y5900, 72.645 south of the shifted centre. It supplies one nominal body only. Weather X7750–7852.5, drained gap to 7902.5, glass to 8012.5, core to 8152.5 and occupied finish to 8179.5. Header X7975–8190 at Z−180..−30 leaves 72.5 glass. Its 37.5 west shift is the contact limit. Another 1 misses 1. Shifting 132.5 instead gives X7842.5–8057.5, misses 95 of core, consumes the glass and 50 gap, and enters the weather leaf by 10.

At the straight cut the measured drop below the inner band to slab top is zero. The [separate court intake covers](../had/studies/court-intake-figure.mjs) starting Y6300 supply no proof of drainage here. Next draw the finite eccentric wall-to-grid joint with actual bearing beds and reinforcement, the non-plastic damp break, tray falls and returns, stops, weeps, end drain and accessible outlet. Establish the local arch/spandrel path, moisture continuity and restraint before assigning load or approving a detail.

Run `node --import tsx project/str/studies/bearing-interfaces-proof.ts --check` and `node --test project/str/studies/bearing-interfaces.test.mjs`. The first command replays both predecessors. Use `--write` to refresh only this pair of review artifacts.
