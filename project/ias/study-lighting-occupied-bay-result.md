# Study light feed · occupied release decision

**The current bay does not support a proved replacement. Keep the fixed timber and separate G1. Retire the north handoff as the renewal route.** The smallest further design direction is one straight sleeve segment received towards the Study, with its Study release and bend outside the fixed lining. It needs two accessible, independently supported end interfaces. This is a proposed change to the present continuous feed, not an adopted assembly or permission to add joints.

The first missing occupied-bay measurement is **`fittedSocketRoomwardProjectionMm`**: the complete adjacent fitted socket/backshell's closed-pose roomward projection from Y3150.5, at the X/Z extent overlapping the proposed release tooling. Include its connected retained tail. IAS/HAD owns that assembly input. It decides whether the proposed release survives the first occupied screen; it does not establish the service sweep or supported replacement.

For the existing Y3000 allocation only, its 50 mm rear reach plus 10 mm allowance puts the comparison plane at Y3060. A complete fitted projection **less than 90.5 mm** leaves positive rear-plane reserve; 90.5 gives zero, and greater than 90.5 fails that screen. These are not collision or replacement verdicts: the actual tool sweep is still absent.

[Generated common section and held sequence](studies/study-lighting-occupied-section.svg) · [Candidate inputs](studies/study-lighting-occupied-bay.json) · [Source-driven producer](studies/study-lighting-occupied-section.ts) · [Pure checker](../../compiler/reference-house/test-support/study-lighting-occupied-bay.ts)

## One occupied occurrence

This decision starts from main `5c3633b0a45061d7a59423e16f4c57b0ec621a04`, the [retained sleeve rejection](study-lighting-segment-result.md), and the [Y3000 comparison](studies/study-y3000-release-section.md). The producer rederives the saved current house, room kit and circuit; the old drawing and receipt are not geometric inputs.

| Source-owned item | Datum / size, mm | Meaning |
| --- | --- | --- |
| Lighting crossing | X960 / Z2925 | The bay being tested |
| Adjacent socket feeder crossing | X1000 / Z2965 | A different cut, 40 east and 40 higher; no fitted high connector body is supplied |
| Study / core / core / hall faces | Y3150.5 / 3177.5 / 3317.5 / 3344.5 | 140 core, 194 through both finishes |
| Fixed timber face | X891.25–1298.5 / Z2731.5–2950 | No service door is authored here |
| Study lighting bend tangent | Y3168.5 | 18 inside the retained finish |
| Nearest bare socket stock | Y3115.182866 | Cable radius and chord bound only, never fitted socket or backshell |
| Proposed release centre | X960 / Y3000 / Z2925 | Held comparison location, not installed hardware |

The lower service fronts stop at Z2100; their boxes and openings do not supply access at this high crossing. The [separate window lining and G1](study-window-bay-lining-result.md) do not supply a north-bay access opening. The new plate keeps the adjacent cuts separate and marks the fitted assembly unknown rather than drawing an invented socket.

## What fails, and what a change buys

| Necessary check | Signed reserve, mm | Decision |
| --- | ---: | --- |
| Intact Ø14.8 sealpot through Ø14 mouth | −1.40 radial, including existing 0.5 + 0.5 allowances | Reject; even the pot alone fails |
| Current roomward bend at mouth | −0.908 radial, including allowances | Reject; bare coaxial passage does not clear this bend |
| North receiving axis | −93.5 axial, before working space | Retire the north handoff |
| Tool-head witness confined to timber face | −9.5 above axis, before handle/hand | Do not turn the fixed face into an access panel |
| Y3000 rear allocation to retained finish | +90.5 axial | A local plane screen only |
| Y3000 rear allocation to bare socket stock | +55.182866 axial | A local bare-stock screen only |
| Complete fitted release / supported operation | Unknown | No minimum clearance or supported operation earned |

The **≤Ø12 whole moving-envelope limit is a necessary screen**, obtained from Ø14 minus twice the 1 mm radial allowances. Equality has zero reserve. It selects no cable, connector, cap or protective end. A finished assembly must include everything that travels and its handling allowance. The gland is 25.4 across corners and the locknut 27.7; if carried, their corresponding radial screens are −6.70 and −7.85. Maker assembly order puts the gland before the permanent pot, but does not by itself prove irreversible captivity. Omitting either item needs an evidenced dismantling sequence. [Component evidence](studies/lighting-component-references.json)

