# Occupied split floor with the revised stair header

**Use this as a working floor section only.** The original west planks would miss the moved header by 187.7 mm. The new cut restores nominal bearing but requires both header joints, a supported closing tread and a placement sequence. A plank set 25 mm too far north would enter the closure or stair arrival by 15 mm. The eastern rails still depend on all four seats or a verified alternate moment path.

[Versioned floor input and replay](studies/linked-floor.ts) · [Eastern receiver](studies/twin-line-head.ts) · [Source gate](https://github.com/adamnoden/architecture/issues/1757#issuecomment-7656175022) · [Earlier /8 comparison](https://github.com/adamnoden/architecture/blob/938af42c41db478e7b1d701bd7c0854cddae92e3/project/str/twin-line-head.md)

Run `node --test project/str/studies/{linked-floor,twin-line-head}.test.mjs` in Bash. For section consumers use `await deriveLinkedFloor()`. Read the revised axes from `cut`, header interfaces from `zones`, real plank and closure boundaries from `layout` and `edge`, eastern stack from `twin.fit`, and final forces from `twin.audit`. The earlier envelope routes identify the native source cells before replacement. They cannot supply final east bearing allocations.

| Identity | SHA-256 |
|---|---|
| Occupied /10 split parent at 08c7a899 | `cca9b185a55b9c88058dc407bc397ded42eb1a7b599d8c0d5640e5263b58d0b4` |
| str-linked-floor/1, 255 going | `43959a076b9b3a5e9c6b12acdb1dcb57679dba0bfde7c0c28336e6778430323f` |
| Replay at 260 going | `7b0e9d090f1c9a4f82f5a696fd4891cab74d222a758fa5f357dc0238b288e8f5` |

## West section

Keep ground 0, ceiling 3100, FIRST 3800 and loft trial 7250. The two runs share nine goings, turn Y7132.5 and mid axis Y7257.5. Keep 20 rises of 190 below and 172.5 above. The new finished openings run X429.5–2817.5 from the nose to Y8755.5. The native rough stair footprint retains 12 more at the west and north edges. Floor depths at FIRST total 700. Deduct 80 finish, 25 setting, 25 camber, 200 plank and 10 bed to set the steel top at 3460. The separate 300 loft band remains a spatial constraint.

| Item in mm | Parent | 255 going | 260 going |
|---|---:|---:|---:|
| Nose Y | 4432.5 | 4837.5 | 4792.5 |
| Header axis Y | 4332.5 | 4637.5 | 4592.5 |
| Three west-arrival ends Y | 4322.5 | 4627.5 | 4582.5 |
| Bearing centre Y | 4263.85 | 4568.85 | 4523.85 |
| Handoff after base and setting | 1050 | 1455 | 1410 |

At 255 going the header occupies Y4510.2–4764.8 and Z3205.9–3460. The 117.3 nominal bearing leaves 82.3 after separate 25 plank and 10 edge losses. In X the native demand runs between west lintel and east trimmer axes X338.4–2942.5. Reserve their half widths 50.9 and 73.65 for joints. The clear interval is X389.3–2868.85. This leaves 45.9 of P1 and 15 of P3 over the two end zones. Floor and closure demand on those zones is respectively 0.2374 G + 0.0837 Q and 0.0777 G + 0.0274 Q kN, already in the header actions. Keep gross centreline steel budgets. Actual trimming, connections, stability and joint bearings are open.

The native retile leaves one rectangle X429.5–1723.5 Y4764.8–4837.5 unallocated. Replace the adjacent header closure. Retain the west return and extend a 290 deep stem from Y4637.5 to 4787.5 at Z3470–3760. A 40 deep top extends another 50 to the nose. Count its area once. Charge both solid layers, with one finish and imposed allowance above. The 2.7271 kN service load requires 0.23753 kNm about the header axis. The rigid compression-only comparison gives partial bearing with 0.03495 MPa peak or 0.04652 after 10 loss at the outer edge. This requires actual composite action between the two parts. No local bending or end reinforcement is credited. The returning half remains in the stair and formed end-block budget.

Rebuild the 43-unit, 94-closure parent to 42 units and 92 native closure rows. Replacing one row by three gives 94 closure bodies and no unallocated plan cells. The reference domain grows from 100.6602 to 101.6322 m² (+0.972). Replaying the unchanged raw gravity first checks the existing joints and pad inputs. The revised header receives 26.51768 G and 8.39801 Q kN. Its signed transverse entry sum at G + Q is −0.619334 kNm, already including the local +0.237530. This sum gives no local torsion relief or resistance.

## East section and final ledger

At X9300 retain door Y2750–3650. At Y3700 retain arch X9650–10925. Use rail axes Y3600 and 3800 over the service bridge and east bearing X11667.5. Deriving from the /10 floor drops the /8 stack 5. The top plate spans Z3440–3460, rails Z3280–3440, bridge Z3180–3270, door pads Z2970–3170 and east pad Z3070–3270. The bridge requires 690 of the 700 zone and leaves 10 over the ordinary soffit allowance. The 10 deep seat shims descend to 3170 over the door pads only. The returned control eaves 7450 and ridge 8440.904 are the parent levels before any raised roof.

Clip the disjoint FIRST envelope stock to X11597.5–11737.5 Y3550–3850. Its 49 fragments occupy 22400 mm² and carry 1.527680 kN. Selecting by centroid misses 0.2167396 kN. Of those fragments 12 send 0.500987652 to the plate and 37 send 1.026692348 directly to the pad. The other 19600 mm² is the internal wall projection. Its western 8974 mm² already enters the transverse load line, leaving 10626 mm² and 0.9929238 kN at the direct wall junction. Count each once. Rebuild all 23 original contacts by geometry. Eight further south-court core cells transmit 0.141034 kN to the spine through the gallery plank and adjoining joint, with their opposite reactions retained.

| Known-load ledger | G kN | Q kN | G first moments X, Y kNm | Q first moments X, Y kNm |
|---|---:|---:|---|---|
| 255 going | 1565.192500 | 218.081991 | 9672.1901, 9554.4715 | 1267.4773, 1356.2509 |
| 260 going | 1565.244843 | 218.149631 | 9672.2963, 9554.2099 | 1267.5916, 1356.5381 |

All 226 origins retain both signed first moments including explicit couple obligations. The 255 case gives 11.243 MPa mean at the east-south rail strip and 1.213 MPa peak under the east pad. If that strip loses contact, east-south/P2 alone needs another 0.6124 kNm at the source bearing centres or at least 0.09077 kNm even with free end resultants.

This boundary includes the /10 FIRST enclosure core budget to Z6900. Additional raised wall, roof, loft floor and upper stair actions require separate support routes. Neither the [loft route](https://github.com/adamnoden/architecture/blob/b665a2c097d1823bf3bcda1dab2329f82cdba404/project/str/loft-cradle.md), grille removal, head joints, load distribution, lower structure nor any material resistance is approved.
