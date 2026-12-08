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

The required recovery proof runs in Chromium. The earlier reviewed artifact also had Linux WebKit coverage; that is historical compatibility evidence, not a gate for this successor. It hosts only the static artifact at `/architecture/`, checks its file allowlist and fails on any request outside the exact static files. Interaction proof exercises desktop keyboard and phone-sized Chromium touch, not physical iPhone use. Proof checks include changed, unchanged and rejected plans; save/reload, Undo/Redo and clean-origin import; detached proposal download with no lock or storage; stale tabs, delayed replies and file reads; and pending-save safety.

## Chrome stage acceptance (no public launch)

This staged candidate requests no public deployment. The owner set Chrome as the acceptance target on 8 December 2026. Test the exact door-only artefact at `/architecture/door.html` on an HTTPS or loopback static origin. Record the browser version, artefact hashes and actual observations.

1. Find and select the door by keyboard. Verify visible edit focus and the honest section hold. A phone-sized Chrome run checks responsive layout only.
2. At the initial 5900 mm position, review 5700 mm and verify that the nominal first-floor plan changes. The 3000 mm move must reject without altering the kept draft.
3. With safe saving available, Keep, reload, Undo/Redo, export and reimport in a clean Chrome profile. Prove a stale tab cannot overwrite the checkpoint. If the lock or checkpoint is unavailable, Keep is disabled and Import must not change the previously kept draft; detached proposal download still works.
4. Verify in Chrome that the kept and proposal download controls produce distinct canonical JSON files, without uploading data or changing the kept draft on proposal download.

These checks make no Safari, VoiceOver, physical-phone or platform file-app support claim. A separately authorised public release must assemble only the four tested static assets into the ordinary Pages build, revalidate on then-current main, and prove the live Chrome entry. The server-dependent engineering editor is not included.
