# Private proposed joined-wall draft — independent source review

**Boundary:** this is local successor evidence, not a registered packet or release. Review of detached PR #1873 candidate `0f26d2d753a75d87efc4061dcc23e3fad5635d13`, with the previously verified actual `origin/main` `cf14d2dd67b2c85202e0e1454680962f29cc65d3`. The ordinary Study room-use UI, Family Bath, website, public admission/verification and existing CCR authority are not modified. Recheck fresh main and ACO occupancy before any canonical integration.

## Existing authority and actual transaction

[CCR-JOINED-WALL-EDIT](../../control/nodes/ccr.ts) is already complete, jointly owned by CCR and ADE, and expressly nominal/private. [Its conclusion](../../ccr/joined-wall-edit-result.md) describes the exact topology and existing history. [ADE-ROOM-USE-UI and ADE-ROOM-USE-VERIFY](../../control/nodes/house-delivery.ts) are separate manual planned packets for one public *room-use* operation and its independent deployed verification. Neither is authority for persistent geometry.

The proposal is an adapter around the existing [edit engine](../../../compiler/reference-house/current-design/edit.ts), not another geometry engine. `beginDesignEdit` forks the exact admitted Georgian accepted basis into a contrast specimen; `applyJoinedWallDesignEdit` is the existing **private** entry. It permits exactly one registered `GROUND/cloak-south` movement, bound to current session/revision and exact candidate JSON, with the three wall and two room incident IDs. It derives five changed wall ends and two room reservations, validates geometry, then commits one history entry with field effects. No arbitrary endpoints or codes are accepted. The ordinary `applyDesignEdit` entry remains closed to this operation. No compiler implementation/source-coverage change is needed.

A physical claim remains unavailable even when the proposal is back at Y=1200: the document is still a candidate, not the accepted house. The nominal projection is not a room-use admission, fitted clearance, construction, occupied services or implementation acceptance. [Native compile](../../../compiler/reference-house/current-design/compile.ts) returns `CANDIDATE_NOMINAL_PLAN_ONLY`, no discipline bindings, unavailable occupied services and selected water event, null stair correspondence. The actual opening-inspection control has unchanged interval 1700–2500 and cutout even though its host endpoint moves; it is not rehosted or re-approved.

## Proposed contract and adversarial findings

[Contract implementation](persistent-joined-wall-contract.ts), [focused tests](persistent-joined-wall-contract.test.ts):

- **Trusted source:** lines 95–112 admit the trusted build's accepted snapshot, check the registered topology via the real engine no-op, freeze the basis metadata and fork a distinct candidate ID. A supplied `JoinedWallBasis` is trusted application input, not an import field. The build uses `readGeorgianDesignSnapshot` in [source loader](persistent-joined-wall-source.ts), not a caller-selected source. Candidate IDs and the revision hash are binding identifiers, not signatures or authority.
- **Move/Undo/Redo:** lines 83–91 construct the exact registered current-document request; lines 120–154 delegate to native move/history, returning effects or an exact refusal without mutation. No-op keeps the original object/history. A new move after undo truncates the redo tail. Engine history is authoritative; the timeline is coordinate intent only.
- **Portable draft:** lines 158–207 require exactly source revision, exact trusted accepted design bytes, candidate ID, timeline, cursor and actual native `saveDesignDraft` bytes in a strict versioned envelope. The parser counts raw keys after syntax validation, including escaped spellings. Rebuilt history independently executes every move, including the hidden redo suffix, then invokes native Undo to the saved cursor. Native `loadDesignDraft` additionally validates the document; exact compiler save bytes must equal reconstruction. Arbitrary syntactically valid candidate edits, derived geometry claims, unknown fields, no-op timeline entries, stale source, malformed or duplicate keys fail. The same operation history can deliberately reproduce the same candidate document; this is not a claim of cryptographic origin or authorship. A fresh session and reconstructed revision are deliberately not persisted.
- **Resource boundary:** 256 actual edits per portable history (257 coordinates including basis), validated before replay. Further valid edits at the history tip are refused; an undo and new branch may proceed. Raw JSON text is still parsed before timeline size checking; a browser file-size ceiling is advisable for huge hostile inputs, separately from revision/geometry correctness.
- **Browser persistence:** lines 215–251 use a new isolated storage/Web Lock key, strict UUID checkpoint schema, exact storage raw CAS, unique marker on each write (including same logical document after ABA), readback, immutable snapshot before awaiting the lock, and a caller-supplied current-operation guard. No saved receipt, old computed results or public release pin is stored. Session isolation relies on generated fresh session IDs in the default API; caller-supplied deterministic IDs are for native tests, not the live browser.
- **Source pins:** the source loader hashes the exact accepted document and nine listed source/contract files. This is an explicit draft compatibility/freshness pin, **not** the transitive compiler or renderer dependency closure. Exact build/source/output hashes and an independent cold calculation are separate review evidence. Freeze source during build and compare exact source revision; do not treat the selected nine hashes as a release pin or physical evidence.

