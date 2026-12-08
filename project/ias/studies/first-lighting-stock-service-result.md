# First-lighting sleeve: stock dimensions do not solve removal

**Decision: do not substitute the stock tube for the existing shaped comparison.** A hard 15 × 1.2 mm copper stock comparator buys radial space around the tube but comes within 0.143 mm of failing the covered cable check. More decisively, even an optimistic direct grasp cannot reach the room mouth from the retained upper platform. No dry, independently supported first rest is reached or demonstrated. The earlier shaped detail remains an unadopted geometric reference, not an installed selection; IAS-ROOM-LIGHTING stays open.

## Actual cut and single alternative

This is the saved occupied Study, `DB-UTILITY/L3/STUDY-LIGHTING` through `study-L-north`, not the adjacent raw socket or a nominal wall. The axis is X960/Z2925. On that axis:

```text
STUDY / room side                                    far side
Y3150.5          Y3177.5                      Y3317.5       Y3344.5
│<-- 27 lining -->│<------- 140 core --------->│<- 27 lining ->│
  26 clear mouth    Ø20 permanent bore retained    14 clear mouth
  25 taper + 2 land   independent stock body       2 land + 25 taper
```

The proposed dry mock-up splits the piece at the core faces: a straight core tube and independent tapered mouths in the replaceable linings. There is no credited telescoping overlap, protruding pull, collar, seal or fastener. The physical core fit and the clear profile are independent tests. [SINTEF PS 0013](https://www.sintefcertification.no/product/index/380) names the exact hard Yorkshire R290 15 × 1.2 stock. [EN 1057 Tables 4–5](https://standards.iteh.ai/catalog/standards/sist/dd34cd96-9ea3-4321-b61c-3817306db354/sist-en-1057-2006a1-2010) provide the dimensional comparator, ±0.04 mm on any local OD in this hard range and ±13% wall including the concentricity allowance. Applied to this section, largest OD is **15.04 mm**, local wall **1.044–1.356 mm**, and the minimum opposite-wall diameter budget **12.248 mm**. This is not a guaranteed coaxial through gauge, a certificate for a delivered part, or evidence that plumbing tube is fit for electrical use. The shared solver evaluates a *conditional* cylindrical clear gauge with that diameter; its equivalent wall-model outer dimension is not the catalogue outer dimension. A separate clearance check uses the larger actual stock OD through the core only. In particular, that OD leaves **0.480 mm** radial after both existing 1 mm allowances; it does not increase either shoulder opening or serve as a licence for an added joint. The ideal uninstalled room-mouth shell still asks for a roughly **32.07 mm** opening in the replaceable lining.

| Replay, unchanged cut/crew/ports | Result |
| --- | --- |
| Existing 14 mm straight full-wall guide | 11/81 phases fail; the unchanged exact face witness is retained. |
| Retained shaped Ø16/14 core | Bounded geometric pass: +1.061 mm covered cable reserve; no remaining authored outer installation reserve. |
| Actual dimensional comparator with conditional Ø12.248 clear profile | +0.143 mm covered cable reserve and +0.480 mm radial outer budget. With the original bore, crew, raw socket, and cut retained, only geometric passage under the stated assumptions passes. |
| Adverse synthetic Ø11.748 entire clear throat | −0.120 mm covered cable reserve; rejected by the same ordinary candidate checker. This is a 0.50 mm total diameter loss control, not a claim about any actual edge/joint. |

The model's existing axial **10 × 20 mm** temporary-tip envelope is retained, not substituted for a supplier cap or a fitted, tilted/seated cap profile. Neither the stock source nor a nominal gland thread proves uninterrupted end treatment, the actual passage, the outward gland projection or the nose.

## Service contact and first rest

The installed-axis comparison is not a change in the permitted maintenance sequence. The current authored upper shoulder is **[1300, 2650, 2700] mm**, facing a flush room mouth at **[960, 3150.5, 2925] mm**. Its centre is **645.54 mm** away. Treating the mouth as a full enclosing ball of radius **14.04 mm** gives an optimistic lower bound of **631.51 mm** for *any* mouth contact, still **31.51 mm outside** the existing 600 mm geometric reach limit, before a tool, coupling, grip clearance or the 27 mm axial extraction. The existing 568 mm cable-hand result measures a different contact to the east, not this mouth. This rules out the retained platform and direct grip; it does not establish that every possible separately designed service station must fail.

The authored removed-accessory-fronts territory is **X2450–2650/Y1450–1650**; it is not assigned to the tube or its separate mouth and no second vacancy is assumed. There is no independently authored tray, support, route or joint that connects the proposed removal to a rest. The necessary first action already fails, so neither the current cradle nor a dry floor area establishes a removable sleeve.

**Next physical evidence, before revisiting the candidate:** use a dead, representative Study bay with the actual core/linings and retained joinery. Supply one measured end-treated tube and detachable mouth joint, full-length concentric gauge after joining, actual leading cap and gland section, and an independently supported near-mouth catch/rest with its own collision-checked access and intact closure. The reach result makes a justified platform relocation or a defined captively guided release necessary; the present drawing defines neither. Do not infer support, force/grip, repeated retrieval, seal/fire/air/acoustic performance, electrical suitability or installation from this comparison.

## Repeat

The [input](first-lighting-stock-service-inputs.json) and [receipt](first-lighting-stock-service.results.json) are opt-in only. No accepted house, core aperture, lining default, binding or project state is changed. This recipe forms the same saved-stage choices directly from the supplied stock sizes and existing v4 reference. The receipt binds the unchanged saved house, inputs, source identities and full stage hashes. Only a temporary replay document on standard input changes.

```sh
study=project/ias/studies
house=project/ccr/studies/working-house-comparison.json
for case in straight retained stock adverse; do
  jq --arg case "$case" \
    --slurpfile v4 "$study/first-lighting-lining-reserve-inputs.json" \
    --slurpfile size "$study/first-lighting-stock-service-inputs.json" '
    ($size[0].stock | (.nominalOutsideDiameterMm - .localOutsideDiameterToleranceMm)
      - 2 * (.nominalWallMm * (1 + .wallFractionTolerance))) as $clear |
    .stages.studyLightingLining = {choice:
      (if $case == "straight" then null
       elif $case == "retained" then $v4[0]
       else ($v4[0] | .coreSleeveOuterDiameterMm =
         ($clear - (if $case == "adverse" then $size[0].adverseFullThroatDiameterLossMm else 0 end)
           + 2 * .liningNormalShellThicknessMm))
       end)}
    ' "$house" |
    node --import tsx scripts/compile-current-design.ts --bundle - |
    jq -r '.engineering.studyLightingLining.status'
done
```
