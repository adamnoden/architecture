# First-floor height under the retained roof

**+3700 mm is the first nominal floor level that clears the retained arch with the paired-endplate portal.** It leaves 3000 mm below the floor zone and 2850 mm above. Both the arch allowance and the moved window head have zero spare height. This comparison adopts no option.

[Dimensioned sections](studies/steel-precast-fixed-roof.svg) · [Source-bound results](studies/steel-precast-fixed-roof.json) · [Paired end plates](rear-endplate-joint-result.md)

The [ordinary floor study](steel-precast-simplification.md) reserves 700 mm. Its baseline stack takes 664.6 mm. The v9 comparison takes 669.6 mm. Here the current nominal section supplies ground 0, first floor +3450, a 350 mm zone, upper ceiling +6550, eaves +6800 and ridge +7790.904 mm. The older steel trial raises its roof with the floor. Only its floor and insulated portal geometry are used here. There is no loft.

| First floor (mm) | Zone | Ground / upper clear | Stack reserve | Soffit | Gap above arch | Spare after 25 mm |
|---:|---:|---:|---:|---:|---:|---:|
| +3550 | 550 | 3000 / 3000 | −119.6 | 2940 | −125 | −150 |
| +3625 | 700 | 2925 / 2925 | 30.4 | 3015 | −50 | −75 |
| +3700 | 700 | 3000 / 2850 | 30.4 | 3090 | 25 | 0 |
| +3800 | 700 | 3100 / 2750 | 30.4 | 3190 | 125 | 100 |

A negative gap means overlap. The unchanged portal drops 610 mm below finished floor level. Adding that drop and the 25 mm clearance to the +3065 arch crown gives +3700. At +3699 the gap falls to 24 mm. Increasing the camber reserve by just 1 mm at +3700 also leaves 24 mm, even though the ordinary stack still fits.

At +3700 the upper openings can move with the floor to +4450–6550 or stay at +4200–6300. Moving them leaves no head margin. Keeping them leaves 250 mm above the head and reduces sill height to 500 mm. At +3800 the moved heads exceed the ceiling by 100 mm. The fixed sills fall to 400 mm.

Before selection, architecture must check guarding, façade alignment, head details and stair coordination. Structure must establish tolerances, bearing and the complete load path. This vertical screen establishes none of those approvals.

## Replay

Run `node --import tsx project/str/studies/steel-precast-fixed-roof.ts --check` from the repository root. Use `--write` to regenerate both study files. The [regression](studies/steel-precast-fixed-roof.test.mjs) runs under the existing structural test glob. It checks the fixed datums, signed margins and adverse controls against fresh native cases.
