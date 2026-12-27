# Native lighting geometry qualification

On 27 December 2026 we qualified one local change to the Study cable comparison. Within a single call, the second path’s 32-segment bounding boxes are assembled once when both paths are ordinary dense arrays of finite numeric triples. The first path still determines traversal order. Empty first paths stop before reading the second. Proxies, getters and nonstandard paths retain per-block reads. Nothing is retained between calls. The segment calculation, pruning comparison and authored geometry are unchanged.

## Measured boundary

The [paired runs](https://github.com/adamnoden/architecture/issues/1903#issuecomment-8119405084) used Node 24.24.0, separate clean locked installations and the unchanged six tests in current-design-first-lighting-lining-integration.test.ts. Baseline fce06b5ee4522d556b468026ed78125b9e601ba9 and private target input b1cc37e327cda7171c6ac160032efb5066dcfd66 ran serially on one host. The latter was a partial measurement point requiring further saved-source migration before integration.

| Order | Baseline seconds | Candidate seconds | Reduction |
| --- | ---: | ---: | ---: |
| A then B | 1254.610 | 932.739 | 25.66% |
| B then A | 1384.294 | 942.812 | 31.89% |
| Mean | 1319.452 | 937.775 | 28.93% |

All 24 cases passed with zero skips. The external timing reader matched the actual piped SPEC output, with exact names, order and counts. The original independent [cold CLI comparison](https://github.com/adamnoden/architecture/issues/1903#issuecomment-8119777086) admitted all ten pairs. The only differences allowed were authenticated document identity, plan discipline bindings and the recomputed plan result digest. All remaining serialized data matched. [Independent review](https://github.com/adamnoden/architecture/issues/1903#issuecomment-8120014499) covered the raw records. These measurements apply only to that local target. End-to-end CI duration remains unqualified.

## Source and downstream proof

The compiler regenerated bindings on the original designs. All eight saved documents retained their authored defaults and stages. Only the cable implementation and IAS Study lighting family changed in each binding map. The source audit returned zero findings across 20 families. The historical stair fixture remains stale and the temporary comparison checks both exact transitions. The original cable suite plus two boundary and observable-read controls passed 5/5.

At 3e0235e3cabd926a3530854b969c20dfe2b808bd the saved-source preflight passed. Six fresh ordinary CLI bundles reproduced all six Plant and nine rim outputs byte-for-byte, including the failed short deck and withheld receiving route. The lighting producer regenerated nine outputs with only two method hash changes. Whole-cut and lining retained the adverse results and all four lining SVGs. The nominal room comparison changed its Study binding. Low and direct station producers now pin the actual regenerated predecessors d16263e685965c9b411f0af5759a103270b4a10b and c1cad599457df9c06cf35b4515663b9978d60afa respectively. Their calculations and acceptance fields are unchanged. Earlier candidate records describe their historical inputs.

The [same-host Study replay](https://github.com/adamnoden/architecture/issues/1903#issuecomment-8120289059) matched 57 raw streams for 19 serial native commands. Cross-host comparison with the older scheduler archive had refused five streams because runtime and numerical outputs differed. The same-host baseline and candidate used Python 3.12.14 and identical numerical dependencies. The complete bundles differed only in eight provenance leaves. Seven STR receipts changed in nineteen identity leaves and the receiver guard pins the recomputed interface. All 51 focused STR tests passed. SW200 retained +5, +3 and −1 mm, hung access remained held and the window review retained its adverse controls.

At source 9ca607fd1d8a29e8a0588eedf2bfd42c0328249a both Study plate compositions reproduced the original SVGs except for request digest metadata. The locked production verifier, qpdf and Poppler passed 38 B5 pages and 13 plates. The fresh private editor build matched the historical three products and four Bath pins. After a font-cache write invalidated the first dependency guard, a separate guarded Python 3.12.16 and Node 24.24.0 replay passed with identical before and after inventories. The original signed browser capture remained historical. All four roles matched the fresh native comparison and strict verifier. Mixed technical admission remains refused and genuine BFCache restoration remains unverified. The focused room, access and source tests passed 48/48 and typecheck passed.

The [integration record](https://github.com/adamnoden/architecture/issues/1903) tracks protected validation and review. No change to design selection, physical or site acceptance, public admission, scheduler defaults, shadow authority or required checks is implied.
