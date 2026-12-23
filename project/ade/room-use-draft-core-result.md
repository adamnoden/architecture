# Study room-use draft persistence (native core only)

Recovered the pure draft core and its adjacent seven tests unchanged from static review #1789 at `fda670ed47e294da8ea867d44df5e65084cbd9ef`. The only production import is the already-landed source-bound `compiler/reference-house/room-use/intent.ts`. No new schema authority, dependencies or runtime wiring were added. The core works against a caller-supplied getItem/setItem store. A browser caller must serialize changes under the same-origin Web Lock; its expected raw checkpoint comparison is not a substitute for that lock.

Run `node --import tsx --test project/ade/room-use-draft.test.ts` from the repository root. The seven direct tests cover strict portable intent and duplicate rejection, history restore/undo/redo/reset, stale and ABA checkpoint rejection, legacy read/migration and storage failure. The historical #1789 artifact and independently verified private Chrome replay remain distinct browser evidence; this extraction neither imports nor activates the browser editor.

No public Study route, entry, admission, assets/pins, workflow, associated lifecycle transition or VERIFY acceptance is part of this core. The independent rollback operator requirement remains on public admission.

## Private lock adapter replay • 23 December 2026

The adapter snapshots the reviewed action before asking for the Web Lock.
The caller can edit its own object while waiting. Previously the queued Keep
could consequently write Study instead of reading, or turn into Reset, even
when both the review predicate and raw comparison passed. The lock still
guards the live review, exact checkpoint comparison and write.

Run from the root with locked dependencies and a disposable Chrome for Testing
environment. The private harness uses the repository's container launch flags,
an intercepted loopback origin and a fresh browser profile.

```sh
node --import tsx --test project/ade/room-use-draft{,-lock}.test.ts
PUPPETEER_EXECUTABLE_PATH=/path/to/chrome node --import tsx project/ade/room-use-draft-replay.mjs
```

Chrome for Testing 152.0.7977.75 matched both freshly compiled native receipts
byte for byte on design basis 4d849e24. Room-use revision
`6f79a16e2adcff6e72ad36cdda721a9bd33759e3b0570fd8ae13f1bdcf52b2de`,
SHA-256 of the JSON array of Study then reading evidence
`1d532cfcef7919cec9c86a276598488f0490c7e674d470a03f9f246c43688bc6`.
Two tabs queued behind a held lock. Only the original Keep persisted. Reload,
Undo, Redo, stale Reset after an ABA change, file download and reimport after
Reset, and corrupt checkpoint recovery all passed. The stale-file control
re-encodes the historical revision recorded in the workflow result. It does
not claim an archived file. This developer replay leaves DRAFT acceptance,
independent review, UI wiring and deployed verification open.
