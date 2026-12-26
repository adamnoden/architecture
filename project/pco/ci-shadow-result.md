# Shadow compiler health comparison

PCO-CI-SHADOW measured one manual V1 comparison. The six candidate jobs spanned **20m26s**. The ordinary serial job took **105m30s**. This trial did not reach ten minutes. It grants no authority to change required checks, runner policy or production validation.

## Evidence and scope

[Run 51857996580, attempt 1](https://github.com/adamnoden/architecture/actions/runs/51857996580) used commit `59ea3fd4b8476152a690eb1cb99091a0696b84fb` on `work/pco-ci-shadow-hygiene-g3-20261225` after [ordinary validation](https://github.com/adamnoden/architecture/actions/runs/51848483758) and [independent source review](https://github.com/adamnoden/architecture/pull/1883#issuecomment-8076561731). These measurements apply to that commit, before this record and its registry projections.

[The comparison job](https://github.com/adamnoden/architecture/actions/runs/51857996580/job/160363953246) authenticated all eight worker jobs and artifacts against the selected branch, SHA, run and attempt. All nine jobs succeeded on standard ubuntu-latest runners. The aggregate rebuilt the source plan and receipts, checked runtime and helper identities, and required exact command coverage. The ordinary worker executed `npm run check`. The six candidate jobs covered the same 51 test aliases and docs build, with STR isolated and the RH alias expanded across four workers.

The four shards covered 60, 60, 60 and 59 files exactly once. The independent 239-file RH run matched per-file native counts, suite counts and skip/todo markers and reasons. Across 1,116 tests there were 1,111 passes, five skips, zero failures, zero cancellations and zero todos. Native reports counted 20 suites and 993 top-level entries.

In [the earlier unsuccessful trial](https://github.com/adamnoden/architecture/actions/runs/51782333863), STR and the serial worker failed post-command checkout checks. The manual workflow now suppresses Python bytecode writes and verifies the effective flag in python, python3 and the finite interpreter. The same strict pre/post source checks passed without filtering, ignoring or removing outputs. Local tests included a clean continuous RC portal run and refusals for absent, disabled and independently ignored suppression.

## Hosted measurements

Times are seconds. Queue measures job creation to start. Setup measures start to execution step start. Body sums measured command durations. Wall includes setup, execution and upload. Artifact IDs identify the verified receipt archives, which have seven-day retention.

| Worker | Job | Artifact | Queue | Setup | Body | Wall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| core | 160326101674 | 17877835020 | 6 | 114 | 648.434 | 770 |
| str | 160326101350 | 17877441500 | 5 | 98 | 832.147 | 934 |
| rh-1 | 160326101064 | 17876738792 | 6 | 110 | 785.702 | 899 |
| rh-2 | 160326101304 | 17877142405 | 6 | 103 | 1080.590 | 1189 |
| rh-3 | 160326101220 | 17877776926 | 6 | 99 | 1122.601 | 1225 |
| rh-4 | 160326101261 | 17877660174 | 5 | 91 | 739.608 | 835 |
| monolith | 160326100856 | 17880998690 | 7 | 113 | 6213.290 | 6330 |
| rh-oracle | 160326101114 | 17880161811 | 6 | 113 | 4365.375 | 4483 |

The candidate interval ran from 22:32:46 through 22:53:12 UTC on 25 December 2026, excluding queue before the first start. Candidate job times summed to 5,852 seconds. RH-3 had the longest body at 1,122.601 seconds. All eight workers summed to 16,665 job seconds. The aggregate queued for eight seconds and ran for 60 seconds. The full experiment took 6,408 seconds from creation at 22:32:39 UTC to completion at 00:19:27 UTC on 26 December.

The candidate interval excludes both comparison workers and the aggregate. It covers compiler health only. The early protected source check, other required jobs and final publication preflight remain separate. These observations do not predict end-to-end PR time, capacity availability or billing.
