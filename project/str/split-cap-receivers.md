# Separate seats at the eastern arch and door

This pre-site trial tests the [split north–south floor](steel-precast-east-strip.md) using its occupied openings and steel/precast settings. Keep the earlier stock comparison as the control.

**Reject a simple end cut. Develop separate seats under a common T-shaped top plate, with positive erection restraint.** The existing two 254.6 mm flanges intersect by 127.3 × 254.6 mm. Cutting the transverse member back to X9452.3 for 25 mm clearance would leave 197.7 mm before the arch, losing the 300 mm seat. Shortening the west end without replacing the loads there also abandons the wall and closure strips.

In this trial the door stays at Y2750–3650 and the arch stays at X9650–10925. Retain the 700 mm floor zone. Substitute the existing 203 × 102 × 23 UB section for the service head from Y2400 to 4000. Centre the 101.8 mm flange at X9285 on a 110 mm bed at X9230–9340. Both 300 mm end beds clear the door. Step the north bearing down on its east side to leave the neighbouring arch seat clear. Start the 254 × 254 × 73 UC at X9350 and carry it to X11661.6. Keep the eastern 300 mm arch seat at X10925–11225. The eastern 436.6 mm now overhangs the last seat. The old steel and separate tail reactions are replaced, never added.

The nominal 300 mm west seat at X9350–9650 clears the stepped door bed by 10 mm, but its Y3630–3770 width intersects the door core projection by **20 × 20 mm** at X9350–9370, Y3630–3650. The [occupied ground walls](../had/studies/water-replan.json) give plan holes here. They establish neither a void at seat elevation nor an intervening solid transfer. Keep that full seat as a conditional control only, with 25.466 kN G and 5.076 kN Q at X9500 pending a joined section.

Exclude all support above that projection in the trial below. The contiguous full-width rectangle shrinks to **280 × 140 mm** at X9370–9650, leaving 20 mm of the UC projecting west of the bed and 30 mm between beds. This loses 20 mm of the stock bearing requirement. The members clear by 14.1 mm, **10.9 mm short** of the 25 mm side allowance used for the trim check. A trial 4 mm relative flange setting error fits the 4.1 mm lip on each side of the UB. Opposing 4 mm bed errors leave 22 mm between trial seats and just 2 mm for the full-seat control. At 5 mm per side this comparison fails. The 110 mm seat is a new local step within the existing core. Its setting, substrate, joint, movement and fire protection are unresolved.

Use a single proposed 20 mm steel plate at Z3445–3465. Its two disjoint plan rectangles are X9230–9370 over the full service head and X9370–11661.6 over Y3572.7–3827.3. This keeps the existing floor bearing level, including 75 mm of gallery bearing in the adverse sampled placement. Below the UC, 20.9 mm remains after the 70 mm soffit reserve. With 7850 kg/m³ assumed for the plate, steel stock increases by 43.1 kg. The comparison stops at the four new bearing reactions. Changes below those cuts, including masonry quantities and packing, are outside that mass difference.

### Where the loads go

The [junction comparison](studies/split-cap-receivers.ts) takes the ordinary split known-gravity ledger without upper-wall edits. The west 50 mm of the former cap contains 0.6903 kN G and 0.0102 kN Q from the wall and three closures. Split their individual resultants across the plate between the UB axis at X9285 and a line on the UC at X9370. The door leg of the plate bears on the UB for its selfweight. The remaining cap entries, including the eastern tail, travel to the two arch seats. These are trial force paths. Actual contact distribution across the plate, local bending, end restraints, connections and the cantilever still need design.

| Receiver centre X/Y, mm | G, kN | Q, kN |
|---|---:|---:|
| Door south 9285/2550 | 10.096 | 1.025 |
| Door north 9285/3850 | 15.252 | 1.612 |
| Arch west 9510/3700 | 25.629 | 5.109 |
| Arch east 11075/3700 | 44.778 | 9.154 |

The floor ledger changes from 1143.166 to 1143.589 kN G at unchanged 218.281 kN Q. Vertical force and both plan first moments balance for every origin to within 10⁻⁹ kN or kNm **with the unresolved couples retained**. Signed transverse first moments G/Q are +0.232/−0.013 kNm at the service head and −0.210/−0.097 kNm at the arch head. The new reactions are conditional demands. No masonry capacity, roof load, joint stiffness or installed transfer is credited.

### Erection governs the choice

On the existing two signed placement challenges, the bare shortened UC reaches −71.204 mm eccentricity against a 70 mm half-core. Even assigning the whole transverse part of the plate to the cap before placing the units gives −66.768 mm at 20 mm thickness. A 4 mm adverse offset of the bed then loses equilibrium by 0.768 mm. A 5 mm plate fails even on centre. A 30 mm plate leaves only 1.249 mm to the edge after that offset and 10.9 mm at the soffit. At 45 mm thickness the soffit fails by 4.1 mm. Buying stability with extra weight leaves little reserve. Resolve restraint, the stock bearing and clearance shortfalls and the physical stepped bearing before carrying these seats into the house. The 4 mm offset checks the whole resultant against the bed only. It does not establish tolerance compatibility at the joints.

Replay the study with `node --import tsx --test compiler/reference-house/current-design-east-ns-precast.test.ts`. The unchanged source comparison still reports the original clash. The study makes no change to the shared floor model, occupied house or archived roof.
