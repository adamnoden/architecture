# Two transverse rails over the service bridge

**Retain for a seated-joint comparison only.** A complete pair of bearing lines removes the nominal steel clash and admits a compression equilibrium in the 700 mm floor. Lose just the east-south seat and the first south P2 plank needs at least **0.6124 kNm** from another path at the source bearing centroids. Even freeing both plank end resultants leaves a **0.09077 kNm** deficit. Before crediting this option, demonstrate all four rail seats in contact through the lift and first placements, or supply a detailed joint or temporary support carrying that counter-moment. Closure grout and a future diaphragm cannot help the first plank.

Run `node --test project/str/studies/twin-line-head.test.mjs`. The source in [twin-line-head.ts](studies/twin-line-head.ts) uses the ordinary /8 steel and precast case at 08c7a899 with the split masonry service spine. It leaves the adopted house and all compiler outputs unchanged. Dimensions below are mm. G and Q are in kN.

## One physical arrangement

Keep the two openings. The plant arch spans X9650–10925 at Y3700 and the spine door spans Y2750–3650 at X9300. Replace both coplanar heads and the transverse tails. The two fixed 20 thick plate legs at Z3445–3465 cover X9230–9370 Y2400–4000 and X9370–11661.6 Y3572.7–3827.3. Retain the 10 plank bed above.

| Part | Position | Vertical extent |
| --- | --- | --- |
| Two 42 wide fabricated boxes | X9240–11727.5 on Y3600 and 3800 | 3285–3445 |
| Four 100 × 20 rail seats | X9300 and 11667.5 at both lines | 3275–3285 |
| Three hollow risers on bridge | X9250–9350, Y2410–3534, 3666–3734 and 3866–3990 | 3275–3445 |
| Service bridge | X9240–9360 Y2400–4000 | 3185–3275 |
| Four 20 × 300 bridge strips | X9262.5 and 9337.5 on both door pads | 3175–3185 |
| Door pads | Full 140 core at Y2410–2710 and 3690–3990 | 2975–3175 |
| East pad | X11597.5–11737.5 Y3550–3850 | 3075–3275 |

The 19 occupied envelopes are disjoint in volume. All stock except the fixed T plate takes ±4 horizontal setting. Full-core pads move along their walls only. Bridge strips share pad Y. The swept door beds stay 36 short of the aperture, the east pad 46 short of the replacement door. The segmental extrados from the joined water-replan controls leaves 105.24 below the nearest door pad. The bridge leaves 15 above the 3100 ceiling plus 70 reserve. Rail outer edges have only 2.3 inside the plate width and the smallest independent strip end allowance is 2. These are proposed tolerances. No vertical bedding accuracy, fire protection, weld access, masonry pocket sequencing or retained lintel detail has been proved.

## Transfer and demand

Intersect the two plate legs with all 43 units, closures and gross upper cores. Seven units, thirteen closures and three cores enter. Two contacts split at the leg boundary. Partition the final 65 of south-east-front/P2, 5 of closure-48 and 70 of bed3-north-main out of their WC cuts. They transfer 0.401798, 0.042201 and 0.902720 G respectively. The residual WC cuts retain their own centroids. The 0.992924 G outer-east wall junction remains in the floor ledger once and is included in the east pad demand. Its local transfer through the head zone is still required.

Allocate transverse entries between the rail lines by their actual Y, then to each end by X. West reactions enter the bridge alongside the direct spine rows, then divide by pad Y and strip X. This is a signed equilibrium allocation. The welded T and four seats are indeterminate. Joint stiffness, twisting, plate bending and the distribution realised by real beds remain open. Individual signed contributions at overhangs are summed before checking compression.

The 8 mm box skins, internal end and bearing webs, risers, plate and strips weigh 3.297427 G at 7850 kg/m³. Each new concrete pad adds 0.210. Replacing the four former steel origins increases total G by 1.086520. The source and delivered ledger balances for every origin, both forces and both first moments, to within 1.2 × 10⁻¹³ kN or kNm, including the remaining explicit unresolved actions. Total G is 1144.252540 and Q is 218.280981. This keeps the source inventory boundary including its exclusions for additional enclosure stock.

