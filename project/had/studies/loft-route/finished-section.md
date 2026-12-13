# Finished loft section trial

The west return, first-floor handoff and south deck come from nominal Rev 02 on `dab4570a4fcb3f0ee61264817ca733afbabf6642`. Read the [paired A3 plan and sections](finished-section.pdf) or [vector plate](finished-section.svg). The occupied plank control has a separate datum and source revision.

| Finite section case | Worst walking clearance | Disposition |
| --- | ---: | --- |
| Missing | Withheld | Finite section unavailable |
| 50° with 1250 mm eaves rise and offset rough cut | 2024.3 mm | Geometric trial clears. Installed route held. |
| The same finished depth with 900 mm eaves rise | 1674.3 mm | Roof conflicts with the walking requirement |
| Original rough cut with the trial inward projection | −182 mm | The east edge intersects the upper flight envelope |

The adverse point is at X2827.5 / Y4022.5 on the upper east flight. The raised case includes 635.7 mm total normal depth and losses of 10 mm in plan and 20 mm vertically. The weather face and finite solids are modelled inputs. The top header's two trial seats lie within the projected west and court-south wall cores. The proposed inboard midlanding bearing has no proven continuous load path or restraint. The gallery beneath a direct cross-bearer would have at most 1631 mm clear. The two west windows retain their separate guard and sash constraints. Carrying remains unverified for this finished section.

## Reproduction

From the repository root on this archived comparison, run the native stair adapter and finite route check, then generate the paired plate from its exact input. The direct adapter verifies the archived source files before reading the nominal geometry. The source account and installed section remain separate checks.

```sh
node --max-old-space-size=160 --import tsx project/had/studies/loft-route/direct-stage.ts
node --max-old-space-size=160 --import tsx project/had/studies/loft-route/direct-stage.ts --fixture > /tmp/ovids-loft-native-input.json
node --import tsx project/had/studies/loft-route/finished-section-plate.ts /tmp/ovids-loft-finished-section.svg /tmp/ovids-loft-native-input.json
```

The ordinary engineering path and additional tests are available on this branch for later integration. Refresh the shared saved-document bindings together on an agreed compiler head, preserving and comparing dependent receipts as described in [#1748](https://github.com/adamnoden/architecture/pull/1748#issuecomment-7637490681).
