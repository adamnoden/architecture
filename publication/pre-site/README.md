# Private pre-site reader proof

This explicit profile renders an experimental pre-site reading of Ovid’s House. It is not the default Working Edition, a final resolved-house freeze, an approved print object, a technical issue, an engineering or professional approval, or permission to publish or manufacture.

From the repository root with locked Node dependencies and the publication browser, Poppler and qpdf installed:

```sh
node --import tsx publication/scripts/build-pre-site-proof.ts
```

Select a local supported browser with `PUPPETEER_EXECUTABLE_PATH` as described in the [publication build guidance](../README.md). This command can replace only the generated `publication/.proof/presite/` tree. It stages the proof there, renders normalized A4 and 176 × 250 mm B5 PDFs, and records source hashes, asset identities and finished-PDF verification. The final checked files are `a4/Ovids-House-Pre-site-Reader-Proof-A4.pdf` and `b5/Ovids-House-Pre-site-Reader-Proof.pdf` inside that proof directory. Fresh verification requires the prepared receipt to match the currently checked-out full Git commit and tree, the actual render recipe and the live manuscript inputs. It reopens both normalized reader filenames, checks their actual imprints (full commit and date) and matches the exact normalized bytes. Historical proofs may be compared as historical evidence; they cannot pass as fresh. The ordinary Working Edition/Primer manifest, scope crosswalk, preparation workspace, outputs and validation still apply. Run them separately as before. Do not stamp an independent technical, print or construction verdict on this artifact.

The profile retains canonical publication entry order, figures, nominal Part IV plates, typography and retained-pattern basis. It adds two exact source-bound sets of editorial substitutions and a separate Part VI coda. If the original source text drifts or becomes ambiguous, review the substitution against the owning text instead of broadening the match. `profile.ts` and the two revision files are the explicit edition scope; `build.json` records its ordered resolved entries and all source inputs. There is no second copy of the default manuscript or of its crosswalk.

The manuscript intentionally points to a companion occupied-design folio and a separate local Study trial. The nominal book plates do not become occupied drawings. The proof command does not accept, fetch, regenerate or imply agreement with that folio. An actual reader handoff requires the matching separately inspected companion and a source-bound package check, including independent architectural and editorial review. The integrated owner-review edition also waits for the designated Reference House, compiler and editor outputs. Real-site, competent review, physical material/print and construction gates remain separate.
