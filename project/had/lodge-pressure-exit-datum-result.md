# Lodge pressure exit: fix the datum before drawing the route

**Decision: Reject borrowing the Plant dock grade. Keep the actual Lodge exit on hold.** This is an unselected pre-site comparison at `54bf6bc13fa384d015af884000acf9031a216392`. It does not replace the [owning inlet resolution](inlet-resolution.md), select the pressure exit, admit a route, change either Plant cut or approve a site's burial or release detail.

The [retained Lodge comparison](boundary-service-lodge-options-result.md) provides a 600 × 600 mm clear chamber trial and an independent 12 m buried-route benchmark. It does not provide a chamber-to-house transform or a pressure exit. The [preserved Lodge handoff](https://github.com/adamnoden/architecture/issues/1477#issuecomment-7654189696) supplies one unselected candidate point, X17700/Y3975/Z−1100 in house coordinates. The occupied-to-house Z offset is +530 mm, so that same point is Z−1630 in occupied coordinates. The independent Plant cut remains at X12130/Y3975/Z+1000 occupied. The X projection between faces is 5570 mm, not a pipe length. The Lodge candidate also lies 3470 mm east of X14230, the retained dock end.

| Declared comparison | Grade and axis, same Z datum | Outcome |
| --- | --- | --- |
| Actual Lodge placement | Grade and transform not authored | Hold |
| Borrow dock grade at its own X14230 comparison | Occupied grade −1800, Lodge axis −1630 | Axis 170 mm above grade; Ø32 comparison crown 186 mm above grade. Reject transfer of grade. |
| Same comparison in house datum | House grade −1270, Lodge axis −1100 | Same 186 mm negative cover. |
| Synthetic equality and 1 mm adverse | Occupied grade −714 / −715 and axis −1630 | 900 / 899 mm cover against the 900 mm comparison only. Neither is a site level. |

A source-owned continuation needs the two actual chamber faces, the local ground profile, distinct provider isolation and private B0 interfaces, exact outlet axis and independently supported first removable part. The current deck grade ends at its own local comparison. Do not extend it into a site plan, use its downstream safety-drain datum as the incoming exit, or credit the generic crown/diameter for a selected assembly. Existing absolute clearances and parts from alternative retained studies stay in their original frame.

The [versioned study](studies/lodge-pressure-exit-datum-study.json) leaves the missing source join null. Its own negative regression checks the bound exact source blobs, rejects a one-byte source edit and mixed datum, checks frame invariance and withdraws the nominal cover comparison after a 1 mm loss. Run:

```sh
node --test project/had/studies/lodge-pressure-exit-datum-study.test.mjs
```

The archived incoming-route patch remains separate, and no article, pressure rating, frost or site level, removal task or installation is accepted.
