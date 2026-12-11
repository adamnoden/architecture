# North-loggia seat: lower the receiver, retain a real heel

**Development recommendation, 11 December 2026.** Carry the narrow paired seat forward as a source-bound geometric comparison. Give it an explicitly located replacement head, a shop-welded tapered heel and separate positive restraint. Do not lower a historical rectangular shoe to the stock-height budget. Do not relocate the roof frame or add a full-height steel post merely to remove a small plan eccentricity that the existing portal beam can transfer by ordinary statics.

This does **not** select a structurally adequate roof-to-ground assembly. The current steel/precast case contains no signed reaction programme for this roof, and its masonry padstones do not supply a positive tension route. Those are specific failed interfaces of the proposed assembly, rather than reasons to borrow the RC predecessor's forces. The geometric result is useful before either boundary is resolved.

## Revision and vertical source

The starting main is `bed78169f6e509ba472f02a313d95fafaf35047e`. The compared structural case is the saved `/10` settings in `project/str/studies/steel-precast-upper-envelope-core.json`, case digest `57054e85b68ffb83e99426dbe73fd52dd24050ab9579665cee45f40ce71af596`. It is not the default `/8` steel settings. In particular, its portal top is **3679.6 mm**, not the 3684.6 mm obtained by substituting the different default stack.

| Source on that main | Git blob | Role |
| --- | --- | --- |
| `project/had/studies/water-replan.json` | `089f0dac2f2e89272dc2ea85a10c2208f2fd797d` | Bound occupied roof recipe and source first FFL |
| `project/str/studies/steel-precast-upper-envelope-core.json` | `dba85825d4886bc04a0abca4e25bcc1a0ac7b403` | Explicit `/10` case, current stock/receiver comparison |
| `compiler/reference-house/current-design/steel-precast-kernel.ts` | `7bd11614707a75939b92cde19da63a3c6ee8b91a` | Portal levels and source-to-candidate vertical translation |
| `compiler/reference-house/current-design/whole-floor-gravity-kernel.ts` | `7023e09183dfb4147db346ec6220c8045f85edc8` | Named portal/pad cuts; incomplete downstream contact |
| `compiler/reference-house/current-design/upper-envelope-core-kernel.ts` | `4d85b7af88eea4d3c75d2c5021c0427126e6ecd8` | Disjoint source stock, explicitly unlocated height budget |
| `project/str/north-roof-seat-receiver-plan-review.md` | `cfede423dd53158c612106c7bc033c533b1110ce` | Preserved plan-only predecessor |

The section comparison translates the **inherited HAD 80 mm-primary recipe** by the structural case's `3800 − 3450 = 350 mm`. Its two nominal bearing-centre underside elevations are 7052.585972 mm. The minimum over each 60 × 100 mm footprint is 7029.270589 mm; over the full 80 × 120 mm setting envelope it is 7024.607513 mm. This is one declared geometry transformation, not evidence that the raised house or this inherited roof has been adopted.

The later MAT slate field has a different weather line, stack and ridge. Its 7418.423 mm wall weather line is not substituted into the HAD recipe while retaining the latter's primary underside. Nor does the source stock budget `firstFFL + 3100 = 6900 mm` locate a wallhead. Historical RC roof shoes, their +100 mm roof shift and their force witnesses remain outside this candidate.

## One joined lower-profile candidate

At X7505.625, retain the court/garden centre lines Y8082.5 and Y11667.5. All dimensions below are **new authored comparison inputs**, not recovered existing details.

| Part | Proposed physical geometry |
| --- | --- |
| Upper warm receiving T | Base at current portal top + 10 mm bed = **3689.6 mm**; local masonry head **6830 mm**. Its footprint must remain the current source T, with actual openings and intersections retained. |
| Lower head bed | **6830–6840 mm**, 10 mm mineral-bedding allowance |
| Full-leaf local precast head | **93.75 mm EW × 140 mm NS × 150 mm high**, X7458.75–7552.5, Ycentre ±70, Z6840–6990 |
| Upper bedding | **6990–7000 mm**, 10 mm mineral-bedding allowance |
| Heel sole | **60 × 100 × 12 mm**, bottom 7000, top 7012 |
| Physical roof-to-sole transfer | Two shop-welded tapered vertical webs **inside the sole footprint**, touching the source-derived sloping primary underside; no floating roof or unmodelled flat pack above the sole |
| Placement comparison | Sole ±10 mm in each horizontal direction, one combined setting budget; no second independent ±10 mm is silently assigned to the block |
| Initial assembly | Roof/heel lowered from above before covering, with a **25 mm vertical lift comparison**; restraint installed from the dry side after seating |
| Side operation reservation | **100 mm along × 80 mm below the sole**, kept separately from the compression footprint; a geometric reservation, not a demonstrated hand/tool operation |