The focused test suite passed 4/4 with `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 node --import tsx --test project/ade/private-study/persistent-joined-wall-contract.test.ts`. It compares actual native compile bytes on restore/redo/rollback with direct cold native requests, verifies identical upper records/opening geometry and linked room identities, exact stale effects, no ordinary parser admission, malformed/stale/conflicting/unrelated and door-intrusion rejection, exact-source/bad-redo/valid-forged-doc rejection, and storage CAS (including ABA, write readback and action snapshots). It is not a substitute for the exact built browser replay.

## Required canonical handoff (recommendation only)

A fresh, owner-authorised **manual shared ADE + CCR** packet should be registered on actual main before feature integration, e.g. proposed canonical ID `ADE-JOINED-WALL-DRAFT`:

- Title: Stage the private source-bound joined Study–Cloak wall transaction with persistent authored draft/history and exact browser/native parity.
- Owners: `['ADE','CCR']`. Dependencies: completed `CCR-JOINED-WALL-EDIT`, `ADE-BROWSER-EDITOR`, `CCR-EDIT-CONTRACT` (the latter two may already be transitive). No dependency on/public closure of `ADE-ROOM-USE-UI` or verification: this proposal is independently private.
- Lifecycle: planned, manual reason spelling out one registered topology, local-only draft/recovery, strict source binding, nominal evidence withdrawal and no technical, occupied, public or physical admission. New closeout evidence specific to this packet, e.g. `project/ade/private-joined-wall-draft-result.md`.
- First an owner-coordinated registry-only change through normal registry review, then verify actual main, fresh scope and eligibility, and acquire ordinary dispatcher lease on the *registered* exact packet. Reconcile PR #1873 and other active integrations before feature merge; preserve earlier evidence and no compiler edits. Run exact-head native tests/typecheck, independent Chrome/cold parity, malformed/conflicting/import/reload/Undo/Redo/rollback/race and Family Bath/public output pin checks. Use packet/lease attribution and fresh preflight. Only mark this new private packet complete when its specific evidence supports it; no public gate, release-pin or protected-family changes.

No new node has been registered, no lease assumed, no canonical files edited, and no professional approval inferred by this review.

## Final v2 browser source review

[Editor](persistent-joined-wall-editor.ts), final local v2:

- `clearAnalysis` removes previous drawings, receipt, dimensions, effects, holds and diagnostics synchronously before asynchronous analysis. Save/export are disabled until `reviewedDraft === draft`. Lines 226–242 use the existing `analysisTicket/runRevisionAnalysis/currentAnalysisOutput` guard binding session, revision, request, method, actual document JSON, captured draft identity and abort signal. A failed edit is not a document change and leaves the valid *current* receipt intact alongside the exact refusal. Actual candidate scenes, SVG rendering, union area and nominal check are engine functions, not precomputed pictures.
- The displayed opening interval is derived from the actual authored opening/host and explicitly nominal; the independent native witness checks true opening row and cutout separately. Technical-hold labels describe applicability/coverage, not browser-run occupied/structural checks. Receipt `sourcePinScope` now explicitly states selected-input scope.
- Lines 345–390: final v2 resolves the initial unreadable-checkpoint recovery gap. Normal and unreadable-checkpoint saves share the real exclusive lock, exact observed-raw CAS, current draft/epoch guard and readback. Unreadable raw is preserved; replacement is available only with explicit warning/confirmation and the current reviewed draft. Changed raw/current action invalidates it. It does not recover unreadable history.
- Lines 404–442: final v2 rejects imports larger than 1 MiB before `File.text()` (plus 256-edit history limit) and guards delayed import against later edits/conflicts. It observes checkpoint changes and rereads raw storage on BFCache persisted return before recomputation. This resolves the initial static stale-label concern; no actual BFCache restoration is claimed without observed browser evidence. Exact CAS protects writes even if an event is missed.
- DOM SVG serialization and native renderer raw SVG bytes are distinct: browser captures and receipt raw SVG hashes are separately retained, and the cold replay independently regenerates and compares raw renderer hashes.

## Actual independent browser and cold-native evidence

Reproduce from this detached source root (external local artifacts, no publication assembly):

```sh
node_modules/.bin/vite build --config project/ade/private-study/vite.persistent-joined-wall.config.ts --outDir /tmp/ade-persistent-build-v2
PUPPETEER_EXECUTABLE_PATH=$HOME/.cache/puppeteer/chrome-headless-shell/linux-155.0.8059.39/chrome-headless-shell-linux64/chrome-headless-shell node project/ade/private-study/persistent-joined-wall-browser-replay.mjs /tmp/ade-persistent-build-v2 /tmp/ade-persistent-browser-independent
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 node --import tsx project/ade/private-study/persistent-joined-wall-cold.ts /tmp/ade-persistent-browser-independent /tmp/ade-persistent-native-cold
```

