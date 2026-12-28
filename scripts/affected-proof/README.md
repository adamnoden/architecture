# Affected-proof cold comparison

This is a non-gating PR experiment for PCO-CI-AFFECTED-PROOF-SHADOW.
The path filter bounds when the experiment spends runner time. It grants no
eligibility. All outcomes, including an authenticated match, mean
`FULL_COLD` for ordinary validation. No protected consumer reads this artifact.

## What runs

The single cold job checks the same-repository PR's synthetic merge and
ordered parents, the clean index and the submitted tree. It fingerprints
the installed runtimes and projected bytes before the comparison. It
executes each command on the checkout, then again in a new Docker image
assembled locally from the selected files and runtime. The image has no
checkout mount, Git metadata, inherited credentials or network access.
The root filesystem is read-only and temporary storage is disposable.
The input list includes 46 identity files (including the locked Linux x64
loader and esbuild files) and 23 outward-arch files. See `inputs.json`.
Changes outside this list cannot establish independence.

The identity parser requires the complete four-leaf TAP stream with only
decimal duration fields variable. The structural command checks the
retained results and must reproduce the complete reviewed stdout. Both
commands require zero exit and empty stderr. The upload retains raw outputs,
timings, source, commands and runtime inventories. A second job records the
artifact ID, ZIP digest and pre-upload member digest and size in its name
from the reviewed job outputs. It has no repository permissions.

## Independent verification while the PR is open

Review the workflow, action revisions, verifier, runner dependencies and
source changes first. Use the actual attempt and workflow IDs from GitHub,
the coordinator's reviewed base and head, and the synthetic commit obtained
from the live PR merge ref. Fetch that ref into a clean detached checkout
with full ancestry. Download the exact numeric artifact as a ZIP outside
the checkout without extracting it. Supply a read-only GitHub credential
to the independently reviewed verifier only.

```sh
python3 -B scripts/affected-proof/attest.py \
  --base "$BASE" --head "$HEAD_SHA" --merge "$MERGE_SHA" --branch "$BRANCH" \
  --pr "$PR" --workflow "$WORKFLOW_ID" --run "$RUN_ID" --attempt "$ATTEMPT" \
  "$EXTERNAL_ARCHIVE"
```

The verifier binds the live PR, exact attempt jobs and ordered steps, ledger,
numeric artifact and raw ZIP bytes. It refuses missing or ambiguous evidence,
including a retry with an old upload. The transport reader reports the
independent checks it still requires. The outer verifier performs those
checks for this diagnostic. Treat a failed job, verifier exception, absent
workflow, stale PR, changed runtime or unknown dependency as a cold hold.
Never source or execute artifact contents.

## Limits

The projected comparisons bound visible files. They do not establish every
host read, transient write, kernel effect, toolchain origin or cross-run
runtime equivalence. For example, tsx can create temporary cache files.
This experiment measures two subcommands only. All structural interface
assertions, global source and engineering document checks, control, browser,
publication, Pages, ordinary health and final live lease checks remain
independent. No PR artifact supplies Pages evidence. No numerical, physical
or public admission follows from matching bytes.

Run the focused controls with Python 3.12 after the ordinary locked install
on Linux x64. Run each of `test_provider.py`, `test_zip.py` and
`test_pilot.py` from the repository root with `python3 -B scripts/affected-proof/<file>`.