The full-leaf head replaces the local receiving material. It does not sit beside unsupported 10 mm masonry strips. Its force spread and its contact with the T remain resistance questions. The two bedding allowances are not a specified, accepted mortar or grout product.

The webs close the actual inclined gap: nominally 17.270589 mm deep at the low edge, 40.585972 mm at the centre and 63.901355 mm at the high edge. With ±10 mm north–south setting, the governing low depth is 12.607513 mm. A declared **10 mm minimum geometric web/weld-space reservation** therefore leaves 2.607513 mm. This is an intentionally falsifiable fabrication-space budget; it is not a weld size or resistance. A further 10 mm deepening of the primary leaves only 2.607513 mm of physical depth and fails that reservation. The inherited 120 mm purlin must be checked where it actually intersects the seat/operation envelope; the 80 mm-primary comparison cannot stand in for it.

These are alternative surveyed/cut geometries, not permission to translate a finished tapered heel under a stationary roof. A ±10 mm Y move changes the matched underside height by ±4.663077 mm, with opposite slope at the two seats. Survey each erected receiver and roof set-out before cutting the heel, or develop a separately checked mechanical adjustment. A fixed nominal taper otherwise gaps or clashes after displacement. The compiler's `fixedTaperContactAfterSettingAccepted:false` is therefore an essential limit, not an incidental warning.

The low profile is obtained by taking the restraint hardware down the dry side and filling the slope with a shaped heel. It is not obtained by deleting the path between rafter and sole. The roof weather surface need not move in this comparison, so no rainwater benefit or inherited hydraulic approval follows from the seat change.

## Trace the actions through named receivers

Let `N` be a signed vertical action applied at this heel, downward positive. It is a variable used to expose the transfer, **not a sourced roof reaction**.

For compression, the proposed path is primary → tapered webs/welds → sole → upper bed → precast head → lower bed → actual upper receiving T → `portal-court` or `portal-garden` steel → the existing west/east pad interfaces → their named `loggia-west-weather` / `loggia-east-weather` receiving walls. Local flange/web loading, masonry stability and pressure redistribution remain part of that route; a coincident plan cell does not qualify them.

The actual portal reaction axes are X4459.375 and X7540.625, a 3081.25 mm span. A new point at X7505.625 can be carried in the same ideal simply supported beam without inventing a local cantilever:

`Rw = N × (7540.625 − 7505.625) / 3081.25 = 0.01135902637 N`

`Re = 0.98864097363 N`

These signed increments conserve force and the X first moment. They must be added to, and recomputed with, the beam's existing actual load programme; they are not replacement total pad reactions. A separate `0.035N` kNm transported moment is **not** added again when this beam transfer is used. The lower pad centre X7558.75 is also not its reaction axis X7540.625. A ±10 mm transverse Y offset introduces an additional ±0.010N kNm applied torque, which this vertical beam split does not resist by itself.

For uplift, the compression beds open; neither the head's weight nor masonry tension is an automatic hold-down. Provide two separately removable, dry-side steel tie/cleat routes from the heel to the same named portal steel, with side-driven fixings and no tension demand on a loose padstone. Their section, welds, bolts, local host reinforcement/stiffening and real motion law require the actual signed programme. At the portal's lower interface the existing masonry padstone is compression-only: **there is no established positive tension path from that portal to its lower wall/grid**. A tension-capable upper cleat cannot cure that missing lower connection. This exact interface prevents a complete uplift/reversal claim.

Do not allocate an uplift action equally to two straps simply because two are drawn. Each strap's demand depends on its actual lever arms, stiffness, contact and relevant failure case. Conversely, a side bracket intended to permit thermal movement cannot be locked at both ends and called a freely sliding bearing.

