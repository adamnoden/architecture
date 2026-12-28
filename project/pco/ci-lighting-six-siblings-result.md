# Scheduling six lighting cases

The ordinary Node runner can now schedule the six first-lighting lining cases independently. Five cases have their own sibling files. The sixth keeps the original path. The unchanged compiler test glob discovers 262 top-level reference-house files, up from 257. No worker count is specified.

## Exact source and local observation

The baseline was [918c8b56](https://github.com/adamnoden/architecture/commit/918c8b56a7bf8bd9dcfc80fd5a9372e930c9aba2). The seven-file input commit was `606e66ec029d1c3eeab7f670296dcc4afc40208b`. The first 805 bytes of each test file repeat the original imports and design setup. Concatenating one header and all six bodies in filename order reconstructs Git blob `9444194700ef85cfb65f84fa52f16f2f532ef78e`. Cases 04 and 05 retain the original blank separators at EOF, accounting for both whitespace diagnostics.

On 28 December 2026, each clean commit ran once on the same four-CPU Linux host with a 16 GiB memory limit, Node 24.19.0, tsx 4.23.15 and Python 3.12.14. Each run had a fresh home and temporary directory. OpenBLAS and OpenMP used one thread each. The command was `node --import tsx --test compiler/reference-house/current-design-first-lighting-lining-integration*.test.ts`. Both runs passed the same six named cases with zero failures, skips, cancellations or TODOs.

| Observation | Original | Six files |
| --- | ---: | ---: |
| UTC start | 17:16:56 | 17:30:58 |
| Elapsed seconds | 802.965 | 406.035 |
| Maximum concurrent test file workers observed | 1 | 3 |
| Peak sampled process-tree RSS, bytes | 1,568,264,192 | 2,847,178,752 |
| Minimum observed available headroom, bytes | 14,604,169,216 | 13,376,991,232 |

The local target finished 396.930 seconds earlier (49.4%). Half-second sampling can miss peaks and summed RSS can count shared pages more than once. Neither run recorded a cgroup OOM event. The original ran first. The runs shared installed dependencies and host caches. This pair cannot establish hosted full-suite memory headroom or overall CI savings.

## Current evidence

The IAS lighting consumer list and its explicit ordered producer command are the only source-account edits. All 20 binding maps and eight admitted document rows matched the baseline. The raw account changed from `90215e0b4bac92823e8d3e5e9a4578cffdd4d85d` to `d35d12f5483ea6f5284f0e2682dd146aceed9105`.

At the clean seven-file input, six ordinary serial-default CLI bundles reproduced all nine [rim outputs](../rwt/studies/failure-replay/proof-receipt.json) and six [Plant outputs](../had/studies/plant-exchange-operation/manifest.json) byte for byte. The short deck still fails. The other decks satisfy necessary screens only. All three Plant cases remain held and whole-route admission remains withheld.

Seven fresh structural write/check pairs changed exactly 19 provenance fields. The collector-loaded control reproduced unchanged. The guide receiver now checks the regenerated loaded-interface digest. The evidence commit is `6e8c455a05b2d7d7c5b99234d18f52a0b82206cc`. All 64 structural, 17 native integration and 16 discovery/source controls passed, as did typecheck.

The [registration and integration record](https://github.com/adamnoden/architecture/issues/1911) tracks review and protected validation. The scope ends at test scheduling and requalification. All existing engineering, site, physical and publication limits remain in force.