Observed two independent **HeadlessChrome/155.0.8059.39** browser passes. Exact v2 HTML, JS and CSS served with the hashes below; the second pass additionally inspected 390 px viewport with document/main width 390 px, both SVGs 340 px and no whole-page/table overflow (narrow screenshot SHA256 `62c3181fd71a9a8a42f266ee5cff830e4ac9db9529852e8e8a8aa74beff477fc`). Browser control logs confirm actual pending receipt/plan removal, actual native document and checkpoint readback, invalid coordinate and door-host-end refusal, malformed/duplicate/stale/mixed/tampered/invalid-redo import refusals, two-tab conflict without loser overwrite, cancelled corrupt-checkpoint replacement preserving raw and confirmed exact replacement, rapid revisions with no stale receipt resurfacing, and retained distinct Family Bath/room-use keys. BFCache reread was source-reviewed, not observed. The file import bound and cooperative locking are not security claims against arbitrary same-origin JavaScript.

Cold-native process exited 0. Every phase (`initial`, `moved`, `reloaded`, `undo`, `redo`, `imported`) round-tripped the actual browser document through native `loadDesignDraft`, then separately replayed the complete registered operation/history directly from the accepted source with the same candidate ID. Cold `compileCurrentDesignBundle` outputs matched both initial/current browser scene and raw SVG hashes; native opening inspection confirmed unchanged row/cutout, 800 mm width and 1700–2500 interval, while host start moved 1200→1300. FIRST scene, linked object identities, openings, assembly reservations and coverage bytes remained unchanged. Actual native technical holds and declared Study/Cloak stale effects persisted. Undo restored the exact initial native document; reload, Redo and import returned exact moved bytes. Portable reconstruction equaled native direct load byte-for-byte.

Source revision `76b69d70988c98123d7b44feea25dbadc8b2b78c5a226bb72f48a269c242fcb9`. The evidence candidate has an actual generated UUID: these exact capture hashes are not release pins for future sessions.

| Exact asset / evidence | SHA256 |
| --- | --- |
| v2 HTML | `6e29efee341bf70399198a9c17459f149e22b1cb94f09500d5af4a9dba48d78e` |
| v2 JS | `169300e0f49ba9a405db5566c9a9b04751bf75be150b23af9cdfb0d00d24f90d` |
| v2 CSS | `a4cf4081facd5fd582cdcbdbef386b2d741178b8509b3b046a77816dcc13b7bc` |
| Browser proof | `93229e8606c46a2cda850fc9eeb3b39aca0caceb512bce9c17003f581cd243a4` |
| Second browser proof + narrow capture | `3ea2c4ca2ed6d62b5f94a03c566dd9f05dc355491defa26497101ad349c2ea1b` |
| Initial / Undo GROUND scene | `f6e15f4991ce2ccf6f8a104d8b47247d6df45f2bde56ac29ad5cce2d75b7e9eb` |
| Moved / reloaded / Redo / imported GROUND scene | `a15298c69157e8f651985328f1711d52524eca9aa78b53a00d371c5a2995c72a` |
| All FIRST scene bytes | `00ede7c656d89541dae00e8efc0acd00624a9b2f85aa194b961a6168441b4bfe` |
| Initial / Undo GROUND SVG | `e9ee77ca8708deee1b70031fccdf09b84e073b84feaf0cae2e94f12f9c0b769b` |
| Moved / reloaded / Redo / imported GROUND SVG | `532e45ba3361f8b88dad4fdf1b02b04f8e2569025fbc6dc16bf43a41212fbf48` |
| All FIRST raw SVGs | `68cb4dab10d13f5dc4f6ef00b52f2f5c3b6226f1b5765358a623c279d9fb8573` |
| Initial / Undo native authored draft | `8ab1f10d76ee8a6edd728c5d5c8cb6f05c46cb62514d379e6d5650f7e7d5877f` |
| Moved / reloaded / Redo / imported native authored draft | `993aad8f71b8c47ae86e74f9cf407b5fa7378746d5da6a4fed92901db2563d13` |
| Portable draft | `206d4d5468b55fe023c494d77465df65ba207d77cd65d7d2723cb5355b57a893` |
| Six-phase native manifest | `55028373beda4b089b3cc04fe14ae8c94787745932e954cd4a6f8d0fe034114b` |

External local evidence directories contain both browser manifests, actual captures, screenshots and the native manifest with 24 generated SVGs. The proof is for the proposed private comparison only; no canonical packet claim, release, public admission or professional approval follows.

Full repository TypeScript check (`npm run typecheck`) passed on final proposal source. The first full check exposed a declaration-only module resolution issue (the virtual declaration had the same basename as the native source loader). Renaming it to `persistent-joined-wall-virtual.d.ts` resolved the issue without changing any runtime source, source pins, browser bundle or native outputs. Final exit 0 log SHA256 `2befdc60bbb72c439a93e0cf34121ba86d8fa0c3772737ca80d416d34311f065`.
