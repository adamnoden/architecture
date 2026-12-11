# Study lighting feeder — component evidence and rejection

11 December 2026. Bounded IAS-ROOM-LIGHTING comparison, pinned to main
`bed78169f6e509ba472f02a313d95fafaf35047e`. No product selection, material
admission, electrical qualification or physical trial is supplied here.

## Exact feed and installed datums

The selected feed is `DB-UTILITY/L3/STUDY-LIGHTING`, the continuous
`Pyrotenax2L2.5` cable, nominal outside diameter **6.6 mm**. Do not substitute
the local branch's 2L1.5 cable. Authoritative dimensions live in
[the component requirements](studies/lighting-component-references.json),
consumed by the existing circuit/installation derivation. The ordinary
[lighting receipt](studies/working-study-lighting.results.json) records the
following derived main-baseline coordinates, in millimetres:

| Interface | Baseline datum |
| --- | --- |
| North wall crossing | `study-L-north`, centre X960 / Y3247.5 / Z2925; axis along Y |
| Structural core | Y3177.5–3317.5, 140 mm thick |
| Complete wall including linings | 194 mm, including 27 mm at each face |
| Fixed source enclosure | `IAS/STUDY/fixed-sourcebox`, X890 / Y3094.5 / Z175; width225 / depth75 / height100 |
| Installed feeder entry | X1115 / Y3118.5 / Z250; axis along X |
| Raw guide requirement | outside18 / wall1 / clear16; minimum mouth14 |
| Temporary end requirement | outside10 / length20; **authored envelope, no matched supplied part** |
| Guide allowances | eccentricity0.5 and radial clearance0.5 |

The sleeve axis and installed termination axis differ. A catalogue length
on the sleeve axis cannot establish removal of the installed source end.
The 11 mm historical entry-thread length is **not** evidence of enclosure
wall thickness or the installed wall/washer/locknut stack.

## First-party sources and their limits

Links were opened or retrieval attempted on 11 December 2026. Existing
historical dimensions remain historical; a failed retrieval is not a fresh
inspection of the document.