The referenced Bahco wrench is 240 long, with a 49 head and 7.4 thickness. The 49 head witness is not its rotation, counterhold or hand envelope. The Y3000 allocation similarly supplies no physical tool sweep. A scalar socket projection gives axial ordering only; the separate X/Z footprints and complete service volumes remain necessary for collision testing.

The smallest proposed topology change is **retained hall tail → straight sleeve piece → retained Study tail**, with accessible closures and independent tail supports beyond both finished faces. Move the roomward bend outside the lining. The current circuit has five continuous MI cuts and zero new intermediate joints. Changing a release coordinate does not create these interfaces. Cutting and remaking a permanent termination is a different operation from withdrawing an intact finished piece and must be drawn as such. Enlarging only the mouth to pass the pot does not account for the gland, installed bend, tools or support.

## Supported sequence: exact stopping point

| Operation | Required support / interface | Current finding |
| --- | --- | --- |
| Release | Capture moving piece and secure both retained tails before disconnecting; full tool and counterhold fit | No local two-end interfaces, capture or fitted tool envelope: unproved before first release |
| Withdraw | Receiving support overlaps installed restraint throughout the actual stroke | Stroke and supported draw absent; continuous support unknown |
| Receive | Positive rest captures the complete moving assembly before the last installed restraint releases | No first useful rest authored |
| Replace | Rest supports the replacement and its protected ends into the sleeve; retained tails stay secured | Whole moving assembly and reverse stroke unbound |
| Reinstate | Restore installed supports and terminations before removing temporary support; close containment with tool access | Closure and receiver removal unproved |

**Unsupported-state count is unknown, not zero.** There is no complete authored operation to count. The prior upper handoff's first pickup occurs only after another 52 mm feed; its initial 630.16 reach exceeds 600. The earlier platform is not reusable evidence: its shoulder-to-mouth reach is 645.54 and its occupied envelope conflicts with the full light fitting. Neither supplies capture for this new segment.

## Change-aware evidence and limits

The new checker binds its section to the current lighting circuit, component geometry and lining comparison. A small serialisable candidate supplies the proposed release position and the explicitly missing fitted-socket dimension. The plate consumes that same result. Finite projection values in adverse tests are synthetic controls, not component evidence.

The regression changes release position, lining depth and fitted-socket projection independently, checks the resulting numerical section/ordering changes, and withdraws prior evidence when premises change. Its applicability identity conservatively binds the whole supplied circuit, components, lining and candidate; this is not a selective house dependency graph. Missing or inconsistent geometry rejects explicitly. Unchanged circuit controls remain unchanged. A supplied projection never turns the held result into a clearance pass or replacement proof. No ordinary software editor operation or adopted engineering stage is added for a physically absent assembly.

Computational debt remains explicit: actual two-end hardware, complete tool/counterhold and moving/support volumes must be source-owned before a motion algorithm or affirmative ordinary compile result is warranted. The present driver is a current-source **held comparison**, not a substitute production assembly. Do not feed its plane screens into downstream evidence as fitted clearances.

Reproduce the checker and drawing with the same current-source entry points:

```sh
node --import tsx project/ias/studies/study-lighting-occupied-section.ts --check
node --import tsx --test compiler/reference-house/current-design-study-lighting-occupied-bay.test.ts
node --import tsx --test compiler/reference-house/current-design-study-lighting-segment.test.ts compiler/reference-house/current-design-first-lighting-whole-cut.test.ts
node --test project/ias/studies/study-y3000-release-envelope.test.mjs
```

The discovered occupied-bay suite checks the committed SVG against both the direct pure drawing function and live producer, then changes actual drawing geometry after release/lining edits. It passed 5/5; retained segment/whole-cut controls passed 8/8 and Y3000 controls passed 3/3. Source inventory, typecheck, repository links and independent rendered/adversarial review passed. These local checks establish the held comparison only; protected exact-head repository validation remains a separate integration requirement recorded in the PR.

**Closeout:** one held design direction, one named first missing dimension, explicit later sequence gates, retained permanent lining. No installation specification, procurement, physical test or professional approval is claimed.
