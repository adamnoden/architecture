# Cold health qualification

This same-repository PR experiment is limited to changes to its own files.
Protected Validate, its full check, companion jobs and dependencies remain
unchanged. Never consume these artifacts as prior proof. The disposition is
always FULL_COLD. A missing, skipped, cancelled or unsuccessful worker fails
the comparison.

The source preflight runs before three separate hosted VMs. Each worker
recreates the protected checkout, structural and browser environments,
locked install, packet check, fonts, status and homepage proof. The core
and serial jobs also retain their own preview and browser artifacts.
There is no shared writable checkout. In particular, public nomenclature
regressions can temporarily edit tracked files while RH copies a working tree.

- health-rh runs the complete original RH glob with Node's ordinary defaults.
- health-core runs the other 50 aliases in order, docs build and both final checks.
- ordinary-oracle measures the same 54 commands in the original order,
  including RH after 21 commands. It decomposes the npm wrapper for timing.
  The authoritative independent reference remains protected npm run check.

The selector pins the original package grammar. The stronger prospective
verifyColdFanout contract requires per-file evidence and independent artifact
closure. These observations do not satisfy or invoke that admission contract.
The prelude test compares original job steps field by field, including conditions,
and checks the reviewed shadow workflow bytes.

## Measurement and limits

Each role checks its synthetic merge, ordered parents, tree, protected pins,
262-file inventory, tracked status and interpreter evidence. The baseline
comes from the actual #1913 health log, cross-checked against #1912 and #1915.
The sorted multiset strips spec durations and outer whitespace, preserving
names, multiplicities, suite labels and skip status. RH must report 1,185 tests,
1,180 passes, five skips and 20 suites, with no failures, cancellations or todos.
The 2,897 whole-run labels include suites. They are not a test count.

At command exit we commit both output streams by hash and retain immediate
spec result lines and numeric totals. We compare the same labels per command
across the split and serial jobs. Output timings and temporary paths can vary.
The measurements do not attribute every label to a file or prove equality of
unreported side effects. Compare the protected log separately before drawing
conclusions. Session RSS is sampled and can double-count shared pages or miss
peaks and detached processes. Cgroup values include other activity.
Body sums exclude inventory checks. Measure wall includes them. Use provider
job and workflow times for preparation, artifact collection and queue costs.

Raw tracked bytes and grouped local inventories are checked at prepared start,
before the serial RH boundary and its core counterpart, and at the end.
The inventory excludes Git metadata and does not follow links. Differences
are evidence for investigation. Endpoint equality cannot prove absence of
transient files, external caches, network effects or order dependence.
No host isolation or deterministic artifact closure is inferred.

## Independent readback

Before merge, use a clean full checkout of the current PR merge ref and
reviewed head/base. Obtain the three original ZIPs from the numeric artifact
IDs in the successful comparison job's Read steps. Store each outside the
checkout as ROLE.zip. Supply a read-only GitHub token via GITHUB_TOKEN.

```sh
python3 -B scripts/cold-health/verify.py --pr "$PR" --branch "$BRANCH" \
  --base "$BASE" --head "$HEAD_SHA" --merge "$MERGE" --workflow "$WORKFLOW_ID" \
  --run "$RUN" --attempt "$ATTEMPT" --archives "$ARCHIVES"
```

The verifier binds open PR, attempt, job and step chronology, numeric
readbacks, exact upload commitments, provider digests and the one raw member
before recomputing the comparison. The artifact naming convention uses
the existing affected-proof provider reader. The payload is specific to
this experiment. A green comparison grants no skip, reuse or promotion.