| Evidence | Finding and permitted use |
| --- | --- |
| [Chemelex Bare Fire Survival MI Wiring Cable](https://www.chemelex.com/en-gb/pyrotenax/products/bare-fire-survival-mi-wiring-cable) | Current first-party page confirms copper construction, magnesium oxide and light-duty500V family. It does not expose a dimensioned 2L2.5 item or qualify this replacement operation. |
| [Chemelex Standard Termination Kit](https://www.chemelex.com/en-gb/pyrotenax/products/standard-termination-kit) | Current first-party page describes RPS screw-on seals and a105°C limit. No complete current supplied assembly dimensions, pulling head or detachable-tail instruction is furnished. |
| [nVent CDE0923 UK termination instruction](https://www.nvent.com/sites/default/files/acquiadam_assets/2021-01/PYROTENAX-IM-CDE0923-MiFireSurvivalCable-EN.pdf) | Historical manufacturer-authored evidence retained by [MAT](../mat/services-mineral-cable.md): size20 gland22mm across flats, nominal21mm projection,11mm thread; seal pot14.8mm diameter ×16.7mm long; locknut27.7mm across corners. Historical sequence preloads gland before permanent pot. Direct retrieval failed this session; exact supplied revision and complete installed stack remain unqualified. |
| [nVent CDE0937 UK installation guide](https://www.nvent.com/sites/default/files/acquiadam/assets/Pyrotenax-IM-CDE0937-MI-EN.pdf) | Existing MAT/installation evidence retains ordinary6D bend basis and actual end-protection/testing duties. Direct retrieval failed this session. Do not import a different installation system's numerical limits. |
| [Barton BS adaptable box](https://barton-engineering.co.uk/bs-adaptable-box/) | Current first-party page lists steel225×100×75 enclosure and flanged lid with M5×8 screws. It does not dimension the custom entry setout, sheet thickness, fitted washer, terminal holder or full internal clearance. |
| [Chemelex H57987 industrial installation manual](https://cdn.chemelex.com/Product%20Documents/Installation%20Manuals/Pyrotenax-IM-H57987-MIindustrialwiring-EN.pdf), printedpp4,6,12–13 | First-party negative comparator only: temporary end seals protect against moisture; pulling attachment is separately made to the sheath and factory pot/tails receive separate protection. **This manual concerns Alloy825 industrial cable and US/Canadian systems. It cannot qualify the UK copper2L2.5 cable, its head dimensions, bends or pulling loads.** |

## Component disposition

Reject withdrawal of the complete sampled RGM/RPSL end through the existing
14 mm mouth. The pot alone is14.8 mm diameter; the gland's22 mm across-flats
body and locknut are larger still. A20 mm nominal thread or formed bore is
not a14 mm clear-passage result. An installed washer can enlarge the moving
envelope further; its size has not been documented.

Reject naming the authored10×20 mm envelope a supplied **pulling cap**.
Moisture/storage sealing establishes no attachment strength, snag resistance,
bend behavior, actual outside dimensions or compatibility with a pulling
rope. No suitable small pulling head was documented in this source recovery.

A stationary accessible termination with a moving cable portion is a
geometric comparison only. It must identify which part moves, how a consumed
permanent pot is removed/remade, how the raw end meets the applicable supplied cable handling requirements,
and whether the gland can actually release or accept the replacement cable.
No retrieved source establishes a reusable quick-disconnect RGM interface.

The simpler conventional comparator already belongs to the circuit's
`consumedCableRenewal`: isolate, disconnect, open accessible route fronts,
release supports, cut the consumed cable into supported lengths, feed/form a
new continuous protected length progressively, remake matched permanent ends,
restore supports/closures and test. Cutting the retired cable is not recovery
of an intact assembly and does not establish actual new-coil handling. The
remaining accessible sleeve still needs a documented end-protection/feed
method; lack of pulling-cap evidence must remain visible.

## Smallest remaining component qualification

Obtain one matched current **2L2.5 cable plus RGM/RPSL end assembly** and its
manufacturer instruction, plus the proposed sleeve/mouth and actual
end-protection or pulling attachment. Record measured assembled outer
geometry, washer/locknut stack, entry-wall thickness and axial datum. A dead
specimen must demonstrate the selected release and replacement through the
actual sleeve with its declared misalignment, allowed bend and tool access,
while preserving end protection and retained enclosure support. An electrician's
actual termination and electrical tests remain a separate physical/electrical
qualification; the comparison authorises no live work or procurement.

## Narrow follow-up: can straight push-feed avoid a pulling head?

The live [Chemelex download catalogue](https://www.chemelex.com/en-us/pyrotenax/resources/downloads#q=pulling)
was inspected in Chrome on11December2026 after indexed lookup failed to
recover a matched UK method. Its `/en-gb` entry redirected to `/en-us`.
Exact searches for `CDE0937` and `CDE0923` each displayed no results.
The `pulling` search returned Americas commercial/industrial systems,
QuickTerm/tool documents and System1850 material. None establishes the UK
2L2.5 feed's actual protective-tip dimensions or straight push-feed method.
This is a bounded search result, not proof that no manufacturer document exists.

**Straight hand push-feed through a short accessible sleeve** is a reasonable
simpler operation to investigate: it avoids a rope attachment and its larger
pull head. It does not establish that an unspecified storage seal survives
sleeve abrasion, axial force or buckling. The10×20mm envelope remains an
authored protected-end requirement with no supplied part. The missing
qualification is the current applicable UK installation/end-protection
instruction or a matched dead-specimen demonstration, including measured
tip geometry and the applicable supplied end-protection requirement. The present
protected-tip reservation is an authored conservative comparison, not a universal
claim that every MICC product needs a temporary moisture seal. No Americas pulling rule,
load or minimum bend is substituted for that missing evidence.


## UK raw-feed alternative — evidenced, unselected

A different UK manufacturer's documented method supplies a credible ordinary
alternative to a cap-dependent feed. Wrexham's currently posted
[ADS002 Issue C,14March2023](https://wrexhammineralcables.com/wp-content/uploads/2021/06/guide-to-installation-v5.pdf),
p4, permits unsealed installation: its stated20–40mm end penetration is removed
by subsequent sheath preparation. This documents end condition, not permissible
push force, freedom from abrasion or an actual replacement trial.

Its [CDS001 Issue E,22July2021](https://wrexhammineralcables.com/wp-content/uploads/2021/11/wmc-2-core-light-duty-datasheet.pdf),
pp2–3, gives bare2L2.5 diameter6.6mm, minimum bend39.6mm, mass184kg/km
and exposed bare rating28A. The existing Pyrotenax comparison uses187kg/km
and30A. Equal outside diameter does not establish interchangeable electrical
or support evidence. The source schedule would need a separate named Wrexham
alternative with its own rating, mass, fixings and matched end kits; no mixed-brand
end assembly is qualified.

[ADS004 Issue D,20February2023](https://wrexhammineralcables.com/wp-content/uploads/2021/06/sealing_terminating-v2.pdf)
identifies WRGM2L2.5/20 and WRPS/WRPSL2L2.5 and retains gland-before-pot
assembly. It also explicitly identifies polypropylene closure and PVC sleeving.
Those constituents remain subject to the existing MAT policy; this comparator
approves no material exception. No detachable stationary-pot tail is supplied.

Historical contrary evidence also needs preserving: Pyrotenax's **IS470,
republished March2005**, indexed inside an
[old project O&M bundle](https://www.scribd.com/document/386876490/OM-For-Feeder-Pillars),
describes self-blocking insulation and says temporary seals are unnecessary
during storage/installation. This is an unresolved historical lead, not a
currently matched supplied instruction; it cannot release the current cable's
protection requirement. It does prevent treating hygroscopic insulation as
universal evidence that every raw MICC end needs a storage cap.

Retain the exact current Pyrotenax feed and its explicit documentary hold.
Keep Wrexham as an earned, unselected raw-feed comparator, rather than silently
changing vendor to clear a diagnostic. Geometric staging can be completed
independently; the source/electrical/material applicability decision remains
separate.

## Ordinary spent-cable cutting tool

The historical manufacturer-authored **CDE0923 Rev2** is now directly
recoverable through a [distributor document mirror](https://asset.eezybridge.com/ad7e7626-8f4a-4edb-b78d-9ca040e321dd/2565793).
Its p3 specifies a hacksaw for the initial cut to length; the subsequent
rotary tools strip the sheath. This supports an ordinary hacksaw comparator,
not a claim that a tube-only cutter severs the complete MICC assembly. The
mirror is a recovered historical edition, not the current supplied instruction
or a manufacturer procedure for this particular in-place dismantling operation.

[Bahco228 manufacturer's product data](https://www.bahco.com/int_en/junior-hacksaw-with-steel-profile-frame-150-mm-228.html)
provides **270mm total length,150mm blade length and60mm height**, with a
32TPI metal-cutting blade. It does not supply a complete transverse extent,
toothline/end locating dimensions or an operating stroke. Those must remain
unknown or expressly authored accommodation requirements, rather than
catalogue dimensions inferred from an image.

The selected operation retains the top face during feeder renewal. Its
ordinary spent-cable cut is roomward at approximately **X1100/Y3118.5/Z2925**,
with32mm from cable centre to the room wall faceY3150.5. The operation needs no flush cut near
the sleeve mouth or retained-stub escape for top-panel release.
A blade oriented vertically with its bow roomward is an operation to assess
against the actual source obstructions, support positions and worker access.
Tool insertion, full strokes, hand protection and supported cut pieces need
joined geometry and a dead demonstration; the published270/150/60mm values
alone establish no actual-tool-fit, cutting-force or electrical qualification.
No cut, purchase or material adoption has occurred.
