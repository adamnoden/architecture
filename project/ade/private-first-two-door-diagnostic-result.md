# Two doors on the archived FIRST plan

This is a private loopback diagnostic for the coordinated +3675 study. It changes
only an in-memory draft. Keep the original study and GROUND unchanged. No saved
engineering receipts, fitted route, fire, structural, construction or publication
approval follows from this drawing.

## Reproduce from a trusted review

Use a clean Linux x64 checkout and locked npm ci dependencies. The service
requires the reviewed Node 24.24.0 binary, Git, unzip and package bytes. Check
the launcher digest against the independent review before execution. Do not
replace pins to accommodate a different host. Use a disposable directory outside
the repository. Reuse a clean detached source checkout if available.

```sh
set -eu
P="$PWD/project/ade/private-study/first-two-door"
D=$(mktemp -d)
git worktree add --detach "$D/source" eb57de04e90b4d1fa701b9923ea72b706031710a
mkdir -p "$D/deps/@esbuild"
for f in tsx @esbuild/linux-x64 esbuild typescript
do cp -rL "node_modules/$f" "$D/deps/$f"
done
f=project/had/studies/architectural-datum-comparison/evidence/coordinated-3675/Ovids-House-RC3675-coordinated-source.zip
gh api "repos/adamnoden/architecture/contents/$f?ref=0c81442347c3e99bf46e1fd2cd881ace5ee92ebd" --jq .content | base64 -d > "$D/study.zip"
trusted=3bbd9a6c2e43c94ed718840767d37e196e10e8be57e32d760f7d8dd5ccf92926
printf '%s  %s\n' "$trusted" "$P/launch.mjs" | sha256sum -c -
env -i PATH=/usr/bin:/bin "$(command -v node)" --no-global-search-paths "$P/launch.mjs" "$trusted" "$D/source" "$D/deps" "$D/study.zip"
```

The historical object must be available from the original repository. Archive
SHA256 is d8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4.
The launcher checks the archive, raw snapshot, 48 source identities plus the room
method, the shell, renderers, compiler and local package closure before service
imports. It stages only allowlisted inputs and revokes the session on detected
drift. Restart from verified inputs after revocation. This assumes a trusted OS,
system libraries and operator. It cannot defend against a hostile local account.
Open only the emitted loopback address. Stop with Ctrl-C and remove the disposable
worktree with git worktree remove after use.

## Local checks

Run from the repository with P as above and ORIGIN set to the printed address.

```sh
node --import tsx --test "$P/request.test.ts"
node "$P/verify.mjs" "$ORIGIN"
```

All 160,200 allowed integer combinations passed the request parser. The six
native evaluations at the bounded edits and exact undo matched the reviewed
reports apart from request identity and timing. Each compares seven doors with
28 located rectangles. Five unlocated items remain on hold. The 650 mm square
uses a centre barrier. At Bed 4 centres 3782 and 3783 the projected support
intersection changes from zero to 97 square mm at a different elevation. Keep
this on hold. At Principal width 975, centre 8537 and Bed 4 centre 3951 the
three approach misses coexist with zero solid MAT hits.

Chromium 154 at 320, 375 and 1240 CSS pixels exercised both orders, incomplete
edits through width changes, invalid aliases, rapid replacement, undo and redo
(browser-check.mjs). The geometry sweep covered 801 Bed 4 positions. The
history-check.mjs harness needs a disposable dependency copy for its change
and restore callback. Back navigation, pending work and drift withdrew stale
results. All three no-store returns reloaded. Persisted restoration is unproved.
Run verify-site.mjs with the local assembled Pages directory as its argument
to check for private bytes and markers. Public control graph labels are expected.
