# Focused private checkpoint-history review · 25 December 2026

Isolated successor to exact ed53d4fcc86ddfbc8f6ce4dc42ef4f1086815995; preserve #1873 0f26d2d7, #1876 47879e7b, and original six independent cold/browser states. Registration and normal lease via #1878 remain prerequisites, not public admission.

The original exported helper checked reconstructed portable bytes but returned unchecked internal history. Inconsistent Undo and Redo fixtures returned the altered historical records while exact portable bytes and fresh checkpoint reconstruction retained the real Study records. Current UI used returned draft for portable bookkeeping, not live state replacement. This was an in-memory helper contract defect, not corrupted durable geometry.

The fix compares both internal stacks against canonical reconstruction before locking, validates live revision/session constraints and returns reconstructed history with valid original session and revision. A live revision can exceed the cold minimum due to round trips or branching. Native focused regression: old 2/6, final 6/6, including no lock or write for inconsistent input, both cursor directions, historical changes, metadata, valid live revision 4 vs cold 2 and live 7 vs cold 3, stale same-document request and fresh session. Focused strict tsc passed. Contract SHA256 115d9e39ef1d1c1733712a2178637ef3660d9d3d34f983039709393d93ca4303; regression dbb968da628e162face6f4e4f6db613f72aec0c21821107bc71107ec691efaef.

Independent HeadlessChrome 155.0.8059.39: both history cursors saved and reloaded exact native/checkpoint bytes; all seven stale regions withdrawn while pending; A queued Y1350 under actual held Web Lock, edited to Y1250, B queued Y1400. No premature writes; obsolete A request refused, B won, A conflict disables Save until explicit Restore. Actual back navigation after other tab saved restored exact latest checkpoint. Old source portable rejected with no mutation. Neither protected checks nor compiler/public/gate sources changed; existing 800 mm door, FIRST within-candidate bytes and technical holds retained.

BFCache is NOT proven: actual trusted pageshow persisted=false, new window identity, back_forward; CDP BrowsingInstanceNotSwapped and BackForwardCacheDisabledForDelegate. Full Chrome failed ProcessSingleton socket EPERM on two alternate profiles. No synthetic lifecycle events. The focused replay contains the actual persisted=true assertion path for an ordinary BFCache-capable Chrome.

Final compatibility sourceRevision 6768396b0a642c8da8a125c147ab5912850d86a9d16a04d4c1b135c359e2822a (only contract pin changed, eight compiler pins unchanged). Prior portable format unchanged but strictly stale-source refused. HTML a31f51973ac595531a58dc691f5b9b7519438085c25ee6437b260e37ced839ca, JS 587840dd9fca69aebba79d382723e558220059d833c073894237ce49e15cd21e, CSS a4cf4081facd5fd582cdcbdbef386b2d741178b8509b3b046a77816dcc13b7bc. Original Chrome proof 7d24a72f4021c6ccbc15fe64c873c430b6645cdbdabcfdbc61e01c5937eda718, final a65202a10c9f9259654246209e51b03bdd9a92bf1364f4ace91f871fa4c816b2.

Reproduce with repository dependencies:
```sh
node --import tsx --test project/ade/private-study/persistent-joined-wall-persist.test.ts
node node_modules/vite/bin/vite.js build --config project/ade/private-study/vite.persistent-joined-wall.config.ts --outDir /tmp/ade-history-build
node project/ade/private-study/persistent-joined-wall-history-browser-replay.mjs /tmp/ade-history-build /tmp/ade-history-evidence SOURCE_LABEL
```
Optional fourth argument: prior-build portable file. The archived executed replay resolves Puppeteer through the absolute previous workspace; this portable replay uses the same existing dependency normally. Exact source/build and actual proof hashes are comparison evidence, not release pins. No physical, technical, occupied or public admission.
