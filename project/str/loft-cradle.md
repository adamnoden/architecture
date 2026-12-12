# A fixed, open-ended cradle on the south loft bay

**Keep the fixed cradle for a physical trial. Do not release the carton on this evidence.** Its guides leave room for all four hands and both people to leave. A low tray alone lets the package lean into a handler. The fixed alternative relies on a mass distribution we do not have. A 20 mm shift of the centre of mass reverses the restoring moment. The stair window removal also fails.

The [trial](studies/loft-cradle.ts) retains the [directed +1250 route](raised-loft-route.md) to X2225.5, Y2150. Discard its last destination turn and assumed rising stops. Keep the two occupied cuts, 50° roof, 200 primary and outstanding load, escape and water issues. X and Y are the occupied southwest plan coordinates. Z below is relative to the loft deck at +7250 unless stated otherwise.

## Seven fixed parts

Use a freestanding T-shaped sole in the existing 3200 × 1450 bay. The west end is open. No part attaches to the house. The two high sides project west from the eastern post with no intermediate supports.

| Component | X | Y relative to 2150 | Z |
|---|---|---|---|
| Sole | 3040–4010 | −85 to +85 | 0–50 |
| Cross foot | 4010–4180 | −600 to +600 | 0–50 |
| East post | 3960–4010 | −85 to +85 | 50–1700 |
| Two low guides | 3040–3960 | ±70 to ±85 | 50–500 |
| Two high guides | 3040–3960 | ±70 to ±85 | 1550–1700 |

These are solid trial envelopes in mm. At an assumed 650 kg/m³ they weigh 31.87 kg before joints. With the 27.70 kg load, 584.4 N reaches the deck. The post must join both the sole and side guides. The cross foot must work with the sole. The exact joints, guide stiffness, durability, deck bearing and assembly path are unproved. A disconnected cross foot cannot supply the support polygon used below.

## Keep the controls until the package bears

Turn from south to north at X2225.5 in two quarter turns before entering the cradle. Spread the handler centres from 365 to 405 each side of Y2150. Move sideways east to X3540, with the 770 width along X and the 100 thickness across Y. Both workers retain the four opposed grips. The 140 mouth leaves 6.64 after 5 of lateral placement loss, 5 of part loss and 0.5° of approach skew. At 2° it fails. The body envelopes retain 10 to the outside guides and 10 to the bay guards after losses.

Lower the vertical panel from 300 to 50 on the sole. Its bottom is then fully inside the bed. In the symmetric gravity comparison transfer any fraction of the 271.7 N from four equal vertical grip reactions to the centred bottom reaction. Both plan moments remain balanced throughout. Do not combine this centred comparison with an eccentric load. The support switch assumes vertical seating, no slip and no guide reaction before the hands leave.

With the nominal load wholly on the bed, withdraw the hands straight through the side slots. Grips end at Z830. A swept 80 radius allowance around hands and forearms plus 20 vertical error leaves 230 above the lower guides and 200 below the upper guides. A continuous high side would block this action. Reach demand with errors is 578.1 against the trial 625. Finger placement, forces during release, early loss of grip, simultaneous lean, flexible packaging, footwork and physical control remain untested.

## Why the guides matter

For one-sided roll from square seating, let the trailing bottom corner touch one low cheek and the leading face touch the opposite high cheek. The limiting inclination satisfies `100 cos θ + h tan θ = clear width`, with h measured above the sole. Use the symmetric limits of 130–150 clear width and 1640–1660 height. The worst angle is 1.748°. The upper edge stays within 87.52 of the centreline and leaves 12.48 to the displaced handler. With the lower guides alone the nominal 5.13° limit lets the top reach 212.9, well inside the handler envelope.

For a uniform carton the centre of mass lies 1025 above the bottom and 50 behind the toe. Neutral inclination is 2.793°. At the worst guide limit gravity still restores it by 5.085 Nm. This conclusion fails for a centre of mass 20 closer to the toe at that height, or centred but 1639 above the bed. The known dimensions and gross weight do not settle this question. The open end gives no positive restraint against withdrawal or longitudinal sliding.

A separate horizontal 30 N probe at the upper leading corner, centred along X, requires up to 34.39 N at the high guide and 4.39 N at the opposing bottom contact. Keep the 14.62 Nm lateral root demand separate from 6.07 Nm from one high guide's own weight. The 30 N is a sensitivity only. With no credit for stand weight, take even the full top overhang as an adverse gravity offset. The resulting 319.9 eccentricity remains inside the available 340.2 on the T footprint. A horizontal reaction still needs friction equivalent to 0.1104 of the package weight. No friction, resistance, yaw restraint, impact or floor qualification is granted.

## Return and first obstruction

With the occupied cradle left in place the north handler retreats west along Y2555. The other waits on Y1745. Rejoin the tongue on X2225.5, retrace the stairs and clear the route to X2060, Y4137.5 on the ground. Only then trace the second retreat to X1021.5, Y4137.5. These separate traces end on the ground landing.

The [sweep](studies/loft-sweeps.ts) encloses motions between poses. Each stationary yaw uses the full rotation disks of the panel and the two-person assembly. On translations the X, Y and clipped pitch coordinates are monotone. Bound each of 32 subintervals by its endpoint extrema, including each hand-to-shoulder segment. The strips tighten clearance against the changing stair section. They cover every position in the interval. Check 81 fixed solids including the frames, grilles, guards, headers, stair and floor bands and cradle, adding the parked package for return. The 5616 swept boxes include eight yaws. The lowest roof reserve remains 56.3. The body model reserves full lateral clearance against barriers and begins the torso 500 above the walking line over treads. Only the named walking surfaces and their supporting bands receive this gait allowance. The inventory is reconstructed from the source before each sweep. Every foreign obstacle is a full-height barrier regardless of name, including at foot level. The arm allowance checks surrounding solids, with intentional hand contact at the carton. It does not prove limb motion or continuous foot support.

The shared stair input now rejects missing or displaced first-floor guards and zero-depth floor, apron and bridge proposals. The proposed grille clears the landing in the seated position only. At Y7700 its old 60 eastward release brings the face to X470, **40.5 inside the new stair edge**. Its lower edge at absolute Z1810 is 90 below the ground stair midlanding at 1900. The old release heads at 1825 and 1875 are also below that landing. Reject the inherited removal method.

Replay with `node --test project/str/studies/loft-cradle.test.mjs`. Adverse probes include a strike inside a yaw missed at both endpoints, a trapped grip, an overhead lip, excessive skew, short support, shifted mass, missing guards and the old grille release.
