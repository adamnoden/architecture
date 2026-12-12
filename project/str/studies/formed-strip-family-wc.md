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

## Reviewed digital source continuation — 6 December 2026

The normal STR comparison producer refreshed digital source bindings during
the independently owned receiving integration. Its long-NS output Git blob
changed from `1e1546911d3eeaa44c060a7660d800e4e66bfe1b` to
`af8c0a58f3e3501539d932f11c7eb3a7f9d3c756`. Exhaustive parsed comparison
finds exactly two changed leaves, `source.bindingDigest` and
`source.caseDigest`; every other value is identical. This source is a computed
repository fixture, not a captured physical trial, survey or professional
opinion. Here authentic means exact input bytes for this negative comparison.

The old unchanged witness was replayed against the actual old immutable Git
blob through its existing bytes-reader interface. After reviewing applicability,
only `artifacts.str[1]` is rebound to the actual standalone source blob. The
normal `node project/str/studies/formed-strip-family-wc.mjs` stdout differs
only at `sourceGitBlobs['project/str/studies/steel-precast-east-ns.json']`.
All five declared cases, coordinates, numerical results, limits, assumptions
and unknowns remain exact; installed/structural acceptance remains false and
all four actual-seal requirements remain null. Both MAT input pins and all
complete-byte/newline guards remain unchanged. Seven WC tests pass, including
same-data/different-bytes rejection for all three authenticated inputs.

A read-only trace covered all seven refreshed STR producer JSONs:
`steel-precast-upper-envelope-core`, `steel-precast-wall-termination`,
`steel-precast-rear-endplate`, `steel-precast-ground-cut`,
`steel-precast-east-ns`, `steel-precast-east-split` and
`steel-precast-comparison`. This module is their only downstream exact-byte
pin found in the current repository. The existing normal STR producer check
passes; the whole existing STR JavaScript test group passes **84/84** as the
closure check, including all seven WC tests and its byte-level negative controls.
No general hash refresh or alternative geometry is introduced.

The existing `STR-FLOOR-PORTAL` canonical node was acquired normally from
accepted main for this bounded consumer repair, generation86 on PR #1691;
its structural lifecycle and design scope remain unchanged. The held joint
candidate has a different computed STR blob and must earn its own applicability
review and canonical ownership after independent RWT landing. This lease does
not authorise a cross-PR pin edit. No physical evidence or seal qualification
is renewed.

## Joined source continuation after independent landing

PR #1691 merged as `8afa156911efc93678ac1a72f5f31148ee118721`; its former
STR generation86 was normally released with reason handoff. After fresh
eligibility/occupancy checks on actual main `349934e973856e0bd506604ad842e9b61a16f0b5`,
NEW canonical generation87 owns this separate joined-source consumer repair
on PR #1689. No old lease is transferred and the structural lifecycle stays
unchanged. The preceding independent-source account is retained as evidence
of that earlier scope; current ownership and source identity follow here.

The joined normal STR producer emits fixture blob
`052b25415b7e77fd74884df8817adce8bb75b27d`. Against accepted main's
`af8c0a58f3e3501539d932f11c7eb3a7f9d3c756`, exhaustive comparison again
finds only `source.bindingDigest` and `source.caseDigest` changed. Only the
one STR pin is rebound to that actual local fixture; no standalone pin is
copied over a different input. Accepted-main normal stdout versus joined
normal stdout differs solely in the corresponding `sourceGitBlobs` entry.
All five cases, geometry, numbers, assumptions, null seals and false acceptance
remain exact. Both MAT pins and all full-byte/newline guards are retained.
All seven WC tests and all 84 existing STR JavaScript tests pass on the joined
source. Fresh exact-head hosted health and publication preflight remain gates;
no physical, installed or structural qualification is renewed.

## Receiving observation source continuation — 12 December 2026

The bounded consumer continuation on draft PR #1747 holds fresh canonical
`STR-FLOOR-PORTAL` generation95, lease
`4bd33386-1081-41d8-8ded-8f7d8b232d76`, acquired against current main
`7f4584953` after generation94's normal handoff. It covers this exact source
pin and applicability account only; it does not take over the roof-seat
design or change structural lifecycle or qualification.

The RWT observation stage changed the bound engineering-document identities.
The normal STR producer consequently emits long-NS fixture blob
`11aee533749870e31d7395adf76a37334147a1e4`, compared with source-main
`bed78169f` fixture `7be980679de13020368fc7e8f1cf4210f6598248`.
An independent exhaustive parsed comparison finds only
`source.bindingDigest` and `source.caseDigest` changed. Every geometry,
service-penetration, beam, section and setting value is unchanged, including
all fixed-column, bore, terminal and `bath-north` flange data consumed here.
Both MAT sources still match their existing exact pins.

Only `artifacts.str[1]` is rebound. An independent replay through the existing
bytes-reader interface compares the authentic old fixture with the reviewed
new fixture: normal witness outputs differ solely in that STR
`sourceGitBlobs` entry. All five cases, numerical results, limits and unknowns
remain exact. Installed/structural acceptance stays false and the four
actual-seal fields stay null. Complete-byte and newline guards are retained;
this review does not permit automatic future rebinding.

The actual seven WC tests pass on the repaired module, including same-data,
different-bytes rejection for all three inputs. The independent normal-CLI
comparison confirms the single changed output leaf. Full structural closure
and exact-head hosted health remain separate PR gates.
