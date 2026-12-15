# Lodge hatch: proposed flush rim and first rest

**Hold the installed route.** This comparison draws one flush hatch and asks whether a rigid gauge, already clear of the opening, could move to a separate rest. It does not choose a cover, prove the mouth or throat, or show continuous support. Keep the selected inlet, Utility branch and plot grade unchanged.

![Longitudinal section, plan and transverse section of the proposed flush rim and first rest](lodge-open-rim-section.svg)

## Datum and section

The [Lodge study](https://github.com/adamnoden/architecture/blob/4116074e9f54b717e60831b61d2c00d02b7e756e/project/had/studies/boundary-service-lodge.json) provides the provisional 600 × 600 mm chamber plan. The [pressure-exit datum study](https://github.com/adamnoden/architecture/blob/4116074e9f54b717e60831d2c00d02b7e756e/project/had/studies/lodge-pressure-exit-datum-study.json) leaves the actual fixed faces and receiving rest unset. Draw dimensions in chamber-local millimetres, not house or plot coordinates. All drawn faces except the inherited plan are **proposed comparator planes**, not thicknesses or product dimensions.

- Draw the longitudinal section at **X210** and its transverse companion at **Y300**. The proposed finished upper mouth is flush with the trial inner lid at **Z600**, clear **X80–340 / Y200–400**. The actual throat would have to contain **X90–330 / Y205–395** at every slice; a near throat face at X91 rejects by 1 mm. That is an obligation for a separate source-bound opening check, not a result from this replay.
- Start the 120 mm high gauge at **X100–320 / Y215–385**, bottom **Z670**, with 10 mm setting allowance. Travel +500 mm in Y and lower 20 mm to the proposed independent rest **X70–350 / Y650–970** at **Z650**. Model the parked cover only as a plan obstruction at **X50–370 / Y−360 to −40**. Its removal and parking operation are unverified.
- A **Z640** raised throat would require 40 mm more rise than the flush throat from the old lift endpoint, for the same clearance allowance. This and the proposed flush throat are comparisons, not installed alternatives.

## What the replay checks

The [post-clearance transfer evaluator](lodge-open-rim-sweep.mjs) starts at Z670 and does not test the mouth, throat, vertical lift, opened cover or real hardware. It checks the whole swept volume rather than two endpoint poses. The proposed park clears the horizontal sweep by 245 mm in Y; moving the park to Y450–500 misses both endpoints but blocks the sweep. The proposed rest provides 20/20/55/75 mm around the final allowance footprint and 10 mm of horizontal clearance beyond the required setting allowance.

Put the rest 3 mm high and transfer 2 mm low: reserve becomes 5 mm. Lower **15 mm**, not the nominal 20 mm. A fixed 20 mm stroke penetrates the rest by 5 mm and fails. Rest-face contact at the final instant is a geometry condition, not evidence of load capacity, support during travel or a safe handover.

**Next:** replace the proposed planes with one same-datum opened-rim and parked-cover section, then bind the real lift, capture, restraint and receiving assembly before considering adoption. The actual clearance receipt, hardware, support, rest capacity and grade stay unset.

Run the isolated comparison with `node --test project/had/studies/lodge-open-rim-sweep.test.mjs`.
