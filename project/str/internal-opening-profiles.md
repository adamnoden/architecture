# Individual internal rough-opening profiles

The occupied architectural reference now has **seventeen live internal rough-opening profiles and one explicitly infilled former pantry opening**. The actual sixteen service crossover packets are checked against their own finished curves on both wall faces. This resolves the missing vertical geometry; it does not qualify a physical arch, door assembly or net masonry inventory.

The [authored MAT choices](../mat/studies/internal-opening-profile-inputs.json) pass through the existing whole-house Services producer and its authenticated architectural contract into the HAD model. The [pure geometry method](../had/studies/internal-opening-profiles.mjs) rejects missing/duplicate profiles, unknown holes, unmatched service gates and insufficient finished intrados. No descendant HAD result is imported into the upstream MAT producer. The separate internal register does not enter the exterior/courtyard aperture register or borrow its facade/heat assumptions.

[Generated profile sheet](../had/studies/internal-opening-profiles.svg) · [Owning architectural result](../had/studies/water-replan.json)

## Selected raw geometry

The Plant spine and intermediate service arch retain the existing source-owned2850 mm head/2550 mm spring. Thirteen other service-controlled profiles use2800/2500 mm, with300 mm rise and215 mm radial ring. The living opening uses the same2800/2500 profile **and a real local service drop**. Cloak storage access uses2700/2400; no complete cloak frame or leaf is selected by this raw geometry.

The sixteen packets retain their actual320 mm band width and local2370–2630 mm band. Their required finished intrados remains2680 mm. The newly authored service heads leave approximately59.1–64.3 mm margin; the offset living packet leaves42.3 mm. Face finishes come from each actual wall, including the30/27 mm wet-side cases. The west protected cross uses its actual849 mm interval, replacing the stale885 mm service annotation.

The previously high living branch crossed its wall at local2945 mm without a corresponding drop. The Services producer now genuinely carries its selected3D path through[3500,8852.5,2500], using the same explicit shoulder/drop construction as the other gates. Its extra vertical length remains visible in the source route; actual pipe/support/fitting stock and the crossover closure are not qualified by an intrados pass.

The old pantry leaf was already removed and the remaining hole led into a136 mm blind strip. The source now removes that live void while retaining a retired/infilled record. Its previous raw height was never established, so no invented difference in masonry mass is reported. The separate kitchen-side low-larder access is retained.

## Floor and structural boundaries

Finished sill0 is distinct from the raw void bottom. The explicit rule is **host structural floor top**: in the occupied RC reference the ground raw bottom is−180 mm local and the first-storey bottom is3370−3450 =−80 mm. A floor-base edit changes the rough bottom independently of the finished sill. The vertical-profile continuation projects internal openings separately and uses the candidate host floor top; an old local bottom is not silently translated into a different ground build-up.

This does not adopt the steel comparison's3800 mm first FFL or treat its nominal3675 mm plank-end top as an actual masonry bedding surface. Actual camber, bedding, floor support and threshold construction remain explicit requirements before using that alternative for net masonry.

The drawing exposes rings that need real return/junction support. The protected west-cross host has no east jamb; the cloak's north jamb is shorter than the radial ring extension. Several upper openings likewise need actual junction unions. A raw curve and positive service margin do not prove abutment, thrust, construction, ties or resistance.

The eastern upper-wall/floor calculation remains a **gross adverse wall budget**. Existing clear-core/arch alternatives keep their omissions and source identities; this register does not turn them into net takeoffs, transfer RC results to steel or qualify the infill's actual receiving path. Changed source identities must trigger actual dependent regeneration and applicability review.

## Executable checks

```sh
node --test project/had/studies/internal-opening-profiles.test.mjs
python -B project/mat/studies/whole-house-service-baseline.py --check
node project/had/studies/water-replan.mjs --check
```

The local controls pass full live-hole coverage, real packet/curve checks, the low2700 mm service-head rejection, stale gate geometry, retired-hole rejection and independent floor-bottom edits. The actual inlet-transfer consumer now reads the Utility2800 profile and Plant2850 profile separately while retaining its explicitly shifted Utility plan candidate. The generated sheet was rasterized and inspected after resolving label overlaps.

Current integration checkpoint: source production, local geometry controls, TypeScript and repository integrity pass. Rebinding the current source account, refreshing all affected calculations and final joined validation remain in progress; no strategic packet or technical acceptance closes here.
