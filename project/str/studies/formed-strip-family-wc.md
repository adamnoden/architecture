# Formed east strip: family WC crossing negative witness

This opt-in study falsifies a flange-only check for one retained family WC occurrence. It does not select a formed strip, WC, sleeve, seal or construction detail. Run from the repository with:

~~~sh
node project/str/studies/formed-strip-family-wc.mjs
~~~

The executable binds complete Git blobs for [the MAT service account](../../mat/studies/whole-house-service-baseline.json), [its author](../../mat/studies/whole-house-service-baseline.py) and [the existing STR long-NS fixture](steel-precast-east-ns.json). It uses **familyWetRoom**, not the separate family bath. MAT nominates a plain Ø110 tail in a Ø160 formed bore at the floor. The demountable Ø200 terminal/support above that floor never travels through the bore. The 20 mm eastward lower-branch offset is a separate module requirement, not proof of a socket/turn or a real bend past the steel.

At a common horizontal section, the best possible ideal annulus is **25 − e mm**, where e is the full Euclidean separation of the former and retained-tail centres. Any stipulated usable radial annulus a must satisfy **e + a ≤ 25 mm**. The actual minimum and maximum, sleeve/collar extents and installed differential set-out are unknown. The nominal bare bore's clearance to the STR flange is a different result, with no charge for any external sleeve or structural edge requirement.

| Declared geometric control | Eccentricity | Ideal minimum annulus | Nominal bare bore to flange |
|---|---:|---:|---:|
| Same authored centres | 0 mm | 25 mm | 32.7 mm |
| Former alone 25 mm north | 25 mm | 0 mm | 7.7 mm |
| Former alone 25 mm south | 25 mm | 0 mm | 57.7 mm |
| Former 15 mm east and 20 mm north | 25 mm | 0 mm | 12.7 mm |
| Bore and tail both 25 mm north, terminal held | 0 mm | 25 mm | 7.7 mm |

These are counterfactual errors, not measured or prescribed tolerances. The three independent shifts exhaust any positive annulus despite nominal geometric clearance from the steel. Common movement may cancel eccentricity, but does not move the fixed cabinet or steel.

The authored fixed cabinet requires a separate 25 mm on each edge. The Ø160 bore centre must stay in **X11402.5–11462.5 / Y6240–6295**; the above-floor Ø200 terminal centre is tighter at **X11422.5–11442.5 / Y6260–6275**. The −25 mm bore leaves only 20 mm at the south edge even with the terminal held. A terminal following the bore north/south would leave 15/0 mm on its limiting edge. In the southern example, if the tail and terminal must remain coaxial, even the nearest allowed terminal centre leaves 25 mm eccentricity at the bore. This does not disqualify a separately specified independent-axis or offset part: no such part is assumed.

An actual dimensioned and matched seal/sleeve/tail section and independently evidenced set-out are still needed. Keep structural cover and bearing, support and renewal, and wet/fire/acoustic boundary qualification open. None is established by a nominal or common-mode number.
