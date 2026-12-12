# Study lighting feed · where the upper hand can take over

**Reject the present replacement sequence with the socket installed.** The worker can reach a point 52 mm beyond the proposed first pickup. A connected local sweep then reaches the first upper straight. The adjacent socket defeats both its own sleeve allowance and the proposed later hand positions. Keep the [current lighting decision](adaptable-room-lighting-result.md) unchanged. Develop a fixed, accessible high run before changing the room lining.

This is an internal comparison on SW200 at `63e46ce55289e60efe39a571d85df7b5b63a8855`, 12 December 2026. All dimensions are mm in occupied local coordinates. No physical operation is authorised or represented as completed.

## Three different faces

| Occurrence under GROUND/G-STUDY/room-kit/wall | Operation |
| --- | --- |
| [south/0/0/0](../../publication/specimens/drawing-offensive/detail/source-receipt.json) | The 207.5 × 728.5 hung face lifts 10 after release of the local stop, then draws 40. |
| [south/4/0/0](removable-study-bay-result.md) | The optional 343 × 726.5 window-bay blank has five visible retainers, no lift and a 40 draw. |
| north-door/1/2/0 | Keep this top face in place. The Study lighting sleeve crosses it at X960, Z2925. Opening the lower fronts up to Z2100 would leave an 825 rise, beyond the declared 600 reach even without horizontal separation. |

The first two details give no access to the third. The local comparison keeps the furniture, high worker and platform, closed lower boxes and carrier strips, room lining and installed socket. It reserves a separate carrier rest and excludes the projecting light fitting and its removal. D denotes offset towards the room from Y3118.5 on the high straight. The [earlier whole-cut comparison](first-lighting-whole-cut-result.md) uses a parked raw socket.

## First turn with a protected raw end

1. At the full wall face Y3150.5 the 10 × 20 axial cap has 1 radial reserve through the 14 mouth after the two guide allowances. When the centre emerges to Y3130.5 its distance from the high shoulder (1300, 2650, 2700) is **630.16**. Reject immediate pickup.
2. Continue the same straight feed by 52. The cap rear now coincides with the first D80 tangent at Y3088.5. Its centre at Y3078.5 is **591.47** from that shoulder. Raise the room-side hand from one palm height below this point. The existing platform stays put.
3. Model the rear of the cap following the R50 quarter-turn towards increasing X. Keep its rigid axis tangent to the emerging stock. Advance a further 75 along the straight to bring the cap centre to (1095, 3038.5, 2925), the first upper contact. From the original exit this consumes 52 + 25π + 75 = **205.54** of forward stock travel. A reverse trace uses exactly the same volumes. It gives no credit for straightening previously formed cable or pulling a terminated end back through a sleeve.

The [live-source test](../../compiler/reference-house/current-design-first-lighting-high-transfer.test.ts) encloses the continuous motion. On the turn, the farthest roomward point on the tip axis is at Y3088.5 − √(50² + 20²). The cap centre uses half the tip length in that expression. Bounding the whole moving tail, hand and each of four closed portions of the shoulder-to-contact segment gives respective reserves of at least **20.37, 21.42 and 11.94** against the tested surroundings, after setting allowances. The required reserve is 5. The arm and hand include the approach from below. This assumes external control up to pickup, a hand centred on the cap with fixed room-axis envelopes, and intended contact with the workpiece. It establishes neither a grip on a protected end nor the force, tooling or support to form it.

**Stop at that contact.** The leading end is still high. The earlier receiving pose already has the second turn, riser, lower bend and a long tail at the host. No upstream stock supply, slack-loop change, grip exchange, temporary support or continuous path to that pose follows from this 205.54 travel.

## Why the later operation fails

The installed socket at X1000, Z2965 has its own R50 turn. The [current geometry](studies/lighting-component-references.json) puts the full face 18 into the turn. The nearest tube edge at the face extends 50 − √((50 − 3.3)² − 18²) = 6.9084 from the axis. A nominal **0.0916** radial gap becomes **−0.9084** with the required eccentricity and clearance. This rejects the positioning budget without asserting nominal physical intersection.

At the first upper straight the arm reserve against that socket falls from **46.13 at D80** to **1.40 at D20**. D30 gives 6.68 there, but at Z2810 on the vertical the two runs are only 25 apart in X. Even a full 30 separation in Y leaves at most √(25² + 30²) − 30 − 3.3 − 10 = **−4.25**. Releasing earlier requires an explicit transfer of support.

Compare ordinary fixed decoration with a separately supported, exposed run maintaining the D80 stand-off through the upper descent. Its high vertical contact clears the socket arm check. At X1205, Y3038.5 the upper reach ends at Z2252.74 and the low reach ends at Z1066.39. These two alternative working positions leave **1186.35** without direct contact. Even moving both shoulders horizontally onto the cable cannot remove their 900 vertical reach gap. The next comparison needs intermediate support and a reachable handover before platform removal, plus a resolved neighbouring socket mouth. Carry the visible projection, clip supports and transition to the lower station into that comparison. No fixed installation is selected.

## Evidence boundary and replay

[Draft #1750](https://github.com/adamnoden/architecture/pull/1750) preserves baseline `7faf26c5`. The [interrupted proposal](https://github.com/adamnoden/architecture/blob/63a948b8fa110054e93d3105aa01d01f3a66820a/project/ias/study-lighting-feed-renewal-handoff-20261212.md) preserves candidate `e09c62e7`. Its reported 61 D80-to-D20 phases and additional 20 of cut length remain separate, unadmitted evidence. The new test uses only the saved house and ordinary room and lighting compilers. It compares the high contacts directly, without importing candidate receipts or changing installed routing, quantities, drawings, editor state or maturity.

Run `node --import tsx --test compiler/reference-house/current-design-first-lighting-high-transfer.test.ts`. D60 fails pickup reach. A 15 diameter cap fails its mouth, a 150 length breaks the straight contact sequence, and missing or duplicate wall crossings reject. The fixed socket and closed station stay unchanged. Any change to the crossing, route, crew, grip or cap requires a fresh comparison. Before a route can be selected, IAS-ROOM-LIGHTING must join the stages on one supported cut and resolve the retained socket. Product fit, protection, physical handling, electrical qualification and owner acceptance remain open.
