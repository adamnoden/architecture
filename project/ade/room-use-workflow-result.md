# Study room-use contract and evidence

**Scope:** ADE-ROOM-USE-CONTRACT, CCR-ROOM-USE and the private ADE-ROOM-USE-DRAFT lifecycle. This is a comparative design edit, not an adopted change of use or a public release.

[Native source and tests](https://github.com/adamnoden/architecture/pull/1809) landed at `92b2ba8697de5db4c4c7680ed4e6c8783b4b6ae3`. The typed edit accepts only the Ground Study, only Study or dry reading room, and only the current revision bound to the actual saved working-house comparison. The accepted plan and the Cloak are identical before and after. The reading-room intent withdraws the Study kit, lighting, lining access and occupied services comparison receipts, with a distinct reason for each. It does not silently carry forward values, move services or approve a reading-room fit-out.

The six native tests cover wrong geometry, wrong room, stale source, extra fields and carried or relabelled evidence. The hosted native candidate passed full repository health on exact head `1fa7b7f8139d736196ecb1e4b9f3f0a8bd0fc584` ([validation](https://github.com/adamnoden/architecture/actions/runs/49505353313)).

The private Google Chrome for Testing 151.0.7922.34 replay uses the immutable browser comparison sources from [#1789](https://github.com/adamnoden/architecture/pull/1789), independently generated native evidence and an authentic prior [#1774](https://github.com/adamnoden/architecture/pull/1774) reading-room export. The 37 checks include the current export round trip and explicit rejection of the stale authentic export after reload, with the kept draft and history unchanged. Native and Chrome receipts match byte for byte: SHA-256 `86527797f4c16e8fe31c1576c45aae8e85762b1102a6fa3378615ddbf473c6a2`, revision `2d0434217eabcdaab9df107981042700072a4a2d9354e661b01f7a81490b89bc`.

## Private draft recovery and portability

ADE-ROOM-USE-DRAFT is complete for the source-bound Study comparison. On 24 December 2026 the nonauthor reviewer dispatched [draft-main, attempt 1](https://github.com/adamnoden/architecture/actions/runs/51617803808/job/159545821600) against [49a95492aee3d51dbb695f52f7cba9cfebb0fca7](https://github.com/adamnoden/architecture/tree/49a95492aee3d51dbb695f52f7cba9cfebb0fca7). The runner independently built the private editor, checked the native revision and verified unchanged products. Verification and cleanup passed at 15:49:15 UTC. No artifacts were uploaded.

The locked core compared native and browser evidence. The editor kept a reading-room draft across reload and transferred the intent through a real download and file chooser into a fresh browser context. Import required review before saving. Stale, malformed, extra-field and escaped duplicate-key files left the checkpoint and history unchanged.

With two tabs queued behind a Web Lock, Undo succeeded and a stale Reset could not overwrite it. Redo returned to the same logical state with a new checkpoint identity. The editor required Restore even after missed notifications and rejected a byte-only change with the same identity. An unreadable checkpoint survived Restore and reload until explicit Reset cleared the history. The neighbouring storage key was preserved.

| Verified input | SHA-256 |
| --- | --- |
| Dependency lock | `f84c7e43144cc1e3d2a5537f9b25143188e9c37dae0b660befc9342dbdb02fa8` |
| Chrome for Testing 155.0.8059.39 | `ed05e73a2cdf875326fcfa438b31c71a6a885a353610731dd52090dfc476f778` |
| Private evidence workflow | `35a0989437404f9887ed655c24f848301fd0e6d687d4853c246e93479973ccb1` |
| Core replay | `dcc33ca8dce23c2c0d11cd48e8c175e88809239448b56fea46c73bf4de8ce606` |
| Editor replay | `90555d5af4eb24c48bdad7019ecf3616a6ccc4adf606f7c99a502e20cf0f4567` |

ADE-ROOM-USE-UI and ADE-ROOM-USE-VERIFY remain open. Public Study admission, delivery to users and deployed verification still require their own gates. The existing public Family Bath edit is unchanged. The private inverse proof is not a substitute for a named independent operator for public rollback.
