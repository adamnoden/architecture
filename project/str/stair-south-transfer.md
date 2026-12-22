# Study stair · south seat to the ground grid

**The two Study heads cannot balance the isolated downward seat force in compression.** A third head makes equilibrium possible on the existing grid, conditional on a continuous return and a verified vertical path down to it. This result selects no foundation or reaction distribution.

[Selected axes at 1:25](studies/stair-south-transfer.svg) · [Computed receipt](studies/stair-south-transfer.json) · [Equilibrium checks](studies/stair-south-transfer.ts)

## What the source locates

The native paired-endplate replay locates the beam-seat terminals of `stair-east-south` at A = (2942.5, 2650) mm on `stair-south-seat`. This is a distinct action from the western seat of `study-north-cap`. Only plan geometry crosses into this screen. A unit downward load P replaces all historical force magnitudes. The retained-roof load case and its design combinations remain to be established.

The seat projects onto just 17.5 × 140 mm of P51's cap. A lies 157.5 mm west of its edge and 457.5 mm west of its centre. The projection cannot establish direct vertical bearing. The ground girders run from Z −630 to −180 mm and the cap from −750 to −180 mm. The model has no continuous vertical detail from the upper seat to that plane.

## What equilibrium permits

With vertical reactions only at the axes and no applied support couples, taking moments about P51 gives R49/P = −457.5/1400 and R51/P = 1.326786. No segment joining any two of the 52 head axes contains A. This exclusion covers the isolated action only. Other gravity actions could change a combined reaction sign.

P13 is the nearest head strictly west of A, 2677.519 mm away. One three-head solution follows from both first moments about P51 and the force sum.

| Head | Axis (mm) | Fraction of P |
|---|---|---:|
| P13 | (332.5, 3247.5) | 0.149144254 |
| P50 | (3400, 1200) | 0.061457719 |
| P51 | (3400, 2650) | 0.789398027 |

The west lever arm is 3067.5 mm. P50 offsets the 597.5 mm north arm of P13 through a 1450 mm south arm. At Y2740 the required P50 fraction becomes −0.000611247. Removing P13 defeats this triangle without excluding other triangles.

## What the joints would have to transmit

The candidate path follows study-north west to J, study-L-return north to K, then study-L-north west to P13. The other side reaches P51 along study-north and P50 along cloak-west. The 900 mm opening in the wall above the transverse link prevents assuming uninterrupted masonry there.

External P13-side actions per downward kN use east, north and up positive. The balancing cut on the isolated body reverses all three signs.

| Cut (mm) | Fz (kN) | Mx (kNm) | My (kNm) |
|---|---:|---:|---:|
| J (2817.5, 2650) | 0.149144 | 0.089114 | 0.370623 |
| K (2817.5, 3247.5) | 0.149144 | 0 | 0.370623 |

On this single path My acts as torsion on the Y return and bending on the transverse link. For parallel paths the cut is aggregate and cannot allocate demand to a member. Neither centreline coincidence nor matching depths prove a joint.

Before relying on this path, STR must trace the seat through the supporting wall, any openings, bearing and eccentricities to the actual ground girder. Detail the junctions at J and K, including shear transfer, closed torsion links, longitudinal continuity and anchorage into the transverse member and heads. A compatible model needs actual stiffness, other actions, settlement and compression contact before assigning reactions or checking resistance.

## Native replay

Run `python3 -B project/str/studies/current-house-grid.py --check` and `node --test project/str/studies/stair-south-transfer.test.mjs`. The test regenerates the receipt and plan in memory and compares both. After reviewed source changes regenerate with `node --import tsx project/str/studies/stair-south-transfer-proof.ts --write`.
