# Plant exchange: component evidence and missing interfaces

**The existing package is not a catalogue-qualified replacement assembly.** Retain its geometric reservation, but reject a claim that its complete replacement has been demonstrated. The widest vessel is a bespoke pressure-rated order with no supplied factory general arrangement; a stock comparator cannot provide its missing interfaces.

Evidence inspected 11 December 2026 against main `bed78169f6e509ba472f02a313d95fafaf35047e`. This is evidence collection for the same occupied Plant/fitted east-opening comparison as [the existing operation result](plant-exchange-operation-result.md), not adoption of that comparison into the nominal house. The source of installed apparatus is `studies/current-house-services.json`; its `plant` entries distinguish the cylinder, buffer and independent safety assemblies. The current branch compiler derives its station shift; the reference candidate JSON's Y4000 is not permission to overwrite the compiled Y3975 station.

## Package and primary sources

| Object | Evidence that can be retained | Missing evidence that prevents complete replacement admission |
| --- | --- | --- |
| Current DHW order: bespoke mineral-clad direct cylinder, Ø760 ×1650 mm, minimum 300 L useful, 3.5 bar duty | This is the house's authored order requirement. Howden explicitly offers custom dimensions and connection locations. | Exact pressure-rated order/revision; all connection faces and projections; feet and base fixings; drain invert/internal retained volume; dry mass/CG; approved pickup/capture and release geometry. |
| Howden MS103 stock comparator | Catalogue p2: 370 L, Ø760 ×1650 mm, inlet height D380 mm, 2-inch inlet/outlet and secondary return, 118/488 kg empty/full; listed under 25 m working head. | **Rejected at the house's 3.5 bar duty.** Its dimensions, supports and masses do not qualify the bespoke article. |
| Separate UK Cylinders FCBVS0300 buffer | May/25 brochure printed p18: Ø545 ×1975 mm, 45/335 kg dry/full, seven 1-inch female connections, 3 kW immersion and three control pockets. | Exact 300 L port face positions, capped projections, lowest draining invert, remaining liquid, base interface and approved loaded capture. |

