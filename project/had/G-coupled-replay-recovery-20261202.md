# Unregistered G coupled-replay WIP

This is an explicitly unregistered recovery checkpoint, based on published
IAS/HAD pair5f37a9d73340506618fb3c018e5eb29b019f2ce9. It neither changes the
frozen HAD7af9bf0b source nor the current shared trio. No source-family admission,
saved/compiler stage, PR, merge or physical acceptance is claimed.

The existing carrier construction and pipe-motion recovery were extracted for
reuse. Default v1/v2 results remained exactly equal to pair5f after removing
source identities. The existing G rod/contact installer and response recovery
were extracted without changing their formulas; the existing five component
controls pass. No shared frame solver/kernel or new engine was introduced.

The prototype retains18 selected guide translations plus six G face DOFs in
work-conjugate N/Nmm and mm/rad coordinates, using balanced condensation and the
same FrameModel/contact solver. Steel recovery prescribes only the already
solved G pose and verifies its interface force; this is not a global rigid-G
constraint or a relaxed numerical limit.

All12 actual loaded reference states are re-solved, with a rigid-G/zero-added-mass
control. Maximum control differences are4.47e-12mm,4.92e-15rad,5.55e-10N and
6.07e-11Nm. The finite case applies2.209954779kg added gross-reference stock once;
the collar stays at actual G[11360,3975,2000], and the original rear wall plate
is removed from moving carrier gravity and applied directly to the wall at its
real centroid/couple. Its mass-wrench check is below8e-13N/Nm. In these12 states
face translation peaks0.055895mm; free/uniform bore margin is2.012765mm against
rigid-reference2.044357mm. These are sampled-state comparisons, not operating
acceptance or independent-temperature extrema.

Seven new native controls pass: rigid equivalence, finite feedback, real stock
points/rear-reference-origin invariance, collar mass perturbation, zero normal
foundation redistribution, unsupported mechanism/duplicate stock refusal, and
stale/missing source rejection. Old202 independent-temperature box bounds are
never inherited or emitted as finite-joint bounds. The fixture contains the
rigid v2 reference only to select and verify the12 input states.

Reproduce this checkpoint's internal mechanical controls, not a current-source
admission, from repository root:

```sh
python -B project/had/studies/plant_G_coupled_replay_test.py < project/had/studies/fixtures/G-coupled-replay-request-20261202.json
```

The fixture is a labelled source snapshot with actual method/self hashes. It is
not an active compiler input or a fallback for changed design sources. Source
guards must reject it if bound method bytes change; regenerate from the real
low-level request/reference path, never rewrite hashes merely to conceal drift.

Next: independently review the coupled load/mass/force conventions; integrate an
explicit optional versioned choice into the same existing producer/compiler,
register sources and fresh receipts, reconcile saved bindings, then prove public
edit/API/CLI/reversal/stale behavior. Current source-account guards intentionally
remain stale against these local method edits. Public integration and final
current-source/normal-producer checks are unfinished. No new PR or coupling merge
is permitted until the preceding trio is merged and root coordinates publication.

The model stays on the actual140mm core3630–3770. A possible future215mm wall is
not adopted or manually substituted. Actual toe/collar construction, grip,
head/plate/foundation laws, material capacity, all-temperature envelope and
installed acceptance remain unqualified; every physical qualification stays false.
