# North loggia: use the inboard primary and a lower seat

**Development decision, 11 December 2026: prefer C, a paired primary plane at X7300, with the versioned 200 × 140 × 12 mm fabricated section and a 132.405350 mm rise of the complete matched roof.** Use two 140 × 140 × 150 mm local heads, a 12 mm sole, tapered shop-welded webs and separately accessible positive restraint. This avoids a new isolated post or transverse eave trimmer. It does not establish structural adequacy or construction approval.

The requested X7505.625 section remains in the package as A, the rejected/control comparison. A narrow foot fits there in plan, but the physical full primary does not clear the inner hip nose. A heel-only pass cannot qualify that frame. Show C's actual seats in a separate X7300 cut; never project them as solid bearings into the requested cut.

## Authority and coherent roof section

Starting main: `bed78169f6e509ba472f02a313d95fafaf35047e`. The floor/receiver comparison is the saved steel/precast `/10` case in `project/str/studies/steel-precast-upper-envelope-core.json`, case digest `57054e85b68ffb83e99426dbe73fd52dd24050ab9579665cee45f40ce71af596`. Its first FFL is3800 and actual portal steel top3679.6 mm. Do not substitute the default `/8` floor stack or its3679.6+5 mm portal top.

| Source at that main | Git blob | Permitted use |
| --- | --- | --- |
| `project/had/studies/water-replan.json` | `089f0dac2f2e89272dc2ea85a10c2208f2fd797d` | Occupied axes, openings, source3450 FFL and roof recipe |
| `project/str/studies/steel-precast-upper-envelope-core.json` | `dba85825d4886bc04a0abca4e25bcc1a0ac7b403` | Explicit `/10` settings and named current portal/pad geometry |
| `project/str/studies/current-house-welded-network.json` | `9a072fe11db7ee8f09e2fe048f7b7a3ae5d2195b` | Primary200normal ×140wide ×12 wall shape; no reaction/capacity transfer |
| `project/str/north-roof-seat-receiver-plan-review.md` | `cfede423dd53158c612106c7bc033c533b1110ce` | Preserved X7505.625 plan-only predecessor |

The ordinary compiler, authored seat inputs and [replay](studies/north-roof-seat-replay.ts) own the repeatable geometric result. This report owns the structural interpretation. The [section](studies/north-loggia-seat-section.svg), [load path](studies/north-loggia-seat-load-path.svg), [architectural comparison](north-loggia-seat-alternative.md) and [independent verification](north-loggia-seat-verification.md) must use the same candidate.

The inherited HAD recipe has an80 mm normal primary reservation, total normal depth500.7, pitch25° and eaves7100. Translate that complete reference roof by the floor-case difference3800−3450=350 mm. Its resulting primary lower envelope is7052.585972 at both bearing centres,7029.270589 over a60 ×100 mm foot and7024.607513 over the full80 ×120 mm setting envelope. These are envelope values, not proof that a physical primary already occupies either comparison plane.

An actual200 mm normal primary adds120/cos25° = **132.405350 mm** vertically. Keeping the weather fixed would reduce the worst web depth12.607513 to**−119.797837 mm**. Prefer raising the complete matched roof by that amount: eaves become**7582.405350** and the inherited-profile ridge**8573.309124 mm**, while the lower primary envelope and ordinary ceiling remain at their control levels. The normal stack becomes620.7 mm. This is a real, unadopted house-height change, not spare space recovered from a stock budget.

Lowering the receiver by132.405350 instead would recover the heel envelope, but put the near-seat primary underside at6892.202163, below ordinary ceiling top6970. It requires another ceiling/head/access replan. The complete roof rise is therefore the simpler joined development choice. The separate later MAT slate field at wall weather line7418.423 mm is not mixed into this HAD/primary section. Historical RC #1715/#1723 shoes and forces do not qualify it. The stock top3800+3100=6900 is not a wallhead.

## C: locate the receiving surfaces and actual heel

Use X7300 and Y8082.5/11667.5. These are a new joined candidate on the inspected source, not an adopted historical frame. All physical head/connection details below are authored comparison inputs.

| Part | Proposed physical interface |
| --- | --- |
| Warm receiving leaf | Actual source140 mm core; proposed base3689.6, from current portal top3679.6 plus10 bed; local masonry head6830 |
| Lower bedding | Z6830–6840,10 mm mineral-bedding allowance |
| Full-leaf head | 140 ×140 ×150; X7230–7370/Ycentre±70/Z6840–6990, replacing local stock |
| Upper bedding | Z6990–7000,10 mm allowance |
| Sole | 60 ×100 ×12; bottom7000/top7012 |
| Tapered transfer | Two shop-welded external webs within the sole footprint, fitted to the proposed primary's inclined lower surface |
| Setting | One combined±10 mm horizontal set-out comparison; no second independent block/sole allowance |
| Initial assembly | Proposed25 mm lift before roof covering; the open assembly sequence is not an independently proved overhead corridor |

