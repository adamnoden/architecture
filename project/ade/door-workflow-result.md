# One Family Bath door edit — staging candidate

## Verified Chrome staging closeout

The original stage is complete for one source-bound Family Bath door review and local recovery workflow. This records the scoped interaction proof, not a new Pages release. The completed `ADE-PUBLIC-DOOR` record owns public admission and remains unchanged.

The exact [staged Chrome proof](https://github.com/adamnoden/architecture/actions/runs/48983773366/job/150663311873) used [source `6baa9aa7`](https://github.com/adamnoden/architecture/pull/1764#issuecomment-7653186753), Chrome 151.0.7922.34, desktop and phone-size emulation. Its 17 recovery checks and 76 static GETs observed no backend or external request. On the nominal `RH-LAYOUT-REVISION-02` plan, the existing `move-opening` command moved the 900 mm `FIRST/family-bath-door` on `FIRST/wet-spine` from Y5900 to Y5700 mm and recomputed the first-floor plan. A 3000 mm proposal was rejected without changing the kept draft. Section remains withheld. Keep and reload, Undo and Redo, independent clean import, separate kept and reviewed-proposal downloads, stale-tab protection and refusal to save without safe storage were exercised. Downloading a proposal does not keep it.

The [ordinary Pages readback](https://github.com/adamnoden/architecture/issues/1757#issuecomment-7656716461) matched all four served assets to reviewed pins and the uploaded artifact of [run 48993874510](https://github.com/adamnoden/architecture/actions/runs/48993874510) on source `08c7a899aab864fca8f0ab91c821a1ffb9476b4c`. [Independent live Chrome](https://github.com/adamnoden/architecture/pull/1764#issuecomment-7656781110) found the target by Tab, retained visible focus across 375 → 1280 → 344 CSS px at a minimum 44 × 44 CSS pixels, and opened the inspector with Enter without writing a draft. Current admission, pins, build and editor inputs still match that tested source.

Neither the plan receipt nor responsive emulation demonstrates bath or swing fit, structural/service design, a candidate section, physical-phone or other-browser behavior, or arbitrary layout editing. This closeout changes no accepted house source, release admission or Family Bath editor asset.

The original staging record below is retained as history. Its asset names, 13 checks, 84 GETs, private preview, started handoff and launch holds describe the earlier stage, not current public status.

## Question and source authority

Can an owner discover the Family Bath door, propose a new position, inspect what the browser can actually recompute, and choose whether to keep a local draft?

The starting main is `fd28d0c56b6627352e990ebddee0397fd8c913f3`. This increment owns interaction and presentation only. The accepted house sources and compiler implementation are unchanged. It is a staging proof, with no public deployment and no claim of support for arbitrary floor-plan changes.

The source is `readGeorgianDesignSnapshot()` → `RH-LAYOUT-REVISION-02`, the **nominal** Georgian plan. It is not the separate occupied engineering/service house. The local candidate forks that source using the existing `beginDesignEdit` contract. The target is `FIRST/family-bath-door`, hosted by `FIRST/wet-spine`, through the existing `current-design-edit/1` `move-opening` transaction in millimetres. The initial centre is Y5900 mm from the south-west design datum, width 900 mm, with its existing single-leaf operation, right swing and low hinge.

No operation in this workflow rehosts the door, changes its swing, classifies a room, edits a ceiling or routes a service.

## Ownership and bootstrap

At startup, GitHub reported no open PRs. The existing `ADE-BROWSER-EDITOR` and `ADE-PRESITE-EDITOR` nodes were complete and their leases released. They remain complete. The owner's new, bounded interaction sprint is recorded as `ADE-DOOR-WORKFLOW`, under ADE ownership, with manual dispatch and the existing editor/edit-contract prerequisites.

This owner-directed packet used the operating constitution's explicit exceptional-bootstrap allowance: the sole writer created and verified a create-if-absent lease for the new canonical ID before writing the isolated editor paths. The temporary effect is that the node is not dispatchable from main until this PR's registry change is integrated. No dispatcher policy or lease implementation was changed. Lease identity and current checkpoint belong in the PR/runtime store, not duplicated as current occupancy here.

## Interaction and consequences

The dedicated `door.html` entry preserves the existing generic and engineering editors. It uses native form controls and the existing candidate-plan worker. Exact typed positions are the primary route. The drawing remains a browse/inspect surface; no claim of two measured failed drag prototypes is made. A drag route is deferred until evidence shows that it improves this bounded workflow, especially on phone.

A proposal is separate from the saved draft. Reviewing invokes the existing admitted command and shared plan method. Commit is a distinct local action after the corresponding review. Changing numeric intent or cancelling invalidates the proposal's eligibility for commit. The local recovery envelope is presentation/session state; canonical exports remain `current-design-draft/1`, not a second architectural format.

| Witness | Existing centre 5900 | Plausible centre 5700 | Deliberate failure centre 3000 |
| --- | --- | --- | --- |
| Command admission | No-op, same state | Applied to candidate | Rejected `geometry-invalid`: host end crossed |
| First plan | Existing geometry | Recomputed, one opening changes | Existing saved geometry retained |
| Ground plan | Existing geometry | Byte-identical control | Unchanged |
| Door width / host / operation | 900 / wet-spine / retained operation | Retained unchanged | Unchanged |
| Host-end lengths | 2800 / 1880 mm | 2600 / 2080 mm | No admitted proposal |
| Candidate section | Unavailable | Unavailable | Unavailable |
| Saved draft/history before Commit | Unchanged | Unchanged | Unchanged |
| Room/fixture fit, swing clash, stairs | Not run | Held, not run | Not run |
| Structure, services, installed assemblies | Outside snapshot | Held, not run | Not run |

Host-end lengths are geometric context, **not verified structural piers**. The candidate snapshot has no opening sill/head dimensions. The current section adapter consumes fixed layout globals, so it cannot reflect this proposal. No plausible substitute section is drawn. The section panel keeps the selected door identity and explains the missing source. Admission and a regenerated plan do not establish bath usability, clearance or engineering adequacy.

The old saved-plan image cannot be presented as a current proposal result. A pending, cancelled, rejected or superseded proposal has no current receipt. A valid receipt must identify the request, session, revision and `ORTHOGONAL-CANDIDATE-PLAN-1` method. Earlier proposal evidence is withdrawn when numeric intent changes.

## Previous runtime handoff

The accessible `Ovids_House_Browser_Editor_Alpha.zip` was inspected. Its integration record identifies base `59dfd7641e7137957b4ddee24d3af77d0400cb76`, candidate `ecf9a0b`, and a separate steel/precast browser alpha. It is not the Family Bath runtime and is not transplanted. Its useful recovery boundary is retained: browser history belongs to local session storage; portable exports contain the canonical authored design. Its old screenshots/test results are not evidence for this candidate.

## Reproducible validation

Run from the repository with its locked dependencies:

```sh
node --import tsx --test project/ade/door-workflow-replays.test.ts
node node_modules/vite/bin/vite.js build --config project/ade/browser-editor/vite.config.ts --outDir /tmp/ade-door-dist
```

The first test invokes the existing edit reducer and actual candidate-plan renderer on the existing plan, plausible alternative and deliberate failure, and checks the unchanged control and exact undo. The second invokes the existing revision-analysis path and rejects a receipt for another request or revision. These are source/renderer tests, not browser interaction evidence.

### Final frozen candidate and observed evidence

The final scoped entry is `door.html`, with runtime asset `door-CM-pJnIj.js`, SHA-256 `88f210ebe28fcde555aab7f5d80a5526ca8293c6d78ed735263708922eca2a1a`. The worker asset is `plan-worker-D94xYVVn.js`, SHA-256 `693b55725d1acbd969195a9048203d501563b803af1a88a549a4ba8217eacdc0`.

Actual Chromium 158.0.8127.0 exercised the production build at `/architecture/`. Desktop was 1440 × 1000; phone coverage was 390 × 844 touch emulation. This is not real Safari, VoiceOver or physical-phone evidence. The default installed Chromium launcher had no payload; a scratch-only browser package from the package registry supplied the test engine, without changing project dependencies. The reused installed dependency tree matched this checkout's package-lock SHA-256 `f84c7e43144cc1e3d2a5537f9b25143188e9c37dae0b660befc9342dbdb02fa8`.

The independent interaction harness passed both layouts: actual Tab entry through Find and the named SVG door, selection/edit/review/commit, 44 px target, visible keyboard focus, numeric-intent invalidation, late real-worker delivery, cancelled/rejected proposals, accidental retap, touch cancellation, native scrolling and absence of horizontal overflow. The first candidate failed visible focus on phone; the regression then passed against the final frozen build. Pointer/touch events are recorded, rather than inferring phone support from viewport width alone. There is no door-drag operation in this candidate; pointer cancellation and scrolling do not move a door. No measured drag-versus-form comparison is claimed.

The independent recovery harness passed **13 checks** and observed **84 static GETs**, with no backend/external requests or page errors. It proved commit/reload/exact Undo/Redo, export and import into a separate clean browser process, cancel/rejection/stale preservation, storage-quota rollback, last-selected import intent, malformed/future/changed-width/history rejection without overwriting the record, stale-tab protection, unsupported-lock saving hold with retained export, and changed numeric intent during an actual queued Web Lock save. Persistence uses a browser Web Lock plus the expected saved-record bytes. A browser lacking that lock capability holds saving explicitly. Canonical exports remain available.

Cold consequence review independently reconciled the actual SVG leaf and all 16 swing segments to the same receipt: a 200 mm south move becomes +2 paper mm Y at 1:100; aperture 5250–6150 and host-end lengths 2600/2080 match. The receipt separates transaction base revision 0 from analysis target revision 1. Section remains held; cancel restores exact SVG; the host-end failure retains the saved image and history.

Reproduce browser checks after the build above with Python Playwright and its Chromium installed:

```sh
python3 project/ade/door-workflow-accessibility-test.py --dist /tmp/ade-door-dist --evidence /tmp/ade-door-accessibility
python3 project/ade/door-workflow-recovery-test.py --dist /tmp/ade-door-dist --evidence /tmp/ade-door-recovery
```

Both scripts accept `--chromium` for an explicitly supplied executable. Browser evidence is retained by the scoped CI job. The local replays (2 tests), strict targeted browser TypeScript, production build, repository integrity, workflow-shape validation and the affected control tests passed. The first broader control run exposed the node's incorrect grouping in the compiler-codification shard; moving the interaction packet to its existing house-delivery owner resolved those assertions without changing tests. Full repository TypeScript was terminated with exit 137 by the execution environment; full canonical health remains an exact-head CI requirement before merge, not a claimed local pass.

The owner-only preview is [available here](https://ovids-house-door-staging-20261206.elegantdoor32.chatgpt.site/architecture/door.html). The final preview static tree includes only this entry and its five required assets. It excludes the generic and backend-driven engineering HTML entries and their unused assets. No owner draft is bundled. Private preview delivery is not public GitHub Pages launch. The packet is retained as started for scoped PR review; its lease is released as handoff after the pushed candidate is verified.

## Launch holds

- No public launch is authorised by this sprint.
- The candidate section cannot reflect the proposed opening without upstream vertical source integration.
- Bath fit, swing collision, stairs, structural, service and installed-assembly checks are not supplied by the admitted nominal-plan edit.
- Owner scope update (8 December 2026): the acceptance target for this staged Family Bath workflow is Chrome. Verify the exact static artefact in Chrome: visible keyboard focus, an admitted plan edit, a rejected edit that preserves the kept draft, and recovery and file round-trip. Phone-size emulation is responsive evidence only; no Safari, VoiceOver or physical-device support is claimed.
- Keeping or importing a draft still requires a browser Web Lock and an unchanged saved checkpoint. If safe saving is unavailable, Keep is disabled and Import cannot overwrite the kept draft; a valid reviewed proposal can still be downloaded without altering that draft or its Undo history.
- One staged door workflow does not support arbitrary layout edits or establish a browser runtime port.
