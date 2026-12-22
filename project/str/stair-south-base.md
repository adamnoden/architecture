# Study stair · south bearing through the ground wall

[Section, plan and J detail](studies/stair-south-base.svg) · [Signed dimensions](studies/stair-south-base.json) · [Earlier grid equilibrium](stair-south-transfer.md)

**Keep the room and opening where they are for this comparison.** The nominal 300 × 140 pad projects inside a solid wall, mineral base and grid arm. MAT's widened field already excludes the base. There is zero setting margin at three pad edges. This settles a plan coordination question only. No seat, floor height, material, pile reaction or capacity is adopted.

## Read the section downwards

The [live replay](studies/stair-south-base.ts) checks the earlier grid blob, case, binding, terminal count, axis and pad. The [ground join](studies/stair_south_base.py) matches the compiled walls to the occupied model, MAT wall register and grid. Coordinates in mm, east +X and north +Y.

- In the historical steel/precast case only, FFL3800 places the stair edge top at 3460 and the 259.6 deep edge soffit at 3200.4. The contact X2868.85–3016.15 spans Y2580–2720. A = (2942.5, 2650) is 25 west of pad centre. The Study pad depth and underside bedding remain unspecified. Neither the portal pad depth nor the plank bed supplies that detail.
- The separate [J-RC3 reference](studies/joined-rc-reference.json) has FFL3450, slab top 3370 and soffit 3170. Its elevation gives no corresponding steel terminal. Re-establish the upper connection and reactions for the chosen floor and retained roof without a loft.
- The pad starts at X2817.5 and ends at 3117.5. GROUND/study-cloak-north runs X2817.5–4800, Y2580–2720, without a hole. The 900 rough opening is on study-L-north at X1350–2250. Both actual frame pieces clear the pad by at least 567.5 in X and 412.5 in Y. This checks the frame only.
- The mineral arm has the same X extent, Y2542.5–2757.5. From grid top −180 the two trial 10 beds and two 65 courses reach −170, −105, −95 and −30. The final 30 to ground FFL is the wall neck including any top bed. No spare top bed has been added. The 140 core leaves 37.5 shoulders, 10.5 beyond the 194 finished wall each side.
- Replaying the [MAT field](../mat/studies/ground-field-assembly.py) with its three core exclusions gives 37,558.5 mm² of earlier finished-face field in the horizontal base. Adding MAT's registered mineral cuts reproduces 82.22890525 m² overall and **zero** field in that arm. At A the field resumes on either side. No further nominal screed or cellular-glass cut is needed in that widened case. Detail the shoulder closures up to the finish and plaster air line at Z0.
- Study-north spans X2817.5–4800, Y2350–2950 at Z−630..−180. Both mineral arms project onto their respective 600-wide grid members. The −380 slab underside is a separate plane within the grid depth. No shear transfer or common pour continuity follows from shared coordinates.

## First loss and the corner

A west or north shift of 1 loses 1 of pad-to-wall containment. Even crediting the union of the two core rectangles leaves 70 mm² outside west or 230 mm² outside north. Treating them as separate bearing surfaces would require a joint model.

| Projected patch | Relative setting per axis | Minimum core margin | Minimum flange margin within patch |
|---|---:|---:|---:|
| 300 × 140 | ±1 | −1 | 0 |
| 298 × 138 | ±1 | 0 | −1 |
| 298 × 138 | ±2 | −1 | −1 |
| 296 × 136 | ±2 | 0 | −2 |

Independent opposing ±1 movements of pad and core give ±2 relative. The inset trials describe carried subareas only. Neither covers the full flange. Any spread through the pad needs its own contact and splitting check.

At J = (2817.5, 2650) the L arms share a 107.5 square in the mineral base and 70 square in the core. Count each once. A hypothetical transverse butt cut at X2925, immediately east of the return, crosses the projected flange with 56.15 west and 91.15 east. A lies just 17.5 east. Opening this zero-lap cut by 1 exposes 215 mm² in plan. The cut locates no actual perpend, slate, crack or leakage path.

**Next detail** — draw the first two courses around J with actual unit lengths, corner closures, staggered perpends and beds. If slate is proposed, locate each piece, overlap and termination independently of the brick comparison. Show the air, capillary and any gas barrier returns at both shoulders. Join that section to a dimensioned pad and bed above and the grid cage below, including anchored return bars, cover, pour joint shear and torsion transfer. Those interfaces control any physical claim.

Run `node --import tsx project/str/studies/stair-south-base.ts --check` and `node --test project/str/studies/stair-south-base.test.mjs`. The same entry point accepts `--write` to refresh both artifacts.