Nominal web depth varies17.270589–63.901355 mm across100 mm Y, with40.585972 at centre. The adverse setting envelope leaves12.607513 mm against an explicit10 mm geometric web/weld-space reservation. That reservation is not a weld size or resistance. A further10 mm **vertical** underside drop fails it; project a normal-depth edit by1/cos(pitch).

Survey the erected receivers and set-out before cutting each heel. A finished nominal taper cannot slide±10 mm under a stationary roof: the required height changes±4.663077 mm, with opposite slope at the two seats. These are alternative surveyed/cut cases, not operational sliding travel. The compiler must retain `fixedTaperContactAfterSettingAccepted:false`.

The140 mm primary is wider than the60 mm sole. Its side-wall axes are approximately±64 mm, so the external webs cannot both be treated as directly aligned with those walls. The local route includes the12 mm bottom skin. Provide two **new trial12 mm full-depth transverse diaphragms** within a fabricated200 ×140 ×12 body, with116 ×176 mm internal clear section normal to the member. The proposed projected stations are heelY±40; register the actual diaphragm/bottom-skin/external-web weld intersections in the3D detail. Install and inspect the accessible internal joints before local closure. No off-the-shelf closed RHS is assumed already to contain them, and no historical16 mm diaphragm or weld capacity is transferred. This develops the force-introduction geometry without adding external heel height; local plate, weld and fabrication resistance remain unqualified.

The full140 ×140 head and80 ×120 set-out foot are source-allocated at both C seats. A source-bound ideal1 kN rigid-bed probe at[10,10] mm eccentricity retains full contact and gives0.0947522 MPa peak **demand per kN**, with `resistanceAccepted:false`. Neither real bedding stiffness nor concrete/masonry resistance follows. Do not retain the earlier narrower A block's partial-contact result as C evidence.

## What the complete primary must clear

At C's inner full nose Y7550, the140 mm primary and45°140 mm hip have a bare conservative plan gap**81.005051 mm**. At the actual first purlin rowY7750,281.005051 mm is an **axis-level** comparison; two60 mm cleat reservations would leave161.005051 mm before the purlin body is included. The bound150normal ×80tangent purlin has a67.948681 mm Y half-projection at25°. The actual finite first-row/cleat gap is therefore **93.056370 mm nominal and83.056370 mm after10 mm setting**. The cleats belong to that actual row, not to the unsupported bare nose. These are geometry checks, excluding deflection, actual hardware, fabrication and resistance.

The requested A plane X7505.625 has approximately**−124.619949 mm** at that full nose and is rejected as a complete-frame arrangement. Its local60 ×100 foot fitting the stock does not cure that conflict. C avoids an additional new eave trimmer/post introduced just to rescue A.

A full-eave primary fromY7550 to12200 extends**532.5 mm beyond each bearing**. Keep this overhang explicit in the new bending/shear/load programme; no cantilever resistance or owner exception is silently earned. Geometric nose clearance is not an overhang calculation.

The court FIRST window centred6700 has width1000, spring2550, head2850 and radial-ring trial215. On the3800 FFL datum its circle centre isZ6083.333333 and outer radius781.666667. At the C head's west edgeX7230, outer-ring elevation is6657.879048, below masonry head6830 by172.120952 mm; shifting that edge10 mm west toX7220 gives6666.945172, still163.054828 mm below that head. Thus the authored head does not geometrically cut this trial ring. This says nothing about haunch bearing, arch thrust, bonding or receiver resistance.

## Trace the signed actions without inventing reactions

Let N be downward-positive vertical force at one heel; it is a variable, not a sourced roof reaction. Compression follows primary side walls/diaphragms/bottom skin → registered tapered-web welds → sole → upper bed → head → lower bed → actual receiving leaf → `portal-court` or `portal-garden` steel → its two finite pad interfaces → named lower loggia receiving walls.

Actual portal reaction axes are X4459.375 and7540.625, span3081.25 mm. At C'sX7300, ideal simply supported unit transfer is:

`Rw = N(7540.625−7300)/3081.25 = 0.078093306288 N`

`Re = 0.921906693712 N`

The two signed increments conserve force and X first moment, including N<0. Recompute them with the beam's other actual actions, **replacing overlapping roof proxies**, retaining other floor/wall/member actions once. These are not total pad reactions. Do not also add a240.625N transported moment when the beam split already preserves it. The pad centreX7558.75 is not its reaction axisX7540.625. A transverse±10 mm Y offset introduces a separate±0.010N kNm applied torque, unsupported by this vertical split alone.

For uplift, the compression beds open. Provide one removable dry-side steel tie/cleat at **each** heel to that heel's named portal steel, independent of loose head and masonry tension. Do not invent a second tie per heel to halve its demand. At both lower portal pad interfaces, the existing source establishes compression contact but **no positive tension connection to the lower wall/grid**. The negative unit probe therefore exposes a specific missing lower hold at both ends, including the7.8093% west share. A good upper cleat cannot cure it. Horizontal or torque transfer through a thin vertical tie is likewise not established.

