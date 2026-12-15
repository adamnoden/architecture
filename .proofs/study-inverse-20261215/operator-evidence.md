# Study inverse: independent operator evidence

Decision: **independent operator not verified from existing evidence**. No access, permissions, standby or external communications were created.

## Positive evidence

- Live GitHub connector `get_user_login` returns `adamnoden` (107278274).
- Live `get_repo_collaborator_permission(adamnoden/architecture, adamnoden)` returns `admin`.
- [PR #1719](https://github.com/adamnoden/architecture/pull/1719) was merged by `adamnoden` on 2026-12-09 at `030f655379e10f7a9ee92f74330af6246a1dcb45`.
- [Ordinary Pages run 48213694242](https://github.com/adamnoden/architecture/actions/runs/48213694242) has that exact head, event `push`, actor and triggering actor `adamnoden`, conclusion `success`.
- The `docs-pages.yml` workflow (376256124) currently reports state `active`. The candidate source uses normal main pushes; no manual dispatch is needed for that route.

These establish the owner's account permission and an actual successful normal publishing precedent. They do not establish a separately attributable standby's present ability or availability.

## Independent standby gate

- At candidate `fda670ed47e294da8ea867d44df5e65084cbd9ef`, `project/ade/room-use-workflow-result.md:13` requires a confirmed rollback standby, separately from exact-source evidence and the private inverse.
- [#1774 comment 7670552816](https://github.com/adamnoden/architecture/pull/1774#issuecomment-7670552816) specifically distinguishes Adam's operating precedent from the standby's still-unproved availability.
- [#1789 comment 7675674564](https://github.com/adamnoden/architecture/pull/1789#issuecomment-7675674564), 13 December 16:10 UTC, records private rollback success but explicitly retains an attributable independent standby able to disable and redeploy as a hold. It says the rehearsal does not supply that standby.
- Read all six #1789 comments, all six #1774 comments, all 102 #1757 comments available at the investigation snapshot (including current mission start), and searched repository issues for rollback standby / independent operator / attributable. No later attributable standby confirmation was found. Searches do not prove that no other capable person exists; they establish that this mission cannot mark the operator gate verified from these records.

## Exact missing evidence

An existing, attributable operator other than the inverse author with evidenced repository publishing permission, ability to execute the pinned inverse through ordinary protected main-push Pages, and confirmation they can act independently. A worker using the same owner connector, a separate review, a green job, or this private test is insufficient to infer that operator. This lane neither nominates a person nor requests new permissions.

Next owner: release commander records this exact unresolved gate on #1757. Study admission remains off. No tests or release actions were performed in this read-only lane; the API/source evidence above is the result.
