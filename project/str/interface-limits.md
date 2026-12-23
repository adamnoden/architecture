# Where the local comparisons stop

[Decision plate](studies/interface-limits.svg) · [Signed dimensions](studies/interface-limits.json) · [Replay](studies/interface_limits.py) · [Seats and pickup](seats-and-catch.md)

**Reject the full-face compression-only shortcut and the centred pier on the unchanged plan. Take the open trough first to a physical trial.** Retain the covered alternative if guarding or splash rules out open access. Keep the existing roof without a usable loft. No floor choice, design adoption, cantilever or capacity claim. Dimensions are mm.

## Structural stopping point

The [seat checker](studies/seats_and_catch.py) now requires the entire bed inside both fixed layer limits and the supplied lower support. A 142 bed under a 134 body in a 140 envelope previously passed. The regression also isolates one-sided breaches of each boundary. Matched-bed results are unchanged. The actual structural bed remains unspecified.

**E.** For arbitrary nonnegative pressure a resultant can approach any point on the face. To keep every point west of P32 at X3950 after ±2 setting, clip the [rotated 64 × 200 footprint](studies/diagonal-and-tray.json) at X3948. That removes 1974.044 of 12800 mm² (15.422% of area). Even at zero error it loses 1768.488 mm². Keeping the whole face requires 37.386 west shift against 0.114 spare. Collinear vertical reactions also require Y4332.5. Restricting every point to this line leaves zero area even before Y error.

For one downward kN at offsets dx,dy from P32, applied Mx = −dy/1000 and My = dx/1000 kNm. The separate ranges are ±0.106628 and −0.102386 to +0.037386. Their extremes occur at different rotated corners. Require a substantiated contact distribution and signed resultant, or a continuous moment path with real restraint. Do not count the cap twice. The CW east end, four SW patches, all other residuals and earlier single-incidence accounting stay unchanged. Revised reactions remain null.

**Centred pier.** Moving CW west 100 to (2817.5,3917.5) gives a 1100 span over the [600 return girder](studies/current-house-grid.json). The unit split 0.246657/0.753343 describes only the two girder ends at Y2650 and Y4332.5. The intermediate corner at Y3247.5 is not the far end or a pile head. At X2817.5 the 269 square occupies Y3783–4052. Its plan misses the cross-door rough opening by 19.5 in X. The finished gaps south and north are 438.5 and 121. The two R300 exclusion bands join the pier to the flanking walls, blocking the west landing approach to the front exit even without trim.

Moving the whole wall south 211.5 opens 650 at this section with 25 spare each side of the R300 path at Y3458. The [door sequence](../had/studies/water-replan.json) then places the 90° body at (1780,2413.5), only 113.5 from the chair. Sliding the chair the missing 186.5 overlaps the desk by 86.5. Translating the desk with the wall puts its edge 41 beyond the interior limit. Moving the desk only 86.5 would leave 84 there, so furniture alone does not rule out replanning. The aligned Bed2 wall still intersects the bed by 181.5. Leaving it fixed breaks alignment. The shifted lower core retains 18.5 over the beam, but the 215 mineral band overhangs 19 at −211.5 axis offset. A wider layout and support redesign falls outside this local option.

## Court stopping point

Keep the 94 × 222 footprint over court-E with 1 adverse shoulder margin. Both maintenance feet stay put. North/east clearances fall from 3/128 to 1/126. The ramp and independent threshold stay 278 and 253 away.

**Open first.** Reserve X7653–7663 for a dry-side guard and retain the liner to X7745.5. Two open-faced downward chutes into one fixed open trough remove the panel, lands and hidden drop. Clear width 82.5 becomes 80.5. Tip margins 64/18.5 become 62/16.5, with 11 beyond the northern slot. The trial requires physical chute support and capture. With eye (X7050,Z1100), a ray to X7738 over a trial Z0 guard gives +61.7 at bed −65.333 and −32.4 at bed −171. This is sensitive to the actual bed and guard. W is a separate surface datum. Both mouths blocked still isolate the trough and defeat a downstream warning.

**Covered fallback.** Keep X7715 west, 20 gross transverse, 1.5 cheeks, and subtract 2 on each clear dimension for opposing settings. X7730 east gives 150 mm² against 140, while X7729 gives 135. Separately stressing the upstream opening to 9 × 22 requires X7734 for 210 against 198, while X7733 gives 195. At X7730 the channel margins retain 1/13.5, panel lift 4 and turnover entry 1.5. At cheek top Z269.7 the tip clears by 4.493 adverse before fabrication allowances. Clear area cannot establish flow or capture.

Keep the same 1:100 terminal boundary at Y5750, ≤ W−39.573333 or −69.573333 at best. Projecting the skin over 6.24/220 gives 1.500603, raising the geometric W minimum by 0.000330 before bedding. This precision only explains the calculation. **Next evidence** is an independent receiving survey and dry overflow route, then a full-size guard, access and water trial including blocked mouths, upstream warning, restraint, damp continuity and cleaning. No borrowed threshold or collector. Further dimension changes alone cannot supply this evidence.

Run `node --test project/str/studies/seats-and-catch.test.mjs project/str/studies/interface-limits.test.mjs`.