Draw fixed round-hole positive capture, not a fictional freely sliding shoulder-bolt. For an isolated two-support north frame, courtXY-fixed/gardenX-guided-and-Y-free could be investigated, but the continuous ring roof's other fixed points, contact/friction, rotations and imposed movement must control. Fixing both ends is an alternative only if its resulting forces are included. No local slot length, friction capacity, thermal travel or material exception is credited.

The next signed interface case must retain source/design/receiver revisions, one simultaneous case ID shared by both heels, physical application point, force[Fx,Fy,Fz] with Z upwards, moment[Mx,My,Mz], action basis, contact/assembly state and imposed translations/rotations. The current vertical operator supports N=−Fz; nonzero horizontal/moment requests remain unsupported. Moving a wrench uses `Mr=Mh+(rh−rr)×F` in metre coordinates, once. Missing/lost restraint withholds uplift evidence even if every rectangle fits. None of these fixtures supplies a site action or capacity.

## Dry access is a separate physical interface

The original high100 mm-wide tool box atZ6920–7000 intersects50 mm of ordinary C-O70 ceiling comparatorZ6900–6970. The protected176 mm closure is off this cut, not the alleged collision. Do not delete the ceiling to declare access.

C uses a low60 X ×140 Y ×80 Z operation reservation, axis25 mm west of the heel, Z6800–6880/fastener axis6840. The driver starts50 mm roomward of the structural core face:23 mm beyond the source27 mm finish, or13 mm after10 mm setting. This is a maximum equipment envelope, not a supplied tool or hand/posture demonstration. A new removable cover/leg/strap profile must actually fit that stand-off; the previous A cover/strap geometry cannot simply be inherited.

A concrete fixed-splice direction is a roof strap descending toZ6810 and an outboard receiver leg spanning6810–6890, placing the retaining axis6840 wholly in steel-to-steel hardware outside the lower head bed. Ending a strap6830 leaves only10 mm to an illustrative20 mm hole and breaks its end. Keep actual hole, edge, captive-thread, tab and socket geometry explicit. No welding to concrete or tension anchor solely into unreinforced masonry is credited. The fixed leg must continue mechanically to portal steel. A25 mm X fastener offset creates a local0.025U kNm wrench contribution under uplift U and needs connection calculation.

Use surveyed flush fixed interfaces, not an unexplained lap gap or free slip. Preserve a separately supported air/vapour return behind removable finish, sealed around fixed steel independently of the cover. Removing the cover must expose hardware without opening that boundary. The local receiver, cover, hardware and first/reverse release remain unqualified pending an exact fixture. Final fit, an assumed pre-cover assembly sequence, a bounded operation reservation and demonstrated buildability are four distinct claims.

## Decision, alternatives and primary guidance

C provides the least new structural machinery found: an inboard full primary, a full-leaf head and the same shallow heel. A fails the full nose and requires an additional eave support/layout change. B, an isolated post atX7540.625, adds a3.138 m post and base/cap joints while retaining the same missing lower tension hold. Lowering the200-profile head instead moves the junction into ceiling/access territory. Prefer C for continued pre-site development; no option earns whole-house acceptance.

[SCI Simple connections](https://steelconstruction.info/topics/design/simple-connections/), retrieved11 December2026, requires actual joint forces, required rotations and assumed directional restraint; eccentric details need special consideration. This supplies a principle, not a standard detail or capacity for this seat.

[SCI AD360, July2011](https://www.newsteelconstruction.com/wp/ad-360-movement-joints-in-steel-framed-buildings/) requires actual movement and installation position to be accommodated, and warns that shoulder-bolt/slotted fin details can deform, impede movement and lock under repeated shear. It supplies no free-sliding law or current compliance verdict here.

[SCI AD378, November/December2013](https://steelconstruction.info/upload/Wiki-Files/c/cc/AD-378.pdf) identifies concentrated-load web resistance/effective loaded length as checks relevant to stiffeners. The portal's earlier major-axis bending screen is not a local flange/web bearing pass. No unrelated beam resistance is borrowed.

The new receiving base/head, primary layout, profile, overhangs, diaphragms, roof rise and restraints invalidate old local quantities, pressure, structural and vertical weather/support evidence. Pitch, plan catchment and unrelated floor geometry remain controls; old hydraulic results do not survive the350 mm floor translation plus132.405350 mm roof-only rise. Recompute actual drips, receivers, collection and supports rather than raising gutters blindly. The precise remaining structural barriers are the same topology's signed coupled actions, local load introduction/contact/member resistance and the portal's positive lower tension path. Digital fit, internal challenge and ordinary compilation are not physical proof or construction permission.
