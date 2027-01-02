# Study entry withdrawal experiment

Private UI comparison only. This directory has no Pages assembly or default
editor entry. Study admission remains off (no gate file on this main) and
there are no Study publication pins. The Family Bath build stays separate.

The [previous inverse](https://github.com/adamnoden/architecture/issues/1757#issuecomment-7751552335)
left warm tabs able to save without a request. A new static response cannot
repair copies of that older code. For this prospective test the editor,
worker, review, HTML, stylesheet and private build originate in
[the #1789 candidate](https://github.com/adamnoden/architecture/tree/fda670ed47e294da8ea867d44df5e65084cbd9ef/project/ade/browser-editor).
The current native build supplies the basis. The current shared draft core and
#1847 adapter own the checkpoint and lock. Only a hidden shell and inert
controls precede the entry check. The script and its embedded data can still
be read from cache. This is a use check, never access control for those bytes.

## Decision

Require a same-origin, no-store GET of the exact entry before initialization,
review dispatch and presentation, file effects, Restore and every checkpoint
operation. Under the exclusive lock the check precedes the live review and
raw checkpoint comparison. The eight-second timeout, failure, redirect,
unexpected URL, service-worker controller, wrong response type, missing or
ambiguous marker, different source or different asset references deny the
current operation. A newer action, selection, storage event or page exit
invalidates previous continuations. A restored page stays concealed and
reloads. An idle visible page does not poll.

The stable marker combines a protocol version with the native source
revision. The entry also names the running module and stylesheet. No circular
HTML hash is needed. This assumes trusted same-origin content. A CDN can
still serve the previous valid entry during propagation, and withdrawal
after a valid response can race the local effect. A previously started
download or completed write cannot be recalled. There is no global revocation
deadline or offline editing guarantee. Acceptance of that window, a named
independent rollback operator, independent review, ordinary admission and
deployed VERIFY readback remain outstanding.

## Replay from the repository root

Use a disposable Chrome for Testing environment with the repository's
container launch flags. The two output directories must be fresh and private.
The fixture serves only those local files and an away page on loopback.

```sh
out=$(mktemp -d)
node --import tsx --test project/ade/private-study/entry-protocol.test.ts project/ade/room-use-draft{,-lock}.test.ts
node node_modules/vite/bin/vite.js build --config project/ade/private-study/vite.room-use.config.ts --outDir "$out/artifact"
node node_modules/vite/bin/vite.js build --config project/ade/browser-editor/vite.door-pages.config.ts --outDir "$out/bath"
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node project/ade/private-study/replay.mjs "$out/artifact" "$out/bath"
```

On 23 December 2026 Chrome for Testing 152.0.7977.75 ran the three-file
build on main basis 20c47199, room-use revision
`6f79a16e2adcff6e72ad36cdda721a9bd33759e3b0570fd8ae13f1bdcf52b2de`.
The on state exercised review, Keep, portable download and chooser import,
Undo, Redo and Reset. Changing selection while the response was held under
the lock prevented a write. After withdrawal with max-age 600, a new tab
reused all three files and made one entry probe. Its 404 prevented plan
rendering. A resident Keep failed with unchanged checkpoint bytes. The
history test observed BFCache restoration and a new request. A clean
context got 404. Separate resident controls denied both exports, picker,
file consumption, Restore and all history writes. Wrong protocol, stale
revision, empty response, redirect, disconnect and offline review all failed
closed. All four Family Bath file hashes matched and its actual door edit
survived reload. These observations cover this private build only.

## Private engine harness: room use and joined-wall comparison

The editable path is still the one admitted room-use intent, not a wall
editor or an occupied-house authoring operation. The native build reads the
Georgian snapshot and current saved working-house comparison through
`prepareRoomUseComparison`. Study and Cloak retain their room IDs and nominal
reservations. The browser worker executes `compileRoomUseSchedule` and
`compileRoomUseEvidence`; the response is checked against the requested
source revision, intent and recomputed schedule/evidence before it is painted
or allowed to enter the lock-backed local history. The current and proposed
compiler receipts and nominal reservation table expose the actual output.
Reading-room use withdraws the four existing Study-specific comparison
receipts; a kept Study remains a comparison, not an accepted installation.

The separate **Run read-only geometry comparison** action consumes the
registered private CCR joined-wall transaction from [#1868](https://github.com/adamnoden/architecture/pull/1868).
It replays one fixed 100 mm move of `GROUND/cloak-south` against a transient
candidate with three incident walls and both adjacent room reservations.
It runs the ordinary-parser rejection and the adverse aperture rejection,
derives the seven atomic changes and dependency effects, and renders the
before/after ground plans in the browser using the existing compiler. It
checks the exact scene hashes, transaction receipts and SVG bytes against
native build-time compilation before revealing either drawing. Full native
candidate diagnostics, hosted-opening controls and unchanged upper scene are
separate from the browser's nominal geometry calculation. No geometry
transaction can enter the Study room-use draft, its history or portable file.
The shared compiler, accepted house, public Family Bath editor, website gate
and release pins are not modified.

For a disposable exact private build (from the repository root), use the
fresh directories above and also run these new independent replays. The
cold calculation does not import either the UI or its build adapter. It
compares actual browser receipts and drawings to the direct compiler and
retains outputs only in the explicitly provided private directory. The
worker-race replay reverses delivery of two authentic worker responses,
then separately corrupts the source revision of one genuine response to
check rejection and authentic recovery. Neither test changes existing
protected replays or publishes draft art.

```sh
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node --import tsx project/ade/private-study/engine-proof-replay.mjs "$out/evidence" "$out/artifact"
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node project/ade/private-study/worker-race-replay.mjs "$out/artifact"
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node project/ade/private-study/draft-replay.mjs "$out/artifact"
```

Public joined-wall authoring would require a new independently admitted
source-bound geometry transaction, including persistent snapshot identity,
revision/portability and undo/redo semantics, dependency invalidation and
independent browser acceptance. Fitted, occupied-service, water and
structural applicability must be derived for the changed candidate or remain
withheld. This bounded comparison does not admit that capability, public
Study release, or public verification.

A lighter isolated diagnostic exercises the identical joined-wall browser
module without the occupied Study comparison. It is useful when the native
occupied-model adapter cannot build on the available executor, but is not
proof of the integrated entry, worker or draft lifecycle:

```sh
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node --import tsx project/ade/private-study/joined-wall-browser-replay.mjs "$out/joined-diagnostic"
```

It supplies actual Georgian source to the browser (not a native receipt),
compares the actual browser result to the native candidate, and records both
SVGs, receipt and source/output digests and a diagnostic screenshot. The
integrated build and replays above are still required separately.
