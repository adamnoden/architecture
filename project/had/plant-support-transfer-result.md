# Plant cylinder support transfer

Pinned source: main `5c3633b0a45061d7a59423e16f4c57b0ec621a04`; #1779 head `a89103d2a1d404189aeb613f7d6c97778890d901`, merged as `fa75345a5be86c81d6322dc514ba5f60d2b7e358`. The occupied installation is a design reservation; no actual installation or transfer event is evidenced.

**Reject the present unqualified vessel/carrier package. Retain the room and fitted east route. Require one port-matched, mineral-clad, pressure-rated direct-DHW vessel with a factory-qualified captive base from day one, an east-accessible fixed dock, and a separate independently supported receiver.** This closes the decision on the current package. It does not claim that the replacement package exists or is mechanically proved.

## Same-case reservation

The [occupied service selection](inhabited-services-selection.md) requires direct DHW, at least **300 L useful at 3.5 bar operating duty**, a low 3 kW element, separate T&P and expansion protection and matched cold/hot/return/drain interfaces. The nominal jacket remains **Ø760 ×1650 mm**, installed at X9830/Y4250; the **complete captured transport gauge is Ø830 ×1830 mm**, initially X9848/Y4248. It includes the carrier, base, wheels, restraint, retained valve, caps and everything else moving with the vessel.

The 903 mm finished throat gives an absolute optimally centred circular-width bound of **903 − 2 × (25 + 10) = 833 mm**. The authored route is tighter: Ø830 gives 26 mm minimum, Ø832 reaches the 25 mm criterion and Ø834 fails at 24 mm. The jacket has only 53 mm west and 73 mm south to finish; these are not qualified tool or sling spaces.

The complete dry design ceiling is **250 kg including hardware and receiver**, plus at most 2 kg residual: 2472.12 N at g=9.81. The earlier 1.5-factor one-wheel comparison is 3708.18 N; it is an action, not a caster or floor capacity. Exact vessel/combined mass and 3D CG remain missing. The drain-module cradle and the pipework `plantCarrier` do not qualify the cylinder receiver; its [ground-floor load path](../str/service-room-ground-load-development.md) needs its own real reactions.

## Equipment screen

Catalogue empty weights describe the listed article. The drained package requires measured or factory-bounded residual, hardware mass and centre of gravity. Nominal water capacity also needs a useful-capacity check. None of these publications supplies the approved dry bearing-to-receiver transfer for the stated vessel and room.

