# Inverse-only release decision

Exact candidate: fda670ed47e294da8ea867d44df5e65084cbd9ef. Read-only source inspection; tracked Study admission stays false. No changes to the candidate or #1816.

**No inverse-only change within the current static Pages publication boundary can guarantee immediate removal from already cached or resident contexts.** Fresh output withdrawal is proven; runtime revocation is not supported by this candidate.

Source ownership:

- `.github/workflows/docs-pages.yml`: build assembles the editors, uploads `.vitepress/dist`, and deploys that static artifact with `actions/deploy-pages@v5`.
- `scripts/assemble-study-room-use-pages.py:135`: `assemble` checks admission; false returns without staging Study assets. It does not contact browser contexts or clear their caches.
- `project/ade/browser-editor/room-use-editor.ts:402`: `changeDraft` checks local capability, current evidence, version and Web Lock; then calls local persistence at line 427. There is no admission/revocation network dependency at review/save time.
- `project/ade/browser-editor/room-use-draft.ts`: writes only `ovid-room-use-draft/1`. Family Bath uses the distinct `ovid-family-bath-door-session/1` namespace. A cache change does not require clearing either stored draft.

Actual HTTP-cache proof from the independent break lane (`break-evidence/http-cache-break.json`): `public,max-age=600` plus ETag allows a warm normal reader and new Study tab to open and save after inverse with zero requests to the inverse server. Fresh profile and reload reach 404.

Additional negative fixture (`inverse-only-countermeasure.py`, fresh Chromium 158.0.8127.0): the inverse server returns a Study-withdrawn tombstone plus `no-store,no-cache,max-age=0` and cache-only `Clear-Site-Data` response headers. These exceed what the existing static artifact defines, but even this stronger response is unseen by a warm cached new tab: zero inverse requests, old Study still opens and saves. A fresh profile receives the tombstone. Resident code remains usable. Storage clearing was neither attempted nor needed.

No countermeasure is proposed for shipping. This fixture only falsifies the idea that a replacement document or new response cache policy retroactively reaches contexts that make no request.

To prevent a subsequent review/save after revocation, a future admitted runtime would need to consult fresh revocation state at that boundary and fail closed. That changes the candidate and requires new native/asset, Chrome, inverse, saved-state and cold-handoff proofs. It still cannot promise instantaneous visual removal from suspended or offline tabs. The present inverse proves removal from fresh publication output and from contexts that perform the verified reload/network refresh.