| Seat | G | Q | G + Q mean MPa |
| --- | ---: | ---: | ---: |
| West south | 17.853 | 3.711 | 10.782 |
| West north | 16.839 | 3.239 | 10.039 |
| East south | 18.332 | 3.907 | 11.120 |
| East north | 17.249 | 3.409 | 10.329 |
| South door west | 9.006 | 1.332 | 1.723 |
| South door east | 6.423 | 0.642 | 1.177 |
| North door west | 24.227 | 4.322 | 4.758 |
| North door east | 21.898 | 3.453 | 4.225 |

For the included loads and nominal settings the native rigid compression-only pad model gives peak G + Q underface demands 0.545, 1.411 and 1.157 MPa south, north and east. At 1.35G + 1.5Q the peaks are 0.746, 1.937 and 1.592 MPa. Strip and bed pressures address different faces. No pad, masonry or foundation resistance is assigned.

With the same 250 combined box depth, 135 transverse / 115 bridge gives 7.388 and 6.862 transverse deflection against L/360 of 6.576. Even 140 fails and 141 has just 0.006 spare. At the other end 185 / 65 fails the bridge. Use 160 / 90 for this comparison. Native signed elastic responses give 4.666 and 4.334 against 6.576, and 1.646 against 3.556 on the bridge. Factored nominal elastic bending stresses are 184.86, 171.51 and 125.32 MPa against the source 275 yield input. No composite credit or rolled-section stability resistance is taken. Shear, local plate behaviour, web crippling, welding, lateral restraint and differential rotation are unresolved.

## Erection falsifier

Start with all steel seated. Each touching plank can be absent or on its source 0, −25 or +25 setting, under self-weight only. Reconstruct the mass, both contact rectangles, the shifted centroid and reactions from the source unit and support geometry. Reject stale or incomplete placement cases. Of 16,384 combinations, 10,816 have no mutual intersection, and 3,888 also clear the other 36 nominal planks. The wider 10,816 set bounds the seven-piece problem even when other planks are absent. Every signed lever is bounded over the independent ±4 settings, relaxing common positions across loads. The lowest resulting bound at any of the eight strips is +0.27166 kN. This checks possible compression allocation with all contacts active. It does not establish installation order, actual engagement or roll stability.

Now unload one rail shim. On the transverse free body, allow the three remaining **whole rectangles**, with settings chosen favourably. Project the suspended stock and a single compatible first plank across the outer support diagonal. Omit the shim weights below the cut. The centre column uses the source bearing centres with the steel moved favourably. The relaxed bound frees both plank end resultants across their complete contacts and drops transverse equilibrium. A negative lower bound is inconclusive.

| Unseated | First plank | Shift | Centre model, kNm | Relaxed lower bound, kNm |
| --- | --- | ---: | ---: | ---: |
| West south | east-south/P1 | −25 | 0.6111 | 0.01184 |
| West north | east-plant-bath/P1 | 0 | 0.4322 | −0.12778 |
| East south | east-south/P2 | −25 | 0.6124 | 0.09077 |
| East north | east-plant-bath/P2 | 0 | 0.4399 | −0.04478 |

For east-south/P2 at −25 the 11.358152 kN plank centre is Y1971.25. Even placing its ends at Y402.5 and Y3665 requires a north reaction of at least 11.358152 × (1971.25 − 402.5) / (3665 − 402.5) kN. Its most favourable corner X10575 Y3665 remains beyond the diagonal from (9354, 3586) to (11721.5, 3786). The favourable steel contribution is −0.040634 kNm.

Both south cases defeat independent simple rail support even after relaxation. The two north cases defeat it at the source bearing centres only. A verified moment path through the plate, risers or temporary works could alter that result. No such path, unseated-shim detection strategy, lifting case or assembly capacity is credited here.
