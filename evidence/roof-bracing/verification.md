# Exact candidate verification

The source head is `4372a23dac409ac4774648cc88bc2ac69e896a3a`, compared with `fa75345a5be86c81d6322dc514ba5f60d2b7e358`. The grouped and direct checks passed with identical serial diagnostics and all three original receipts. Each individually corrupted receipt failed at its own check with the expected stdout prefix.

The exact grouped command performed 16 roof builds and 768 signed wind solves, versus 28 and 1,344 in the three ordinary direct commands. The exact 912-row independent replay matched the original displacement, force, corner reaction, moment and floor recovery values. Near-identical spring and stiffness inputs stayed distinct. A 2,500 N injected floor load failed the existing equilibrium assertion before receipt validation. A changed transitive source invalidated the old result.

| Pair order | Ordinary wall (s) | Grouped wall (s) | Ordinary child CPU (s) | Grouped child CPU (s) |
| --- | ---: | ---: | ---: | ---: |
| Grouped first | 42.836 | 34.642 | 42.434 | 33.955 |
| Ordinary first | 45.639 | 33.356 | 45.444 | 33.015 |
| Grouped first | 42.494 | 32.033 | 42.016 | 31.541 |
| Median | 42.836 | 33.356 | 42.434 | 33.015 |

These three pairs used the same pinned CPU, interpreter, receipts and inputs. Median child CPU fell 22.2% in this block. Hosted performance is unmeasured.

The [pending provenance patch](pending-provenance-refresh.patch) contains the eight validated saved-document rebindings, the associated source account pin and the directly derived receipt identities. It dry-applies to the exact source head and the evidence procedures head. The resulting canonical source audit found zero findings. The old and partially rebound working-house document failed ordinary admission, and all eight completed rebinds passed. Stored roof, coupled and rafter receipts, Plant reviews and drawings, and all nine rainwater outputs were verified byte-identical. The IAS producer was killed with exit 137 during regeneration. Native IAS, Plant, RWT and publication output parity and the retained-component witness remain protected release work. The patch records candidate provenance and needs reconciliation with the live owners before adoption.

The separate [registry proposal](proposed-registry-admission.patch) adds one planned/manual STR/CCR packet. The isolated manifest validated with 214 nodes and the proposed node was structurally READY. No live lease or protected CI was started. The existing bootstrap route temporarily stops new automatic claiming, so authorization is required for that route.
