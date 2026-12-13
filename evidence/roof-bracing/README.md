# Roof-bracing proof handoff

The comparison baseline is `fa75345a5be86c81d6322dc514ba5f60d2b7e358`. The seven-file source snapshot is `4372a23dac409ac4774648cc88bc2ac69e896a3a`. These replay helpers belong to the evidence branch. The release source snapshot preserves the legacy solver, coupled arches, rafter service, the three existing receipts and the ordinary `test:str` entry point. The grouped checker is callable directly.

## Independent replay

Use fresh disposable baseline and candidate checkouts. The receipt and stale-source controls modify individual files temporarily and restore exact bytes. Run the scripts against the two specified commits. Set `TOOLS` to this directory and set `RUN` to a writable scratch directory.

```sh
STUDIES=project/str/studies
for proof in roof-route roof-stiffness membrane-reactions; do
  python3 -B "$BASE/$STUDIES/current-house-$proof.py" --check > "$RUN/base-$proof.out"
done
python3 -B "$TOOLS/capture_legacy_cases.py" "$BASE" "$RUN/legacy-cases.json" > "$RUN/legacy-digests.json"
python3 -B "$TOOLS/verify_result.py" "$CANDIDATE" "$RUN/legacy-digests.json"
python3 -B "$TOOLS/verify_batch.py" "$CANDIDATE" "$RUN"
python3 -B "$TOOLS/test_value_guards.py" "$CANDIDATE/$STUDIES/roof_bracing_result.py"
python3 -B "$TOOLS/count_native_calls.py" "$CANDIDATE/$STUDIES/roof_bracing_check.py" > "$RUN/grouped.stdout" 2> "$RUN/grouped.census.json"
python3 -B "$TOOLS/compare_timings.py" "$BASE" "$CANDIDATE" --candidate-script roof_bracing_check.py --cpu 6
```

The baseline uses 28 roof builds and 1,344 signed wind solves. The candidate uses 16 and 768. The grouped check reproduces the serial stdout and each original receipt. Independent corruption of each receipt fails at that receipt with the corresponding serial diagnostic prefix. The unchanged solver also supplied 912 exact per-case comparisons, including 480 custom stiffness cases and 144 one-input perturbations. The exact corrected candidate independently passed the new request-detachment and per-case identity controls.

## Integration

The source audit at the seven-file snapshot reports zero findings. After STR/CCR admission and coordination with the active artifact owners, carry the source diff to fresh main. The staged provenance rebinder expects fresh current main at HEAD and the source changes as an overlay. It validates the preserved solver and receipt bytes before updating method identities. Mint the canonical engineering bindings through the regular compiler. The expected edits on this baseline affect only the STR discipline digest and structural interfaces implementation blob in eight saved documents.

```sh
python3 "$TOOLS/repin.py" sources
node -e 'process.stdout.write(JSON.stringify(require("./project/ccr/studies/working-house-comparison.json").design))' | node --import tsx scripts/compile-current-design.ts --read-engineering - > "$RUN/fresh.json"
python3 "$TOOLS/repin.py" plan-documents --fresh "$RUN/fresh.json" --output "$RUN/documents"
```

Verify rejection of the old and partially refreshed documents and acceptance of the complete refresh in the ordinary compiler before applying the staged edits. The Study, Plant and rainwater owners must coordinate their paths. Regenerate and verify the downstream identity records, leaving numerical evidence and rendered geometry equal. The existing [serial CI maintenance result](https://github.com/adamnoden/architecture/blob/fa75345a5be86c81d6322dc514ba5f60d2b7e358/project/pco/ci-wait-result.md) records the equivalent provenance propagation and draw-output checks. Run protected exact-head CI before publishing either step.

The proof migration and its provenance refresh form one release change. If the exact-head canary supports activation, a separate change can swap only the three adjacent commands in `test:str` for the grouped checker. Restore those three commands to reverse the activation independently.

## Separate rafter trial

The rafter patch is standalone against clean baseline main. It leaves the route, solver and all receipts untouched. Apply with `git apply --check` followed by `git apply` in a separate worktree and run the original `current-house-rafter-service.py --check`. Both paired orders reproduced exact stdout and receipt bytes. Their local CPU saving was 0.23–0.64 seconds.
