# First-lighting sleeve and lining transition — 2 December 2026

## Recommendation and boundary

Carry the **structural-core sleeve plus shaped accessible lining transition** as the next geometric candidate. It clears this bounded first-lighting comparison without moving the inlet, changing the rooms or enlarging the structural bore. The 14 mm straight-throat [failure](first-lighting-whole-cut-result.md) remains the unchanged control. No supplied hardware, seal, fire/air/acoustic performance, material, installed or owner acceptance is inferred.

The authored comparison retains the actual 194 mm wall, its 140 mm core and both 27 mm lining zones. The existing 18 mm outside / 16 mm clear core-sleeve requirement remains inside the unadopted 20 mm structural-bore requirement. The proposed **1 mm radial shell envelope** flares through the room lining to **26 mm clear / 28 mm outside**, requiring a **30 mm lining opening** after the explicit 1 mm radial construction allowance. Radial thickness is an explicit geometric idealisation: on the 5/27 cone it corresponds to about 0.983 mm normal thickness, not a supplied 1 mm sheet. The far lining narrows from 16 to the existing 14 mm clear mouth; its maximum shell diameter remains 18 mm. All these are requirements to develop, not a catalogue or fabrication selection.

The permanent-core bore remains 20 mm. Its 1 mm radial body-to-bore gap is entirely consumed by the authored 1 mm construction allowance: **zero extra tolerance reserve is established**. The comparison cannot silently widen that bore if a supplied body is larger. The geometric shell volume excludes connections, retainers, collars and seals; no installed mass or resistance is claimed.

## Actual tube, profile and retained geometry

The same complete cut, fixed raw prefix, slack loop, raw socket, original entry and alternative crew remain. The old full-cut method is rerun on the current saved house; all its non-sleeve checks must remain clear. The aperture then evaluates the exact same local cable family against a piecewise-linear clear-radius profile over the complete actual wall.

For `g = profile radius − radial centreline distance`, the global distance bound is `sqrt(1 + maximum profile slope²)`. The method charges that factor on the cable radius and the separate curve, spatial and nearest-phase allowances. The source-derived maximum slope is 5/27. Thus a flare does not gain a false pass by ignoring how its radius changes between samples. Tube portions straddling the actual end faces use the corresponding constant mouth radius only as a conservative enclosure.

The 81-phase comparison retains approximately **1.116 mm minimum covered cable reserve**. Filled enclosing capsules bound each actual outer shell against fixed rails/cases/saddle/receiver, furnished and rest territories, the adjacent socket-guide body and the unabridged raw socket. Minimum outer-body reserve is approximately **19.841 mm**; raw-socket reserve is approximately **27.563 mm**. These are geometric comparisons at authored settings, not measured installed clearances.

The current hand/arm family is unchanged. A uniform X-projection bound over every declared pose leaves 71 mm hand and 81 mm arm reserve against the new body after the existing settings. The proof uses the actual contact widths, shoulders and bend-angle/run limits; it does not reuse just one governing sampled hand pose. Existing reach, raw-sibling and retained-body checks remain mandatory.

## Executable evidence

The [authored profile](studies/first-lighting-lining-inputs.json), [pure profile/enclosure helper](../../compiler/reference-house/current-design/assemblies/first-lighting-lining.ts), [current-model driver](studies/first-lighting-lining.ts), [source-bound receipt](studies/first-lighting-lining.results.json) and [1:1 section](studies/first-lighting-lining.svg) form one comparison. The driver reads the same saved current-house design and shared compiler/lighting methods, reuses the full-cut solver and checks that the independently rebuilt raw-socket path has its exact source identity. It captures method/input hashes before execution and rejects source movement before writing.

Run `node --import tsx project/ias/studies/first-lighting-lining.ts --write` or `--check`. The [focused tests](../../compiler/reference-house/current-design-first-lighting-lining.test.ts) challenge a second lining thickness, an ordinary mouth-diameter edit, independent point/ball samples across profile transitions, missing/contradictory source, malformed inputs, the retained narrow-mouth failure, an oversized core body and a new actual obstruction. The original physical cut, inlet, raw sibling and crew are controls. All acceptance flags remain false.

## Remaining design and integration

The existing versioned engineering document admits an explicit optional `studyLightingLining: { choice }` stage alongside its same saved `studyRoomKit` and `studyLighting`. The complete versioned choice is serialisable; explicit null reproduces the original straight-throat negative control. An absent stage preserves the existing default. The canonical authored design and stages are unchanged by this opt-in capability.

The public `--read-study-lighting-lining` reader and ordinary `--bundle` CLI, and the revision-bound browser API's `studyLightingLining` field, call the same current-model context and profile methods as this producer. The stable `IAS/STUDY/first-lighting-lining-entry` assembly uses one atomic complete-choice replacement, including null; undo/reversal and stale-reply protection retain the existing editor contract. No speculative front-end form or second solver is introduced. The [integration regressions](../../compiler/reference-house/current-design-first-lighting-lining-integration.test.ts) exercise the actual saved/direct/CLI/API, ordinary edit, adverse, null/absent and missing/stale-source boundaries.

Resolve the real shell/liner manufacture, axial joints, retention and independent support, alignment and ovality, edges/bushes, end protection, opening finish, and the complete fire/air/acoustic boundary. Maintain ordinary access to the room-side transition. The tube-body calculation supplies neither service support nor physical proof of MI feeding/handling; own-cable self-contact, supported whole-cut operation, actual supplied sleeve/cap/gland, electrical/material and owner evidence remain open under IAS-ROOM-LIGHTING.
