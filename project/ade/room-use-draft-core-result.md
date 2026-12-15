# Study room-use draft persistence (native core only)

Recovered the pure draft core and its adjacent seven tests unchanged from static review #1789 at `fda670ed47e294da8ea867d44df5e65084cbd9ef`. The only production import is the already-landed source-bound `compiler/reference-house/room-use/intent.ts`. No new schema authority, dependencies or runtime wiring were added. The core works against a caller-supplied getItem/setItem store. A browser caller must serialize changes under the same-origin Web Lock; its expected raw checkpoint comparison is not a substitute for that lock.

Run `node --import tsx --test project/ade/room-use-draft.test.ts` from the repository root. The seven direct tests cover strict portable intent and duplicate rejection, history restore/undo/redo/reset, stale and ABA checkpoint rejection, legacy read/migration and storage failure. The historical #1789 artifact and independently verified private Chrome replay remain distinct browser evidence; this extraction neither imports nor activates the browser editor.

No public Study route, entry, admission, assets/pins, workflow, associated lifecycle transition or VERIFY acceptance is part of this core. The independent rollback operator requirement remains on public admission.