### Restraint and movement decision

Draw the removable positive restraints as **fixed capture proposals**, with round-hole side connections and no credited sliding law. This gives the drawing an honest physical route without inventing an engineered sliding bearing. It requires the roof and receiver model to include the resulting restraint forces from imposed movement; those forces are currently unavailable. No thermal or freely rotating bearing acceptance follows from this choice. The two vertical straps described above are a prospective tension route only, not a qualified horizontal cantilever or roof diaphragm.

For an *isolated* two-support north frame, the following is a possible minimal articulation to investigate, rather than the selected law of this continuous ring roof:

| Interface | Vertical | X, across the north face | Y, court to garden | Rotation |
| --- | --- | --- | --- | --- |
| Court foot | Compression plus separately positive uplift capture | Fixed by a named lateral receiver | Fixed by a named lateral receiver | Required roof/support rotations must be supplied and accommodated |
| Garden foot | Compression plus separately positive uplift capture | Guided by a named lateral receiver | A genuine moving bearing would be needed to release this direction | Required roof/support rotations must be supplied and accommodated |

The 3585 mm separation is geometry, not an earned expansion allowance. A garden slot alone would not release compression-bed friction or the other connections of the continuous roof. Conversely, fixing both feet can be a deliberate design if the roof, head, walls and lower joints carry its resulting forces. Choose between those two actual behaviours using the same global roof topology, movement actions, contact law and other fixed points. Do not credit the attractive parts of each simultaneously. A future sliding solution must also satisfy the owner's complete material policy; no polymer bearing component is silently admitted.

The installation drawing may therefore show a removable fixed cleat and an accessible fixing zone now. It must label its section/fasteners and imposed-movement response unqualified. Do not draw an operative slot and then infer free travel from its clear length. If the actual roof programme requires a released direction, the currently drawn fixed-capture proposal must change before structural selection.

### Signed interface contract for the next solve

Use a case identity shared by both heels, not six independently maximised forces masquerading as one simultaneous loading. Each case needs the exact roof source/revision and supported topology; the current design and receiver revisions; physical application point in mm; `[Fx,Fy,Fz]` in kN with Z upwards; `[Mx,My,Mz]` in kNm at that same point; action/combination basis; assembly/contact state; and imposed translations/rotations with their basis. The current native vertical transfer supports `N = −Fz` only. Nonzero horizontal forces or moments must remain unsupported until their actual receiving operator exists.

Preserve the full wrench when moving between physical points: `Mr = Mh + (rh − rr) × F`, with metre coordinates in that expression. Apply it once. The vertical portal reaction split already preserves the relevant X first moment and must not receive the same transported moment again. Horizontal actions applied above the floor create overturning contributions at the lower receiver; two vertical straps and a rectangle in plan do not resist those by declaration.

Useful normalized probes are `N=+1 kN`, `N=−1 kN`, a displaced vertical point and a separate unit horizontal/torque request. These are unit-action fixtures, not design loads. The negative vertical probe must expose the absent positive holds at **both** lower portal pad interfaces, including the small west share; it cannot retain only the east reaction. Removing either heel restraint must withhold that heel's uplift evidence. A horizontal/torque request must not pass the existing vertical-only formula. A missing movement programme must withhold movement adequacy while preserving the independent geometric result.

Installation has three separate classifications: **final digital fit** checks the seat solids; **assembly reservation** checks the 25 mm pre-cover lift and dry-side 100 × 80 mm operation box; **demonstrated buildability** would additionally require the actual bolts, tools, access/working platform, support, sequencing and first/reverse release. Only the first two are candidates for the present geometry check. The side-operation box is not proof that a person or tool can reach the fixings. Permanent dry access must remain independent of removal of the roof's rain and air boundaries.

The architectural lane locates the ordinary **C-O70** ceiling comparator at Z6900–6970 after the same 350 mm translation. The proposed tool box at Z6920–7000 intersects 50 mm of that ceiling wherever its actual roomside field reaches the operation. The protected 176 mm closure is off this cut and must not be substituted as the alleged clash. Initial assembly from an open roof is still a credible distinct sequence, but later dry-side release requires an actual removable, independently supported wall/head or ceiling cover. Until that cover and its boundary continuity are developed, permanent closed-house access is blocked rather than accepted.

