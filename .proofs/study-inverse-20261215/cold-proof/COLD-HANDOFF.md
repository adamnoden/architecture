# Independent cold handoff

Pinned source: `fda670ed47e294da8ea867d44df5e65084cbd9ef`. This is the off review candidate, not an admitted production release.

Inputs were pinned head plus commander's runbook package only. No inverse author's implementation dialogue/help or generated output was used. Cloned pinned Git objects from the local cache into separate `cold-work`; installed locked dependencies with `npm ci --no-audit --no-fund --offline` (943 packages). Built a new Study stage and both ordinary reader sites. The exact runbook commands exited 0; tracked diff remains empty.

## First handoff limitation and correction

V1 `RUNBOOK.md` digest `03002b339121383d6886bd1ecb5d6463bb449dd9fd3952a5e9942c07aaa98057` supplied executable assembly and narrative browser requirements only. Assembly passed; that did not reproduce browser proof. Reported the omission instead of promoting the assembly pass.

V2 digest `4df632a8f76ecf46e396dd633dc53ade0ed34d6df624c1fcc6d4901c4d2ef53b` supplied a self-contained browser supplement. Its embedded assembly helper is byte-identical (`9e973be91fb009b97e045fd5272f0354ba068c90c41506129b2df723c49767e3`), so the unchanged assembly was not repeated. Extracted the new tools manifests and lifecycle.py directly from the runbook, installed the tools, ran the supplement against this worker's own outputs, and passed all ten lifecycle checks in a fresh context of Chromium `158.0.8127.0` via Playwright `1.62.0`.

V3 digest `f1ca76ecf0e285dbdec06241054d9573adcace7d89d8bd531c4bb8dfa99cec10` supplied the cache falsifier. Extracted and ran it unassisted against the same independent outputs. It reproduced the failure described below.

## Results

- Bounded artifact inverse passes: 1,167 on-site files versus 1,164 off-site; three Study files absent after the clean build. Nine removed names and six new names include ordinary content-addressed reader-bundle churn; 160 same-path outputs change. Family Bath's exact four files remain byte-identical. No assertion that every ordinary public byte stays unchanged.
- Fresh-fetch lifecycle passes: Study keep/reload; both keys preserved across route404 and reload404; Family Bath keep/reload during rollback; same-revision re-admission and Undo/Redo; stale-source hold without overwriting either namespace; loaded tab remains usable and can save.
- Immediate browser withdrawal fails: a warmed real HTTP cache opens a **new** Study tab after output withdrawal with status200 and zero inverse-server requests, and that tab can review and save. The warmed normal reader likewise retains the Study link and opens working cached Study with zero server requests. Ordinary reload, cache-disabled reload and fresh profile direct navigation return404. Test uses real `public, max-age=600` plus ETag response caching without request interception.
- Engine is Chromium `158.0.8127.0`, not branded Google Chrome. No production headers/cache behaviour claim or Pages rehearsal is made. PDFs were not built by this cold lane.

Artifacts: `proof/inverse-receipt.json`, `cold-result.json`, `browser-proof/results.json`, `cache-proof/http-cache-break.json`, and two browser screenshots. No source admission, tracked source patch, GitHub mutation or deployment performed.

Decision: **clean-build artifact inverse independently reproduced; full immediate browser removal not proven and falsified by cache; independent operator remains unverified; Study still off.**
