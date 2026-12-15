# Study room-use contract and evidence

**Scope:** ADE-ROOM-USE-CONTRACT and CCR-ROOM-USE only. This is a comparative design edit, not an adopted change of use or a public release.

[Native source and tests](https://github.com/adamnoden/architecture/pull/1809) landed at `92b2ba8697de5db4c4c7680ed4e6c8783b4b6ae3`. The typed edit accepts only the Ground Study, only Study or dry reading room, and only the current revision bound to the actual saved working-house comparison. The accepted plan and the Cloak are identical before and after. The reading-room intent withdraws the Study kit, lighting, lining access and occupied services comparison receipts, with a distinct reason for each. It does not silently carry forward values, move services or approve a reading-room fit-out.

The six native tests cover wrong geometry, wrong room, stale source, extra fields and carried or relabelled evidence. The hosted native candidate passed full repository health on exact head `1fa7b7f8139d736196ecb1e4b9f3f0a8bd0fc584` ([validation](https://github.com/adamnoden/architecture/actions/runs/49505353313)).

The private Google Chrome for Testing 151.0.7922.34 replay uses the immutable browser comparison sources from [#1789](https://github.com/adamnoden/architecture/pull/1789), independently generated native evidence and an authentic prior [#1774](https://github.com/adamnoden/architecture/pull/1774) reading-room export. The 37 checks include the current export round trip and explicit rejection of the stale authentic export after reload, with the kept draft and history unchanged. Native and Chrome receipts match byte for byte: SHA-256 `86527797f4c16e8fe31c1576c45aae8e85762b1102a6fa3378615ddbf473c6a2`, revision `2d0434217eabcdaab9df107981042700072a4a2d9354e661b01f7a81490b89bc`.

The public Study admission, deployed verification and user draft delivery remain separate, open work. The existing public Family Bath edit is unchanged. The private inverse proof is not a substitute for a named independent operator for public rollback.
