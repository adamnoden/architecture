# Can the shared bathroom keep its service shaft beside a private shower annex?

**Reject the drawn annex over Plant with the retained Family shaft.** The proposed private shower has a dry room beneath it, but the shared room loses its route from the door to the bath. Its 350 mm service cabinet cuts through existing services. Retain the three-bathing programme and keep the principal shower waste route unresolved.

The comparison uses the occupied reinforced-concrete family at upper finished level +3450 mm, with slab top +3370 and soffit +3170. [Candidate A's location plan and section](https://github.com/adamnoden/architecture/blob/936fc0ea94d50330b5f3946d119d44397c3140c2/project/had/studies/dry-plant-shower/wet-layout-comparison.svg) show the annex, two doors and the proposed straight drop to Plant. The [candidate comparison](https://github.com/adamnoden/architecture/blob/936fc0ea94d50330b5f3946d119d44397c3140c2/project/had/studies/dry-plant-shower/README.md) left the Family service contents unresolved. The [six-service shaft](../ias/ias-03-family-shaft-support.md) supplies those contents and their two working faces.

## The narrowest passage

The entrance starts north of Y5450 and the bath ends at Y4500. The proposed shared-room route reaches the bath at Y4825. Any continuous path between them must cross Y5200. At that line the west wall is solid and the private annex closes the east side. The charged 600 mm body needs its full diameter across the cut, regardless of the angle of approach. Here 600 mm is the study's body diameter.

| Test at the crossing | Best clear width | Reserve against 600 mm |
|---|---:|---:|
| Proposed 350 mm face and annex as drawn, ignoring shaft contents | 676.5 mm | +76.5 mm |
| Retain the 600 mm shaft cabinet and both service faces | 426.5 mm | −173.5 mm |
| Take the full 50 mm between tray and east wall and shift tray and partition together | 476.5 mm | −123.5 mm |
| With that shift, enclose only the formed opening and allow zero frame thickness | 568.5 mm | −31.5 mm |
| With that shift, imagine a walkable cover, remove the cabinet, all supports and five services, and retain just the soil riser | 593.5 mm east or 323 mm west | −6.5 mm on the better side |

The first row explains the earlier apparent fit. It measures only this crossing. The selected shaft uses a 465 × 545 mm formed opening ending at X9905. The proposed thin face ends at X9747, leaving 158 mm of the opening outside. Moving that cabinet cannot make its 350 mm depth cover a 465 mm opening. Five of the six services also release at least one bearing key through the existing east face at X9997. A new panel at X9747 cannot operate those keys as drawn.

The last row tests whether an unusually generous closure could rescue the position. At Y5200 the Ø160 soil envelope spans X9720–9880. Even at its most favourable position the 194 mm partition starts at X10473.5, with the 900 mm tray tight to the room's east face at X11567.5. Both ways past the soil pipe fail before any allowance for a working support, panel, wall finish or construction tolerance. The physically relevant deficit with the selected shaft and the annex tight east is **123.5 mm**.

## Consequence for the house

Remove this annex geometry from the comparison. Relabelling a narrow cover or moving the same tray against the wall cannot recover it. HAD can return with a different position that removes the overlap between the Family shaft and the annex, or a different room arrangement that supplies the missing width while keeping everyday access to the bath. IAS and MAT then need the six-service enclosure, both working faces and an independently accessible Family extract in that same plan before STR develops a door or slab formation. The 123.5 mm is the minimum to fit the modelled body at this cut under the favourable shift. Further room, margins and complete maintenance movements would still have to be earned.

The [earlier E-01 direct maintenance rejection](https://github.com/adamnoden/architecture/blob/16908f1d023bd5bf8342bcaf459b6536cc33093f/project/had/principal-foul-host-result.md) and the [outdoor passage constraints](../pco/principal-foul-host-registration.md) still apply. This rejection withdraws the proposed annex as a reason to advance its private doorway, floor hole or new outside connection. The room and shaft can be screened pre-site. Construction adoption, a connected drainage assembly and a supported physical exchange remain separate decisions.

## Reproduce the bound

From the repository root run `python3 project/had/studies/principal-family-frontage.py`. The [witness](studies/principal-family-frontage.py) reads the occupied HAD plan, MAT service centres and IAS release faces at [base 73448f1a](https://github.com/adamnoden/architecture/commit/73448f1a75a4928a6508eab9f012817d40a712b8), checks their exact source bytes and reads the coordinate literals from the exact archived candidate-A source blob. A shallow checkout may need `git fetch --no-tags origin 936fc0ea94d50330b5f3946d119d44397c3140c2` before replay. The existing cabinet contains the original opening on all four sides. Its selected support exchanges remain independently reproducible with `python3 project/ias/studies/fitted-wc-stations.py --check`. This is a rejected design study. It supplies no new current-house input, editor control or physical result.
