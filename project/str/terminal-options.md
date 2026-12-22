# Can a local change clear the Study and court junctions?

[Drawing](studies/terminal-options.svg) · [Signed dimensions](studies/terminal-options.json) · [Replay](studies/terminal_options.py) · [Previous sections](finite-junctions.md)

**Discard the displaced terminal and the full-height return move. Hold the separate court strip.** All figures are mm unless stated. These trials leave the retained roof, no-loft brief, floor choice, published house and evidence status unchanged.

## Study · keep the beam straight

The [historical steel case](studies/steel-precast-rear-endplate.json) uses FFL 3800 only. The [kernel](../../compiler/reference-house/current-design/steel-precast-kernel.ts) sets the continuous axis at stair east plus 125, X2942.5. The post, two UBs, header, midlanding and Study cap share it. The nominal fire territory extends west to X2843.85. The return reaches X2887.5 hard and 2914.5 finished. Allow independent ±1 placements. Even stripping all 27 leaves **45.65** to clear. Keeping finish takes **72.65**.

Whole-axis translation runs out of post territory at +23 and full rear UC coverage at +20.7 under those settings. At +45.65 the plate runs 18.15 into the rear door nominally. Moving the west bolt with the plate leaves −39.95 at the fixed UC after half-web, root and tool radius. Keep that joint fixed.

### Move only the seat or the short UB end

Translate the original 300 length with its 25 east eccentricity, using the previous 144 pad width and 148 head. At +45.65 the trial axis is X2988.15, flange 2914.5–3061.8, pad 2863.15–3163.15. A downward unit kN there adds +0.04565 kNm about Y at the old axis. No force redistribution is assumed.

| Check | +45.65 | +72.65 |
|---|---:|---:|
| Fire margin to finish, worst | −27 | 0 |
| Fixed flange on translated pad, west worst | +3.70 | −23.30 |
| Fixed cap end to moved web face, nominal gap | 42.05 | 69.05 |
| Cap plan overlap with flange | 28 | 1 |
| West plank projection beyond moved flange | 20.65 | 47.65 |
| Head clear of cloak-west finished face | 137.85 | 110.85 |

Moving the pad alone leaves the same 70.65 × 597.5 fire overlap. Moving steel requires holding the offset to at least Y3249.5, through the cap axis at 3247.5. The cap flange projects further still, to Y3374.8. Neither web aligns at a direct splice. Even the first 524.5 of south-west-gallery/P1 now has a different bearing edge. Its overhang is a changed contact geometry, without a new floor calculation. No bolted cap transfer, lateral or torsional restraint, return connection, bedding or continuous fire and air closure is evidenced. An exposed head still loses 4 each side of the 27 finish. The concealed trial still has only 24.4 for head, pad and beds after the 70 reserve and 6 shoulder.

### Change the return instead

The [occupied model](../had/studies/water-replan.json) fixes the Study frame at X1350–2250 and the protected face at Y2747. Keep both. The door frame itself clears by 397.85 at the full move. Its user does not. At the 15° knot (2400,2600), the R300 body against the return plus 18 trim has +4.188 radial spare. Only 4.212 westward translation is possible at that knot. The two moves give −41.164 and −67.933. One failed pose rules out the sequence. The [service band](../mat/studies/whole-house-service-baseline.json) ends at X2660 across this corner. Full translation intrudes 12.15 and opens 2.65 between cores at the south arm.

**Smallest detail worth drawing next** — keep the lower wall, service route and straight steel, section just the upper return with its west face fixed. The available hard width is 94.35 bare or 67.35 with the east finish. The latter breaks the corner by 2.65 above. Even granting the entire 30.4 above the held reserve, a trial 1:1 transition needs 42.25 more height. This is an exclusion envelope. Establish the actual upper termination, corner restraint and fire lining around the cap before reducing any wall or using the reserve.

## East court · take the wet path south beside the ramp

Keep the [finite mouth](studies/finite-junctions.json), outer band and 150 trial separation. At best W = −30, the bare edge is −53.333 with or without the panel. A 10 drop requires ≤ −63.333. The ramp 275 west is 41.515 too high and the cover 400 north is 63.333 too high. Even lifting the band to first contact with the fixed tip buys only 26.993 before allowing clearance.

The [current aperture](../had/studies/court-intake-selection.json) and [RWT floor](../rwt/studies/selected-water-event.mjs) give −65 at Y6625. Opposing ±1 already lose 0.333. At Y7398.5 the −95.94 end allows 3060.667 at 1:100 with those settings. The direct chord from (7650,5900) to (6125,7398.5) measures **2138.019** and crosses the separate threshold at X7350, Y6194.787. Passing south of that leg requires crossing X7350 at or below Y4500, hence at least 4578.515 even ignoring the transverse channel. W would need to reach −14.822. For an orthogonal path around the cover north and west, adding just one width to 3026.5 already loses 15.833 at width 50. The shorter effective opening leaves only 9.167 width before turns. These screens confer no right to connect either independent system.

### Separate 100 × 385 reservation, X7550–7650 and Y5750–6135

Use one receiver run as a trial width. Collect the entire edge Y5865–6135 and fall south to the ramp start station. This leaves 175 to the ramp, 150 to the threshold channel and 200 to the straight R300 path. The turn stays at least 165 north. With independent ±1 at the drop and again at the ends of the straight grade, the high invert must be ≤ −65.333 and the fall ≥ 5.85. The south boundary must reach **−71.183 or lower** at best W, one-for-one lower as W falls. Use unrounded results. No lower receiving limit, side containment, actual W or outfall is supplied.

The [maintenance roofs](../had/studies/water-replan.json) occupy this same space in different states. The north foot overlaps the strip 100 × 160 and the seated panel 20 × 155. The east foot overlaps them 75 × 35 and 20 × 30. Both also obstruct the pulled panel projection. For 2 relative clearance, moving either foot west needs 127. The ramp allows 48 north-state or 198 east-state. Moving north needs 162 or 37 with only 73 or 98 before the cover. Moving the whole strip south by 162 would lose the upper outlet. A change to grade alone cannot cure this.

**Hold at Y5750.** Obtain the actual exterior profile, an independent receiving boundary with surveyed invert, visible blocked-flow escape clear of the dry route, and temporary foot support and panel removal details in both states. No flow, safe access, roof alteration or foundation capacity is inferred.

Run `node --test project/str/studies/terminal-options.test.mjs project/had/studies/court-intake-selection.test.mjs project/rwt/studies/collector-access-recomposition.test.mjs`. The replay checks the preceding paired sections first. Regenerate only these two outputs with `python3 -B project/str/studies/terminal_options.py --write`.
