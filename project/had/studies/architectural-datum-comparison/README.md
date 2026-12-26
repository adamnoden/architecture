# +3675 RC / +6425 — architectural development HOLD

Unadopted comparison; **no common admissible design**. Preserve exact 9a69453aa0879584fa4558b66a0fc45f91462a68 and its seven sheets, 8f90a448, 3236f40e, Print a5e4d52b and #1894. Main checked at aff385f712aec0576b5fab0fab454a1b28b1c3d3; architectural source paths unchanged against prior review base. No canonical design, protected integration, construction evidence, levels or manuscript changed.

## Source and plate crosswalk

01: Ground bound occupied-service walls and apertures, 3 source door swings, stair and open loggia. FIRST selected north-corridor snapshot, actual compiled planDigest, native geometry primitives and source room labels; changed +3675 FFL, 575 floor reservation and 429.5 envelope, all 25 current occupied raw openings. Technical orientation retained; no site bearing. Native horizontal compile retains historical 3100 nominal-clear metadata; 2750 is explicit candidate section intent, not a technically proven vertical assembly.
02: Section at X5350, retained unoccupied roof, conditional RC200, portal insulation, flat ceiling, explicit in-place roof-head closure and exact protected closure at entrance void. No slab through either nominal or occupied void. Open garden loggia, no invented structure.
03: Entrance/garden elevations same global raw occupied arch profiles; separate nominal bounding rectangles, not alternative arch profiles; all 25 heads +6300. Side/court differences on 07.
04: Detached pavilion 3450×2100, 2500 separation, 1200 pedestrian-only clear walkway, actual source bands and threshold gaps (750/900 front, 75/225 pavilion edge); no invented link, post, roof, grade, height or services.
05: Retained +7100 eaves / +8090.904 ridge versus 300 lower roof, raw head125 margin, ring and protected-stack wall-line clash; historical eight fixture differences, superseded by 14 current differences.
06: RC / receiving / stair: conditional arithmetic only, actual historic native guard rejection and lower receiver gap; datum range comparison.
07: Fourteen bound current nominal/occupied differences, two side raw jambs; nominal 125 / actual 194 wall bands.
08: Current retained MAT trunk centreline overlay on actual compiler FIRST plan, four changed junction crossings, parked bed clash, six actual under-sill emitter renewal conflicts.
09: Sill/renewal dimensioned comparison and actual native service-head deck test; independent owner choices.

## Native bounds and decision (mm)

At +3675: finished upper +6425, ground clear3100, upper clear2750, 575 undifferentiated floor zone. The RC source depth200 + finish80 + portal wrap280 gives slab3395..3595, wrap soffit3115, ring crown3065, gap50 (25 above setting target), 15 above ground ceiling. +3650 is the zero-surplus (25 ring gap) sensitivity. Historical floor source guard passes old +3170..3370 only; native guard refuses the changed slab at 3650, 3675 and 3770: requires real source reauthoring. Historical RC floor/portal/monolithic proof 0 complete of 28 receiving ports; lower four finite RC paths stop at +2327.1518, leaving 1067.8482 to candidate slab. Cage fabrication rejected; no beam, bar, new support, capacity, contact or continuity invented. Current corridor Y9205 shifts from retained support receivers Y8852.5/8290. Old vertical RC proof also remains incomplete, missing10506.25 mm² contact.

Roof retained 25°, purlin +6658.45; 176 protected stack top6601 leaves57.45 at its actual purlin control. +3770 steel/precast stack top6696 overlaps37.55, so steel's first integer positive floor margin (ordinary +0.4) has no overlap with retained closure range. RC geometry alone gives +3650..+3732.45, or max +3707.45 for 25 purlin margin. Wall-line underside6547.539 conflicts with protected stack if extended to wall by53.461; ≥114.648 horizontal inset required at this roof slope, not a closure design. Raw 215 ring crown6515 leaves32.539 to wall underside and rises90 above upper finished ceiling. Current new corridor closure not inherited. No occupied loft or altered roof.

Ground MAT axis2945 top3075 leaves320 to bare RC3395, not verified installed crossing or renewal. Upper retained axis6395 top6525 is100 above6425; axis≤6270 bottom6140 satisfies only arithmetic (25 clear), actual native centreline crosses four selected wall locations: one nominal door interval margin165, three solid/insufficient openings including −260. Above stack would collide with purlin227.55. Principal parked-bed route conflicts85×117.5 and125×55; prior rear bath use does not transfer to new bedroom. 
Stair 20 rises183.75 / nine300 goings each flight, finished aperture retained only as a reservation; landing1837.5, raw sill1750, required +25 target1862.5, deficit112.5. Actual guard/lift/head/carry and bearing require reauthoring.

Occupied service binding from 50 actual native inputs; raw water-replan fixture stale: 16 corner centres across both floors shifted1800→2100,10200→9900, west-window-3 FIRST sill4200→4300. Fourteen nominal raw differences vs prior raw-fixture eight. Fixed world sills 18×4200,6×4300,1×4400. Each side front raw interval1600..2600 against selected partition Y2650: 12.5 nominal / 47 actual-band clash; choose axis +37.5/+72 for 25 gap OR equivalent aperture movement, not adopted. Corridor 963 nominal clear /928.5 actual band; principal cap actual12 overlap. Garden inner jamb to loggia portal470 vs nominal120. Six overlapping occupied emitter envelopes: all installed −125, lift −175, post-lift −225; five H600 need sill4525, H700 need4625 (+225), or redesign emitters including duty, access and reinstatement. North corner actual selected 35° purge leaf translated with floor clips finished arch19.078; retained world leaf changes local operation/guard. Principal east raw sill4200 vs actual lower leaf/frame ≥4425. Native west rear head deck900: body−121.85 arm−42.356; deck753 yields25.143 body, 754 fails25; 750 body28.142, arm107.636, external stage roof27 only. Never infer full supported access.

**Recommendation:** +3675 is the smallest tested positive-surplus RC comparison, not an admitted datum. Adam must choose the side jamb strategy and sill/operation strategy together; then reauthor actual RC receivers, arch wrap, roof closure, stair guard/aperture, MAT and renewal source in one state. Existing illustrated historical companion drawings remain truthful if labeled historical; do not replace Print #1894 with this hold.

## Native reproduction
From exact review source and ordinary installed dependencies; no paid CI:
    D=project/had/studies/architectural-datum-comparison
    python3 -B "$D/rc-guard.py"
    node --import tsx "$D/render.ts" /tmp/ovid-rc3675
    node --import tsx "$D/render.ts" --check /tmp/ovid-rc3675
    node --import tsx --test "$D/comparison.test.ts" "$D/provenance.test.ts"
    npm run typecheck

Historical coordination-native.json remains the bound +3575 steel control; it is not RC validation. New RC guard runs from actual Python source for every candidate. Strict candidate admission independently rederives all drawing data, compiles native FIRST and compares complete producer manifest, complete snapshot and compiled result, not caller's rehashed digest. Tests include +100 pavilion X with stale separation, .nvmrc forged ledger with both old and rehashed digest, actual mutable on-disk producer, labels, geometry, MAT and occupied binding mutations. Receipt hashes complete output and scene/SVG bytes. Never merely rebless.
