# Family Bath door: Pages-layout review candidate

This is the bounded continuation of [the staged Family Bath workflow](door-workflow-result.md), not a public deployment. The candidate packages one edit of the nominal Reference House at the proposed `/architecture/door.html` path. It does not change the accepted house, compiler methods, public Pages job, reading PDF or control lifecycle.

## Review and local drafts

Select Family Bath in the first-floor plan. The form moves its centre along the same host while retaining its width and swing. Review 5900 → 5700 mm for a changed plan, or 3000 mm for a rejected move. Nothing is kept until a separate successful action. The section is expressly unavailable: the nominal source does not give the door's head and sill heights. There is no borrowed section and no claim about room fit, services, structure or installed assemblies.

**Keep in browser draft** retains history on that browser origin. It still requires a Web Lock and exact stored-checkpoint comparison; an unavailable lock, unreadable checkpoint or stale save cannot overwrite another draft. Use **Export kept draft** for the already-kept design. Use **Download reviewed proposal (… mm)** for the displayed, valid review without saving it or creating Undo history. The latter downloads a separate canonical `current-design-draft/1` file; no storage read or write is required merely to download this local review. Neither file is the newest draft from another tab. Opening the file through Import in a capable browser retains the design with a new history, not the original timeline. Storage and history do not carry across origins.

If saving is known unavailable, Keep is disabled and the review explains why beside the download. Numeric changes, cancelling, a rejection, a superseding worker response or selecting an import withdraw stale actions. A queued save and a pending import cannot export the old proposal.

## Artifact and tests

The existing **Prove ADE browser editor** workflow builds and exercises the exact door-only Pages-layout artifact, then retains it under **family-bath-pages-review**. **family-bath-door-workflow** carries screenshots and proof results. These are ordinary Actions artifacts under the repository's visibility, not a private or deployed site. There is no application backend. Only the nominal source is embedded; no owner draft, partition study, engineering transport, engineering editor or source map is bundled.

From a locked repository checkout, build the same artifact:

```sh
node node_modules/vite/bin/vite.js build \
  --config project/ade/browser-editor/vite.door-pages.config.ts \
  --outDir /tmp/family-bath-pages-review/architecture
python project/ade/door-workflow-accessibility-test.py \
  --dist /tmp/family-bath-pages-review/architecture --evidence /tmp/door-accessibility
python project/ade/door-workflow-recovery-test.py --pages-preview \
  --dist /tmp/family-bath-pages-review/architecture --evidence /tmp/door-recovery
```

The recovery proof runs in Chromium and Linux WebKit (pass `--engine webkit` with the Playwright WebKit engine installed). It hosts only the static artifact at `/architecture/`, checks its file allowlist and fails on any request outside the exact static files. Interaction proof exercises desktop keyboard and phone-sized Chromium touch, not physical iPhone use. Proof checks include changed, unchanged and rejected plans; save/reload, Undo/Redo and clean-origin import; detached proposal download with no lock or storage; stale tabs, delayed replies and file reads; and pending-save safety.

## Publish only after real-device review

No deployment or merge is requested by this candidate. An actual macOS Safari and iPhone Safari session, with VoiceOver and real touch/keyboard observation, is still required. Test the exact artifact on an HTTPS or localhost static origin at `/architecture/door.html`. On the actual devices:

1. Navigate and select the door with keyboard and VoiceOver. Verify visible focus and hear that the section is unavailable.
2. Review 5700 mm and compare it with the kept 5900 mm. Try 3000 mm and verify that it does not change the kept draft.
3. If the Web Lock is supported, keep, reload, Undo/Redo, download and reimport. Verify no overwrite in a stale tab. If local saving is unavailable, see the reason by the disabled action, download the reviewed file and verify the kept draft remains unchanged.
4. Open the downloads in the platform's actual file interface, then import the reviewed file in a capable same-version browser. Ensure the two download labels cannot be mistaken, the plan fits the phone, and the next control is reachable after arranging the number field or cancellation.

Record device, OS, Safari version, assistive technology, exact artifact SHA and observed results; Linux WebKit or Chromium is not a substitute. A future authorised launch should assemble only these tested assets into the normal Pages build, recheck against then-current main, and verify the live URL. The server-dependent engineering editor is not part of that launch.
