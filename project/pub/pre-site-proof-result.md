# Private pre-site book proof

The `PUB-PRESITE-PROOF` packet adds a separately invoked, source-bound private manuscript proof. The standard Working Edition, Primer, public website, plate authority, and all print and construction gates remain unchanged. This is a standalone digital book proof, not the joined pre-site edition or approval to distribute, print or build it.

## Production boundary

The private A4 and B5 readers were freshly built on 5 December 2026 from clean, locally committed source `ca5a081e79d59a12fd5c0abbe13442c87c22e7b6` (tree `c5476c42c14f4d24cb8be31fa897ff6393efc085`, parent `7a745eb2fc2cf3ffcd202025761b237a89351b89`). Both PDFs print that full revision and date. This later evidence and projections are not the source revision printed in the PDFs; they do not change the proved recipe or its inputs.

The proof binds 42 ordered entries, 47 manuscript, adapter and overlay inputs, 24 recipe files and seven current nominal publication assets. Recipe SHA-256 `060866d77601e443bd2ab74ee34e58f27a13dbb597fd4b9811460377a2b4a55e`. The coda keeps nominal Rev02 drawings, occupied HAD geometry and the Crafted Study comparison separate. The missing nominal stair aperture and the 600 mm correspondence difference remain explicit, not a technical selection.

## Exact reader evidence

| Normalized reader filename | Pages | Printed and linked coda | SHA-256 |
| --- | ---: | ---: | --- |
| `Ovids-House-Pre-site-Reader-Proof-A4.pdf` | 264 | 149 | `c94cc7f9111ff5efcf10401dd98d53419aef45e7c660ae67f9e2865e184f2d00` |
| `Ovids-House-Pre-site-Reader-Proof.pdf` | 314 | 173 | `b672ec778284a9027bf3e49322b35de549450492374822996770e0a1d4de8e5a` |

Native paired production, normalization, actual reader filenames and packaged readback passed. Independent inspection of the sealed ten-member archive checked both real p2 imprints, both coda bookmarks and all 65 printed contents destinations in each reader. Neither reader produced PDF parser warnings. The independently re-read sealed archive is retained privately: SHA-256 `e999dfb5adcb4402ed83e5b876256c1ee95ecb9a4e782bdb6e8927047230bed9`. Its native build/source receipt SHA-256 is `40c0079da040e6e4c00c7b99669aa35b490b969bbc7da6e31d0663017f17565a`; native verification receipt `a20562dde3ba85ff3c23e72982bde3501e44bf910ab5d0d3be4b18245800ea0d`. No reader artifacts are shipped in this repository or through Pages.

From a clean checkout with locked dependencies and the documented Chromium/PDF tools:

```sh
node --import tsx publication/scripts/build-pre-site-proof.ts
node --import tsx publication/scripts/verify-typography.ts --pre-site
```

A different source revision produces a different imprint and needs fresh evidence. The verifier rejects legitimate older PDFs presented as new readers: it binds the reader filenames and normalized hashes, the complete date and one full exact revision. Historical semantic comparison is not this production proof. The joined pre-site edition remains separate and requires its own review; this does not authorize print, physical work or external distribution.
