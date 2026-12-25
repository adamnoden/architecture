# Earlier validation of saved sources and publication patterns

PCO-CI-VALIDATION-MAINTENANCE covers two early rejection points. On a pull request, the saved engineering source check and live packet check run on the selected merge revision before health, native, ground, finite and publication workers. Both aggregate guards require explicit success from this prerequisite. The late health packet check and canonical submitted-head preflight remain mandatory.

The publication validator checks pattern titles, frontmatter identity, state and editorial order before building current assets. Multiple invalid inputs can surface a pattern error first. Passing inputs still build the assets, run the original entry and order checks, and undergo figure validation.

## Local evidence

Baseline `d831f79cc303cfc7aaf19d6d272a3d7574153575` and implementation `bfbf859133a5eab76584639ddc7abd99d17bf403` used Node 24.24.0. These are single sequential local observations in seconds, including command startup.

| Command | Baseline | Implementation |
| --- | ---: | ---: |
| `npm run test:nomenclature-regressions` | 100.49 | 46.51 |
| `npm run publication:validate` | 33.84 | 33.12 |

The title, identity and order challenges failed as intended and the restored baseline passed. Full validation reported the same 6 smoke, 5 Primer and 42 Working Edition entries, 5 FLOW figures and 7 controlled plate views.

Run `node --import tsx scripts/current-engineering-bindings-preflight.mjs "$(git rev-parse HEAD)"` in a clean checkout. The added command took 18.56 seconds for 751 tracked JSON files, eight current admissions and the required stale historical refusal. Wrong HEAD and dirty checkout controls failed. In a disposable detached checkout, appending a newline to `compiler/reference-house/current-design/edit.ts` and committing only that change caused all eight admissions to fail in 25.54 seconds. Each reported that one changed implementation. No saved document was refreshed.

`node --test scripts/current-engineering-bindings-preflight.test.mjs scripts/validate-workflows.test.mjs` passed 11 tests including both aggregate guards against failure, cancellation, skipped, empty and missing results. `node scripts/validate-workflows.mjs` checked 58 definitions. The CCR source coverage audit reported no findings across 20 families.

## Limits

The added job also incurs checkout, installation, controls and packet checks on valid submissions. Hosted timings and acceptance depend on the exact pull request checks and final live preflight. These local measurements establish no end-to-end target. Runner policy, branch protection, companion workflows, publication admission, engineering sources and solver execution remain unchanged. Shadow execution, partitioning and asset reuse are outside this decision.
