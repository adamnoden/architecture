# Integrated cold health qualification

This PR-only experiment has no production routing. It never replaces
protected health, companion checks or the unchanged npm invocation.
Every worker reconstructs the ordinary health prelude in a different VM.
The bounded schedule has three chains:

* core → oracle
* rh-1 → rh-3
* rh-2 → rh-4

Core runs the 53 non-RH commands, including the original post-check commands.
Each group executes complete RH files with the existing Node reporters.
The oracle executes the first 21 commands, the complete instrumented RH
invocation and the remaining 32 in the same checkout. The oracle is an
additional measurement, not the unmodified npm command. Check ordinary
protected logs independently before relying on label parity.

## Boundary and refusal

An RH fixture recursively copies ignored checkout files, including the site.
On the oracle, retain the actual generated prefix and record path-keyed reads,
opens, writes and directory edges during RH. Inside each disposable RH group
only, after all prelude checks and before invoking Node:

1. Bind the Git index, raw bytes, mode and link counts, committed package
   inventory and exact directory membership.
2. Temporarily move generated checkout roots outside the checkout on the
   same filesystem. Keep Git metadata and installed dependencies. The parked
   directory has no traversal permission for the ordinary worker. Verify that
   the visible checkout has exactly tracked entries, their parents, Git
   metadata and the installed dependency tree without generated caches.
3. Observe the whole invocation, recheck the boundary, then restore only
   when destination names are free. Reject a mismatch instead of overwriting
   a collision. Verify the original prepared endpoint after restoration.

The output contains SHA-256 keys on relative POSIX path bytes, content or
membership hashes, modes, link counts and observed sets. Hashes can be
matched against known paths. No raw ignored names or contents are uploaded.
A watch loss, overflow or observed write prevents a positive comparison.
Differences accessed by the oracle remain evidence even if every isolated
outcome agrees. The comparison does not assert no dependency.

This is a checkout experiment, not an OS sandbox. Cooperative code with
the same UID can reverse permissions. Directory edges may lose child events.
Metadata probes, negative lookups, mmap, external caches, network activity,
Git internals, dependency interiors and detached processes are not fully
observed. The result is always FULL_COLD, effects UNPROVEN, no reuse.

## Verification

Use an isolated full checkout at the exact signed merge and six original
provider ZIPs in an external directory, named oracle.zip, core.zip and
rh-1.zip through rh-4.zip. With read-only GitHub API access, run

    python3 -B scripts/health-pairs/readback.py --pr "$PR" --branch "$BRANCH" \
      --base "$BASE" --head "$HEAD" --merge "$MERGE" --workflow "$WORKFLOW_ID" \
      --run "$RUN" --attempt "$ATTEMPT" --archives "$ARCHIVES"

Check attempt and upload chronology, exact ordered parents, live lease and
ordinary outcomes separately. Measure the provider interval through the last
of core and the four groups, including queues, separately from the full
diagnostic with oracle and comparator. Neither interval establishes a
production saving. Session RSS can miss peaks or double count shared memory.

## Physical checkout comparison on the post-arch source

The scoped roster uses the current 262 index records and 2,898 outcome labels
from #1929. The stair-route file changed and STR gained an outward worker test.
The four whole-file groups and all 1,205 RH labels are unchanged. The launcher
executes the original coverage, workflow and ledger controls with the current
inventory expectation. No historical role record qualifies a new comparison.

Each worker must have a physical full Git checkout on a distinct boot.
The four clean roles require identical visible directory inventories and
installed bytes. The oracle deliberately keeps its real prefix. Its generated
namespace differs from the clean roles. Before moving anything, reject unknown
generated roots, redirects and non-directories. Rewalk each parked tree at its
new location before and after the native invocation, compare inode and
timestamps locally and bind the receipt to the original directory and content
records. Reject changes on restore. Each role has its own generated outputs.

Role CPU is the sum of self and waited-child user/system deltas. Peak RSS
records use separate Linux high-water marks. Neither measures machine-wide
headroom. Compare kernel releases separately from executable and image
checks. A kernel mismatch or lighting time at or above 120 seconds holds
qualification even if diagnostic collection succeeds. Check ordinary lighting
elapsed directly from the protected job log. Green diagnostic jobs alone
cannot authorize integration or change the required workflow.