## Contact and adversarial interpretation

The unchanged 60 × 100 footprints reproduce 6000 mm² of plan contact at both seats. The complete ±10 mm placement envelopes reproduce 9600/9600 mm² against the disjoint native stock. At ±20 mm the garden envelope retains only **13562.5/14000 mm²**, leaving **437.5 mm² without that same portal allocation**. That area is not necessarily empty space: the adjacent rear-divider is another owner. It cannot be silently credited as a joined receiver.

Nor does footprint containment prove uniform pressure. A deliberately ideal, rigid, weightless 93.75 × 140 mm bed with 1 kN applied at [10,10] mm eccentricity loses full linear compression because `6(10/93.75 + 10/140) = 1.068571 > 1`. The existing `compressionOnlyPadContact` method instead gives 13096.613/13125 mm² partial contact and 0.157624 MPa peak demand per kN. This is a contact-law challenge, excluding block weight, bedding nonlinearity, real plate bending and material resistance. Its `resistanceAccepted:false` must survive presentation.

Lost positive restraint must withhold uplift/reversal evidence even when all rectangles fit. A blocked dry-side tool envelope must fail installation separately from final fit. Raising a proposed receiver, deepening the roof member, moving the bearing and increasing its setting budget must change the result rather than preserving the nominal drawing as evidence.

## Why the simpler alternative is not preferred

The design comparison retains one conventional fallback: shift the roof foot 35 mm east to X7540.625 and use a new full-height direct steel post on the actual portal steel. It gives an identifiable direct compression path and eliminates the small longitudinal beam split. It also changes the roof frame/bracing, replaces a local part of the T/rear-divider stock, introduces a new post/base/cap and retains the same missing lower tension route. It does not remove the roof's signed-action requirement or automatically qualify concentrated loading of the portal flange/web. Those extra components have no decisive earned benefit here. Retain it as a rejected fallback, not a second current implementation.

## Primary engineering evidence and its limited use

[SCI, Simple connections](https://steelconstruction.info/topics/design/simple-connections/), retrieved 11 December 2026, describes nominally pinned joints as carrying their actual forces while accommodating the required rotations and directional restraint; eccentric details need special consideration. Its multi-storey steelwork discussion supplies a design principle, not capacity for this bespoke masonry/roof seat. No standard fin-plate detail or numerical resistance is transferred.

[SCI AD360, Movement joints in steel-framed buildings, July 2011](https://www.newsteelconstruction.com/wp/ad-360-movement-joints-in-steel-framed-buildings/), requires the actual movement and installation position to be accommodated. It warns against assuming a shoulder bolt in a slotted fin plate is a durable sliding bearing under substantial repeated shear. This comparison therefore assigns no freely sliding law, slot travel or friction capacity from a drawn slot alone. The old note is guidance, not a claim of current regulatory compliance.

[SCI AD378, Web resistance to transverse loads, November/December 2013](https://steelconstruction.info/upload/Wiki-Files/c/cc/AD-378.pdf), identifies concentrated-load web resistance and the effective loaded length as checks relevant to stiffener decisions. It prevents treating the portal's earlier major-axis bending screen as a local head/post bearing pass. No tabulated resistance for another beam is imported.

## Consequences and next actual decision

The ordinary compiler/replay and section delivered with this report own the repeatable geometric result. This note owns the structural interpretation. The new physical head/base proposal replaces an unlocated local height budget; stock quantities, loads, receiver pressure and downstream applicability must be recomputed before it is used as a recurring current structural body. The source roof/steel/precast histories remain separately labelled. No old roof reaction, restraint, pressure programme, foundation or weather claim survives merely because a drawing now fits.

The next bounded structural computation is to supply this same roof topology's signed heel and horizontal/torque programme, add the two actual point transfers to the existing portal solve and develop its positive lower tension connection. If that lower path or the local T/contact cannot survive the sourced programme, replace the receiving topology; do not thicken the upper shoe indefinitely. The present result selects the lower-profile candidate for that development and precisely withholds structural adequacy and installed buildability.
