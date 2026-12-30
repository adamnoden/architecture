# Focused local developer feedback

After a locked install, run this from the repository root with staged or unstaged edits.

```sh
node scripts/dev-feedback.mjs --base HEAD
```

Use a freshly fetched `origin/main` instead of `HEAD` to include committed branch work. Add `--plan` to see the selection without running children, `--native-focus` to include the supported native cases, or `--test-file compiler/core/identity.test.ts` to request an explicit test. Use an external temporary directory and no ambient Node loader overrides. On Linux, use an init that reaps orphaned processes.

| Exit | Meaning |
| --- | --- |
| 0 | Focused local observations passed. Every required protected job is still pending. |
| 1 | A test or subprocess failed, including unconfirmed process group cleanup. |
| 2 | Informational or incomplete. Check the listed paths, drift, deferred roles and binding findings. An empty change set is incomplete. |

The quick and native modes budget 60 and 180 seconds respectively across roles with bounded cleanup. The command checks selected source and runtime observations at endpoints. Edits restored between observations can escape detection. The checks cannot establish immutable inputs, complete read coverage, cache isolation, authenticated provenance or containment of descendants that leave their group. No result authorizes publication, engineering acceptance or skipping tests.

## Evidence

[Registration #1945](https://github.com/adamnoden/architecture/pull/1945) changed only the registry and projections. The [private trial](https://github.com/adamnoden/architecture/pull/1945#issuecomment-8236905134) used its parent cf22e5c3456634b85ef865398f97122e0b12ad77 plus the two candidate files. The V3.1 command SHA-256 is `148e81a618c6adb46f41e59d0381a8b1dcb26bdf0048d54968619a17053ded5c` and the typed test SHA-256 is `49d1972796b173a34b847ad1219f5e945544fe7e69548c6bd42e88dd1d8119b3`. On the registration merge 4bd85f82941031baaacc707c6bddff416b146231 the same command passed its self-test and all ten fixtures passed with `node --import tsx --test project/control/dev-feedback.test.ts`.

On Node 24.24.0 with TSX 4.23.15, a symlinked dependency root was refused. With a physical root, the host left an ordinary child group visible after four passing identity assertions and the command withheld success. With an external Linux subreaper, comments in the identity, room-use lock and binding preflight tests selected 16 passing assertions in 13.000 seconds. A floor-section test edit deferred by default selected one passing native assertion in 29.913 seconds with native focus. An unknown path kept exit 2 despite four explicit identity passes. Reversing the string comparator in a disposable clone exposed eight stale documents and two failing assertions in 5.058 seconds, exit 1. These are local observations under supervision. Hosted validation and its timing remain independent.