Primary sources: [Howden MS catalogue, pp1–2](https://www.howden-electric.com/wp-content/uploads/2025/07/MS-Catalogue.pdf), [Howden product page](https://www.howden-electric.com/product-catalogue/ms-calorifier-building-services-water-heater/), [UK Cylinders May/25 brochure, printed p18](https://ukcylinders.co.uk/downloads/UK_Cylinders_FlowCyl_Heat_Pump_Cylinders_Buffers.pdf#page=18).

**Do not mix the buffer revisions.** The [older November 2024 manufacturer brochure](https://ukcylinders.co.uk/wp-content/uploads/2025/02/UK-Cylinders-Ltd-FlowCyl-Heat-Pump-Cylinders-Buffers-NEW-Nov-24.pdf) gives FCBVS0300 at 1924 mm. The house uses 1975 mm from May/25. Taking the earlier height would manufacture 51 mm of headroom. Neither schematic gives a dimensioned 300 L port schedule.

## Recovered buffer installation evidence

The manufacturer's [FlowCyl Direct product page](https://ukcylinders.co.uk/cyl-products/flow-cyl-direct-unvented/) links its FlowCyl Buffer menu to [Direct Buffer Store Installation Manual V1 Sep 2024](https://ukcylinders.co.uk/wp-content/uploads/2026/03/UK-Cylinders-Direct-Buffer-Store-Manual-V1-Sep-2024.pdf). This family manual is useful, but not a 300 L factory drawing.

Its printed p2 calls for upright installation on a flat base supporting maximum filled weight, connections facing an accessible opening, and 1-inch female BSP connections adapted to 28/22 mm copper compression fittings. It limits the primary system to 3 bar and preserves unhindered connections to pressure relief and expansion. Its handling guidance requires assistance as appropriate and upright storage. Drawings on pp3–4 cover 50/90/150 L examples; they do not establish this 300 L vessel's port coordinates. The manual supplies neither a rated lifting interface nor a full drain/disconnection sequence. These instructions constrain the proposal; they do not qualify a trolley, drained mass, human carry or complete isolation.

## A joint is more than a graph node

`compiler/reference-house/current-design/inlet-plant-release-paths.ts` already labels the Plant tee's coordinate basis as an authored tee junction, with physical socket positions unqualified. The compiled point `[11360,3975,2260]` is a junction centreline. It supplies no socket mouth, seal face, nut edge, body end or counterhold flat. The terminal trial `[10131.5,4018.71,380]` likewise is not a factory-certified cylinder connection. Its Z380 is a trial port axis, not an established lowest flowing invert. Subtracting the proposed wet-bottom Z160 gives a 220 mm **axis-to-bottom separation**, not a proved trapped-water depth. The actual bore/invert and internal passage are needed to calculate a residual level or retained litres.

The [Conex compression technical brochure dated 17 February 2025](https://conexbanninger.com/en/wp-content/uploads/sites/12/2024/08/Conex-Compression-Tech-Brochure-International-17-02-25-New-Branding-WEB.pdf), printed pp8–10, describes stopped bodies, olives and capnuts. At 28 mm it lists 26 mm insertion depth and a 39 mm nut spanner. That is assembly geometry, **not** a documented complete withdrawal stroke. The retained olive, fully parked nut, fitting cone, counterhold and removal direction must be included. A stopped compression coupling cannot be treated as a transverse-release union.

## Documented ordinary union comparison

[Aalberts VSH XPress S11, item38182, 28 mm](https://aalberts-ips.co.uk/products/item/38182/) is a real three-part flat-seal union with two press ends. Its page identifies a 0.33 kg bronze/EPDM assembly, PN16, 46/40 mm spanner flats, dimension labels l1=33/l2=41 and z1=10/z2=17 mm. Its product-info envelope is 50×50×75 mm; another ETIM field says length50 mm. Do not convert that inconsistent field into an exact face coordinate. The manufacturer instructs clean supported sealing flats, hand tightening followed by 1/8–1/4 turn and warns against overtightening.

This is a credible **conventional candidate**, not a selected house fitting. EPDM and associated constituents have no owner material admission here. The inspected page does not give minimum separation to clear every locating feature, union nut parking travel or the space for both real tools. No zero-pilot or zero-stroke claim is earned. The [S69 item38816, 28×R1-inch](https://aalberts-ips.co.uk/products/item/38816/) also exists, but substituting a BSP adapter does not close those omissions or establish the bespoke vessel thread.

Prefer removable plant-side service spools with accessible demountable joints, fixed-side counterholds and independent temporary rests over disassembling a stopped tee. Keep the incoming branch unchanged. Selection still requires actual component faces and a measured/documented release stroke before any geometric pass can qualify that interface.

This preference is **not a drop-in S11 substitution at the current high split**. The source polyline changes direction there; the compiler's terminal-direction audit rejects a straight union at those unaltered tangents. A new coaxial local landing needs authored bend/straight geometry, support and renewed release/tool checks, as described in the [services review](plant-exchange-services-review.md#current-high-split-rejects-a-straight-drop-in-union). Conversely, a coaxial lower split establishes only a necessary alignment condition, not an actual joint face or clearance. Conservative tool-envelope rejection against a retained home box is a screen failure, not proof that a specific tool hits the actual round vessel.

## Exact information required for the next admission

| Interface | Required dimension or evidence | Why a centreline/insertion number cannot substitute |
| --- | --- | --- |
| Each cold/hot/return/primary joint | Stable component ID and manufacturer revision; seal/socket face XYZ and outward axis; retained and removed halves | Determines which part moves and where its exposed end actually lies. |
| Every demountable joint | Minimum full-parting travel including pilots/cones; fully released nut/bolt parking extent; assembly tolerances | A loosened nut can still trap the spool; insertion is not demonstrated disassembly. |
| Tool and counterhold | Exact tools, jaw/shaft thickness, head envelope, engagement depth, turn/reindex sector and independent reaction location | Across-flats size alone does not prove access or swing. |
| Vessel drain and each isolated low pocket | Lowest wet invert, air-admission path, retained inventory and receiving/hose connection geometry | A high tee opening can leave a charged or water-filled low leg. |
| Installed-to-mobile transfer | Native supports, accessible release, load/CG, continuously supported intermediate states, capture attachment and complete moving envelope | A route beginning with the vessel already on a trolley skips the governing operation. |

The smallest useful physical interface trial, **after** a matched drawing exists, is the actual isolated two-joint spool mounted at the represented spacing with its intended supports, insulation openings, nuts and two tools. Drain to a measured receiver, part both joints fully, park fasteners, move to the first supported rest and refit without flexing retained pipe. Record travel, tool sectors, residual water and leakage on reinstatement. That trial cannot qualify the unknown pressure vessel or its installed-to-rolling transfer; those require the exact ordered article and its matched support trial.

## Alternative product search boundary

A manufacturer change is not automatically a simpler repair. [GMS](https://gmsthermal.co.uk/products/storage/electric/) offers electric calorifiers and [mineral-wool/aluminium Type MA insulation](https://www.gmsthermal.co.uk/products/storage/electric/insulation.html), but the inspected pages do not bind an exact pressure-rated article, complete port/support geometry or replacement envelope to this house. [World Heat's current storage-calorifier table](https://worldheat.co.uk/storage-calorifiers/) lists a 440 L comparator at 6.7 bar design pressure and 250 kg empty, with order-specific drawings. Even that empty vessel consumes the existing 250 kg complete-dry-cargo ceiling before a carrier, and its heat-source/material interfaces require a fresh choice. Neither is admitted as a drop-in replacement. Retain the current bespoke requirement rather than borrowing the pressure rating of one product, the mass of another and the geometry of a third.

No house source geometry, incoming-water design or manufacturer product selection is changed by this evidence note. It introduces no computational method. The owning compiler may screen explicitly supplied geometry, but absent component dimensions and physical facts must remain unassessed.
