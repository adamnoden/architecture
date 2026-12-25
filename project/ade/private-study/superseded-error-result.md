# Private Study: reject the obsolete error, not the live one

Stacked comparison only, based on exact #1873 head `0f26d2d753a75d87efc4061dcc23e3fad5635d13`. Do not modify that PR while protected run 51778504970 is in flight. No public admission, verification, release pins, Family Bath, compiler, protected tests or workflow changes.

The private editor already rejects a completed result if its entry ticket is no longer current. An older rejection took a different path: a successful kept-draft export or cancelled file chooser calls `begin()`, superseding the ticket without changing the room-use version. The old catch then displayed its error. Real worker rejection was reproduced in Chrome by corrupting only the outgoing source revision and delaying that worker's authentic error response. The kept checkpoint, actual current receipt, and blank proposal were unchanged.

The isolated repair adds the same live ticket condition to the error path. It clears only a superseded, still-same-version review's exact unchanged busy notice, leaving a newer notice untouched. Live errors still display and a valid subsequent review recovers.

## Reproduce

Build the original exact #1873 and this separate candidate using the unchanged private Vite configuration. Run from repository root, with Chrome for Testing available:
```sh
node project/ade/private-study/superseded-error-replay.mjs /path/to/original old
node project/ade/private-study/superseded-error-replay.mjs /path/to/fixed fixed
```
Both runs use actual worker rejection and real cancelled file chooser. A separate independent browser replay uses the genuine successful kept export as the newer action and verifies exact kept bytes. HeadlessChrome 155.0.8059.39. Fixed artifact HTML SHA256 `a6fa952285ca48ee55dbbf161c8645f26d5a01e6c5b3593c1345073092b2e5b6`, JS `c3cece76c7b3dae77cf52604a75324726a36e6ccf73c9b23c71cc82946da21c8`, unchanged CSS `723157c364f8a3af9c2f4b0c5517fcb7a7e99133e03da05471d0bb97dde68a16`. Original source marker bcb28372270a5e9eabf772fd2704e7a08a37871a8fae055c657ac948e3f04626 remains identical.

Independent old/fixed export replay manifests: `9dd3ecd03a04d2ff9972b10ff62feb6d721dc77f64aecc3f6f237c3ef790093a` / `fd3ddcb94c542b08bc67897529447c4b2132b98d3f74f818a62e2cf596e4416b`. Four original Family Bath pins verified. Unchanged worker-race, lifecycle (including actual Bath save/reload) and draft replays passed; BFCache was not observed. The old protected #1873 candidate remains unaltered; this is not a competing merge.