| Exact model or class | Relevant documented evidence | Disposition |
| --- | --- | --- |
| Megaflo Eco Plus Direct 95050700 / 95050701 / 95050702 | 3.5 bar reducer, factory T&P and separate expansion. 250/300/400 L nominal, dry 50/57/72 kg, Ø579 × 1737 / Ø579 × 2052 / Ø861 × 1502 mm respectively. [Manufacturer technical data, pp. 5, 10–11](https://www.heatraesadia.com/-/media/Themes/Heatrae/Literature/Technical-Data-Sheets/Megaflo-Eco-Plus_technical-data.pdf#page=5) | Reject. 250 L fails capacity, 300 L exceeds the complete height before hardware by 222 mm, and the 400 L bare jacket exceeds the best-case throat by 28 mm. |
| Telford Tempest TSMD300 | Current manufacturer sheet: 300 L nominal / **294 L actual**, 3 bar operating, 12 bar maximum incoming and 7 bar T&P setting, Ø580 × 1750 mm. [Direct data sheet, p. 1](https://www.telford-group.com/uploads/shop/TEMPEST%20DIRECT%20DATA%20SHEET%20-.pdf) | Reject. Actual volume is below 300 L and supplied duty is below 3.5 bar. Incoming limit and relief setting do not increase operating duty. The older sheet's 303 L / 1780 mm variant still has 3 bar operation. |
| Adveco VBB400 | 414 L actual, 8 bar maximum tank working pressure, Ø750 × 1408 mm; T&P connection axis 1155 mm from the same drawing datum, PU foam, no dimensioned drain in the table. [Manufacturer TR200553.r2, p. 2](https://adveco.co/wp-content/uploads/2026/06/TR200553.r2-Adveco-VBB-Data-Sheet.pdf#page=2) | Reject as a drop-in. Matching its T&P axis to Z1730 puts its bare top at 1730 + (1408 − 1155) = **1983 mm**, exceeding the complete 1830 mm gauge by **153 mm** before fittings, carrier or stroke. Raising the dock cannot cure this invariant port-to-top difference. It also changes the selected mineral-clad construction. |
| Howden MS103 | 370 L, 25 m working head (about 2.45 bar), Ø760 × 1650 mm, 118 kg empty, standard 2-inch cold and hot connections. [Manufacturer catalogue, pp. 1–2](https://www.howden-electric.com/wp-content/uploads/2025/07/MS-Catalogue.pdf) | Reject stock MS103 on pressure. Retain the catalogue's purpose-built higher-duty class as a way to specify an exact article and integrated base. |
| Joule Cyclone Smart Direct short 300 L TCEMVD-0300NFC | Ø600 × 1600 mm, published empty 53 kg, 22 mm cold/hot, G½ return and T&P. Direct supplied pressure reduction is 3 bar. [Manufacturer range](https://jouleuk.co.uk/products/unvented-cylinders/cyclone) · [Installation manual, pp. 24–25](https://media.plumbarena.co.uk/uploads/files/2018/08/17/Joule_Cyclone_Domestic_Cylinders_Installation_Manual_yCeC37k.pdf#page=24) | Reject supplied duty. The separate vessel design limit gives no evidence of a different approved operating regulator and safety group. |
| Pump World FCTD1045F1 | 300 L catalogue, 6 bar package, Ø580 × 1780 mm, 22/28 mm family connections. [Supplier's exact product data](https://www.pumpworld.co.uk/our-products/proddetail/catid/10612/eid/8198/cylinder-direct-6-0-bar) | Reject current station. Bare height exceeds the 1650 mm jacket basis by 130 mm and leaves 50 mm before the complete moving height limit. Useful capacity, exact rated operation and package interfaces at the required duty, drained mass, CG and bearing geometry remain open. |
| Stiebel Eltron SHW 300 ACE 070075 | 300 L nominal, maximum permissible pressure 6 bar, empty 67 kg, 1593 mm high, 650 mm wide, 790 mm overall depth. G1 cold/hot, G½ circulation. Stationary floor fastenings use a Ø490 mm pitch circle and Ø19 mm holes. [Product data](https://www.stiebel-eltron.com/en/home/products-solutions/dhw/small_water_heaterswallandfloormountedcylinders/floorstanding_cylindersfrom200l/shw-ace/shw-300-ace.html) · [Installation manual, pp. 19, 22, 26](https://www.stiebel-eltron.com/content/dam/ste/cdbassets/current/bedienungs-_u_installationsanleitungen/instructionandinstallationmanual_doc-00060704.pdf#page=22) | Keep as evidence of a defined stationary bearing pattern. The assembled depth exceeds the Ø760 reservation by 30 mm on one axis. The fastenings give no released handling qualification. Useful volume, safety and drainage interfaces and loaded receiver data remain open. |

Compact horizontal stock would require a new station and turn. The 300 L Joule direct horizontal is 1,335 mm long with 3 bar operating pressure. The Dutypoint 4.5/6 bar horizontal 305 L family has a 2,028 mm overall length and a primary coil. Neither resolves the selected direct package at the existing station. [Joule installation manual, p. 28](https://www.plumbarena.co.uk/uploads/Joule_Cyclone_Domestic_Cylinders_Installation_Manual.pdf#page=28) · [Dutypoint Element data sheet, p. 5](https://www.flowtech.org.uk/wp-content/uploads/2025/05/Element-Hot-Water-Cylinders-Data-Sheet.pdf#page=5)

The earlier buffer-transfer equipment also gives a concrete rejection. The Genie GL-4 is rated for 227 kg at a 350 mm fork load centre. The Ø760 jacket places its geometric centre 380 mm from a tangent approach, with the actual CG and any approved under-base engagement still unknown. The TENTE 3470UFR100P62 castor's 160 kg dynamic rating falls below the one-wheel comparison when the full design action is used. [Genie GL-4 load chart](https://manuals.genielift.com/Operators/english/1314200.pdf#page=32) · [TENTE castor data](https://www.tente.com/media/9c/1d/2a/1764723988/ds_TI_990065136_3470UFR100P62_en_GB.pdf)


The [supported-state section](studies/plant-handover-section.svg) locates the missing handover in the occupied section. The [one-page factory drawing request](studies/plant-vessel-factory-drawing-request.pdf) is ready to use and **has not been sent**. The earlier [source-bound plate](studies/plant-support-transfer.svg) is retained as historical comparison evidence.

## Common bearing datum and exact admission bounds

Let B be the actual lowest factory-approved vessel bearing plane, including any captive base that remains with the vessel. Let zB_inst be its installed height above occupied local FFL, dBP the factory vertical dimension from B to directly sensing relief outlet centre P, zB_move(s) the bearing height during each supported state/stroke, and rP(s) the complete retained projection above P. Include the adverse height allowance aH separately, once. The datum equations are:

`zB_inst + dBP = 1730 mm` (installed relief port match).

`max_s[zB_move(s) + dBP + rP(s)] + aH <= 1830 mm` (complete moving upper extent).

Combining them: `max_s[zB_move(s) - zB_inst + rP(s)] + aH <= 100 mm`.

The actual whole package must additionally satisfy `min_s[z_lower(s)] >= 0` and `max_s[z_upper(s)] <= 1830` in the same moving-gauge datum. A higher cap, handle or retained component governs if it rises above the relief assembly. The 100 mm is a combined height-change/projection allowance, not an assumed carrier height, known lift stroke or free vessel-height allowance. The stock 1650 mm jacket does not locate B. A dock rise cannot preserve the installed ports by assertion.

The cold match also requires `zB_inst + dB_cold = 380 mm`; the proposed factory-drain outlet requires `zB_inst + dB_drain = 150 mm`, and its wet low point `zB_inst + dB_low = 160 mm`. Their XY axes and actual directions must match their owning source or withdraw and recompute the affected service evidence. Hot/return ports remain factory drawing inputs rather than invented positions.

For every retained part, base, receiver, wheel, brake, restraint and tool left attached through each movement, its complete XY swept profile must remain within radius 415 mm about the route's cargo centre. At the initial station this is X9848/Y4248. The jacket at X9830/Y4250 consumes radius `380 + sqrt(18^2+2^2)`, leaving **16.8892297 mm** at the governing edge. This is geometric containment spare, not 25 mm connector clearance. Temporary receiver approach and tool operations outside the gauge require their own occupied-room sweep; they cannot be omitted because the final transported state fits.

## Installed fixed/removable schedule

| Interface | Source datum / arrangement | During removal | Admission evidence still required |
| --- | --- | --- | --- |
| Approved vessel base and dock | Exact B is unknown; jacket centre X9830/Y4250 | Captive base moves; fixed dock stays; receiver engages from east before dock releases | Factory bearing lands, permitted reactions, vertical contact/gap and setting bounds, capture locks, dock/floor path |
| Directly sensing T&P | P X10035/Y4550/Z1730 | Retained on vessel; detachable discharge boundary downstream of device | Actual valve and cap projections, sensing/pressure qualification; no port/jacket handling credit |
| Expansion protection | X10120/Y4760/Z1720 | Match approved removable group boundary | Exact vessel/safety article and detachable interfaces |
| Common manifold | X10035/Y4660/Z1620; lower tangent X10035/Y4800/Z1480 | Independently support and remove matched group before cargo moves | Three fully separable zero-pilot faces, captive nut travel, counterhold tools, complete later lift and separate dry rest |
| Tundish and D2 | Tundish X10035/Y4800/Z1400 | Remain fixed, supported and open below lower detachable face | Complete retained body/cap/support and actual discharge continuity against same occupied sweep |
| SE cold terminal | X10131.5/Y4018.71/Z380 | Drain first; independently capture both removable branch pieces; retain fixed branch support | Actual fitting projections, release axes, axial engagement, tools and supported rests |
| Dedicated factory low-point drain | Proposed wet low point X9830/Y4250/Z160 to outlet X10208.814/Y4280/Z150, derived from radius380 and front Y offset30; not supplied hardware | External valve/cradle removed; 60x60x10 comparison blank reinstated before transport | Factory passage, full residual/cap envelope, actual low-point drainage and pressure qualification |
| Hot, return, electrical connections | Required interfaces; complete actual positions absent | Disconnect/capture before transfer; reinstate only after native bearing and lock restored | Factory article, exact positions, projections, release/tool sweep and supported parts |

The older discharge first-stroke comparison translates the supported group 65 mm west/28 mm north/12 mm up, opening faces 11.31/9.24/12 mm. Its 42 mm connector and 24 mm spanner dimensions are comparators. No evidence of later supported removal, two-spanner access or temporary dry rest follows. The current engine explicitly leaves complete safety-system geometry and these releases unchecked. Do not import the historical 850 mm route's 66.58 mm tundish-body allowance into the current 830 mm route.

## Required supported sequence

| State or interval | Load path required | Capture and reversal condition |
| --- | --- | --- |
| Installed, cooled, drained and disconnected | Approved captive base → fixed dock → qualified floor | Dock lock engaged; services independently supported, retained valve/caps bounded. |
| Receiver engagement | Dock continues to carry the complete drained load; receiver has separate floor bearing | Receiver engages approved base lands and positively captures while the dock remains available. **First unbound interval: STOP.** |
| Whole handover stroke | Dock and receiver reactions sum to W with moment equilibrium; each contact stays nonnegative and within capacity | Continuous capture; receiver-alone full-load bearing and adverse CG accepted before loss of dock support. |
| Dock separation | Receiver alone carries the vessel through captive base to floor | Receiver lock engaged; dock, release hardware and tools clear the actual departure. |
| Route and first useful rest | Same receiver and real wheel contacts remain supported across actual threshold to X12690/Y4575 | Restraint retained through turns, slope and guards. Return: fixed dock fully seated, loaded and locked before receiver releases. |

The first east leg is 667 mm; the captured route then turns north, east and reaches X11400/Y4575 before crossing to the guarded rest. No source binds actual dock clash, threshold gap/level, wheel reactions or receiver rest capacity, so this sequence is a required factory return, **not a demonstrated transfer**.

## Ranked bounded changes

| Rank | Change | What it buys | Evidence invalidated or still missing |
| --- | --- | --- | --- |
| 1 | Port/bearing-matched factory vessel and captive base; unchanged room and station | Can supply approved transfer lands and retention without cutting fabric or moving the service datum | Actual article, contacts, reactions, CG, profile and support continuity remain missing |
| 2 | Alter the dock/receiver interface while retaining installed port datum | Can create supported receiver overlap and observable locking from east | Any raising of B must satisfy the common-datum bound; cold, drain and safety evidence withdraws if ports move; actual floor reactions/capacities still required |
| 3 | Translate jacket +18 X/−2 Y to cargo centre X9848/Y4248 | Radial spare **16.889→35 mm**; west/south bare jacket clearance **53/73→71/71 mm** | All vessel port axes, dock and factory-drain bindings change; route gauge may remain unchanged only if complete package remains inside it. This does not prove support |

Use rank 1. Rank 3 is a conditional fallback only if actual moving hardware fails 16.889 mm but fits 35 mm. Enlarging the doorway does not resolve missing bearing, capture or service interfaces.

## Acceptance table

| Test | Pass bound | Current result |
| --- | --- | --- |
| Duty | At least 300 L useful direct DHW at approved 3.5 bar operation; separate capacity/pressure evidence | Exact article missing; TSMD300, tall Megaflo and mismatched VBB400 not admitted |
| Bearing/relief common datum | Factory B-to-P dimension and installed B height satisfy 1730 mm match and complete 1830 mm bound | Missing B, dBP, retained projection and stroke; HELD |
| Supported and captured handover | At every interval an independent qualified load path and positive capture persist, with receiver-alone full load before dock loss; reverse order proved | Five phase records unbound; HELD before engagement |
| Reaction/stability | Exact drained and combined 3D CG/residual; force/moment equilibrium, nonnegative reactions and rated bearing/floor capacity in each interval | Unknown; contact polygons alone insufficient |
| Occupied service release | Actual fixed/removable complete bodies, connectors, tools, temporary supports and restored protection fit the same section | Unchecked/unsupported; HELD |
| Moving envelope | All retained components and captured base inside complete Ø830×1830 gauge; receiver/tool approach checked separately | Body-only spare 16.889 mm; hardware unknown |
| Route to useful rest | Same captured assembly, real wheel/threshold continuity, slope and restraint through X12690/Y4575 | Conditional clearance 26 mm interior; 35 mm gate moving/40 mm open. Bearing and control remain HELD |
| Counterfactual controls | Removal of receiver capture, contact gap or datum overrun rejects despite unchanged silhouette; unchanged route stays unchanged | Synthetic adversarial controls exercised; real bearing and capture qualification remains missing |

Unsupported count definition: the real current case is `transfer:null`, yielding **5/5 unbound phase records** (installed, overlap, moving, clear, receiver). This is a record/evidence count. **The number of unsupported physical instants is unknown; zero is not proved.** There has been no witnessed transfer and no evidence that a physical fall occurred. First failed proof obligation: positive supported/captured receiver engagement while the fixed dock remains available.

Minimum clearance before→after this decision: **26→26 mm** interior, **35→35 mm** moving guard and **40→40 mm** open gate because no geometry is adopted. Hypothetical concentric station is explicitly a separate sensitivity, not an adopted improvement. Manufacturer-backed product data do not establish this bespoke bearing/port/capture interface; its numerical package limits and mechanism remain project requirements awaiting factory evidence.

## Reusable screen and evidence handoff

```sh
node --import tsx project/had/studies/plant-support-transfer.mjs
node --test project/had/studies/plant-support-transfer.test.mjs
```

The existing pure `comparePlantSupportTransfer` consumes the same current occupied exchange review and guarded-rest comparison, with an explicit occupied relief datum from the ordinary bound service model. The synthetic method screens whole-phase pad/seat and floor-bearing contacts, adverse planar CG, complete moving hardware, continuously declared capture and a common bearing/relief/retained-envelope vertical datum. It does not admit factory or physical evidence. The actual case remains `transfer:null`; all five real phase records remain unbound and permission remains false.

Removing receiver capture, opening a contact-window gap, moving the bearing or relief datum, or exceeding the retained upper/lower envelope must produce a named diagnostic despite an unchanged jacket silhouette. The unchanged nominal route and the dated drawing are controls. Both exact phase intervals and their guaranteed contacts/capture remain external premises; contact polygons cannot supply contact compliance, reaction limits or dynamic stability.

HAD owns the missing revision-controlled vessel/base/dock/receiver drawing: article duty, useful volume, bearing-to-port dimensions, complete swept retained profile, actual drained and combined CG/residual, support reactions, positive capture, engagement/release tolerances, actual tooling and reinstatement. STR consumes its real reactions to assess the existing floor and threshold. Threshold levels, gaps, slope, wheel contact and route controls are separate required inputs before supported arrival at the first useful rest can pass. No floor strength, manufacturer handling approval or lift stroke is invented.

**Change effects.** No room, doorway, dock elevation, port, route or accepted services are changed. A supported parameter edit recomputes the necessary screen; a missing capture or occupied datum withdraws the synthetic affirmative; a wrong source/rest identity rejects. An actual article or geometry selection must recompile `plantExchangeReview` from the same engineering document before guarded-rest/support evaluation. Reusing inherited route failure arrays after mutating a profile is invalid. The stage graphic and supplier request are pinned design enquiries, not dynamically accepted current house proof; regenerate and re-review them if their controlling geometry or service source changes. No automatic browser edit is exposed.

**Decision close.** Reject the present package. Specify the smallest replacement interface at the unchanged station; hold admission at receiver engagement until the factory return satisfies the acceptance table. The exact missing dimensions and pass/fail bounds are on the unsent request. No claimed transfer, procurement, supplier contact, installation or construction approval follows.
