# Eastern steel junction — retained fabrication investigation

**A drawable fallback, not an adopted connection.** The split north–south floor arrangement in [the east-strip comparison](steel-precast-east-strip.md) intersects its retained service-door lintel. This investigation checks whether a shallower rolled secondary can meet the primary web while retaining its bottom flange. It does not select the split over a longer factory floor unit, establish a complete connection or change the saved house.

## What the actual geometry permits

The [authored choices](studies/east-web-junction-inputs.json) and actual current-house section/axis sources produce the [inspection sheet](studies/east-web-junction.svg) and [numerical receipt](studies/east-web-junction.json).

| Item | Bounded result |
|---|---|
| Primary | Existing 254×254×73 UC, top3450; actual web-root limits3230.1–3415.8 mm |
| Secondary | Existing 203×203×60 UC, top3455; retained bottom3245.4 mm |
| Top cope | 131 mm long,44 mm deep, specified10 mm transition radius; transition resistance unqualified |
| Endplate | 230×175×12 mm; four M20/Ø22 holes,100 mm gauge/60 mm pitch |
| Available flat-web weld | 126.7 mm after both6 mm end allowances; the plate's175 mm height is not weld length |
| Seat reservation | 320 mm wide,70 mm nominal body gap;125 mm nominal seats become75 mm after independent25 mm body and25 mm common steel-assembly placement losses |
| Surface | Primary lining15 mm with a local cutout;5 mm packer plus10 mm bridge restores the same3465 mm datum once |
| Primary cuts | South2550, north3885 mm; nominal beds200/235 mm, with actual fixed-door intersections retained at each common−25/0/+25 mm assembly shift |

Steel dimensions come from the existing selected section records, checked against [British Steel's UC dimensions](https://www.britishsteel.co.uk/wp-content/uploads/2026/02/british-steel-universal-columns-datasheet-100723.pdf). In particular, the shallower secondary has14.2 mm flanges and12.7 mm roots; the254 primary has20 mm roots. Mixing sections or older mill tables changes the physical fit.

The primary and secondary share the declared global assembly placement. Relative shop allowance is separate. The positive bolted joint is still flexible and has hole clearance: this placement convention does not qualify its actual stiffness or installed restraint. Independent secondary movement relative to the primary would require a different cut/end-margin calculation.

The Ø49 radial tool references fit both sides with the reserved flange/weld envelopes. The east lower clearance is3.8 mm after the6 mm weld box; an edited Ø65 tool fails there even though the west reference passes. No tool product, axial holding/preloading access or actual bottom-flange weld is selected.

## Forces remain references

The driver reads the current split comparison. Its adverse old-cap erection torque is−0.963076 kNm; its old bridge's factored left vertical reaction is46.169038 kN. They are **separate reference actions**, not simultaneous load combinations or derived forces in this new joint. The new seat, spans and coupled primary response have not been recomputed.

An independent four-bolt elastic group closes applied in-plane forces and moment. It excludes out-of-plane actions and prying. The one-top-cope T has an approximate additive-strip torsion constant238338 mm⁴; the adverse torque reference gives57.38 MPa nominal torsional shear and0.006535 rad free-warping tongue twist. These are comparison screens, not notch/weld/combined-section resistance. The web-only negative control gives215.97 MPa. Edge-welded cheek plates receive **no monolithic cubic-thickness torsion credit**.

Both ordinary Ø22 holes around an M20 bolt contribute to relative clearance. The reported unpreloaded two-hole roll reference is twice the one-hole radial value. No friction, verified preload, zero-roll condition or classified joint is inferred. [Preloaded-bolt guidance](https://steelconstruction.info/topics/construction/preloaded-bolting/) requires a real system and prepared faying surfaces; a numerical friction choice does not supply them. [Simple-connection guidance](https://steelconstruction.info/topics/design/simple-connections/) does not qualify this torsional joint by analogy.

## Computation and boundary

`node --import tsx project/str/studies/east-web-junction.ts` genuinely regenerates both outputs; `--check` verifies them. The pure geometry/action methods sit behind that thin I/O driver, with explicit versioned choices, source identity and method/display hashes. Five focused controls cover section/lining failures, tolerance and bridge-stock perturbations, the east-tool negative control, force/moment closure and scaling, no doubler benefit, two-hole clearance and rejected out-of-plane/unknown inputs. The ordinary saved steel comparison remains unchanged.

This is a local exploratory driver, not a recurring saved-house dependency. Before adoption, integrate the chosen inputs into the shared saved steel stage, recompute the actual floor and load/receiver paths, and solve joint flexibility/slip, erection sequence and finite masonry contacts. Notch transition, weld/plate/bolt/prying and primary-web resistance, fire protection, actual tools and product/installation evidence remain unresolved. The strip torsion approximation supplies no restrained-warping stress or transition concentration.

Do not undertake that extra connection work merely because this detail can be drawn: first test whether a suitable longer factory floor unit removes the junction altogether.
