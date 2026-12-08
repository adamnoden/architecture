# Historical compiler model: earlier drawings {#generated-compiler-inspection}

These drawings show an **earlier compiler model**, not the current 12 m square courtyard house. For the current house, use the [drawings gallery](../../drawings.md) and its [design basis](../current-house-basis.md).

The plans, section and registers below come from one run of the earlier model. They are kept so that changes to the compiler can be tested against the same house. A `PASS` records agreement within the checks that ran. It does not establish structural performance, building physics, compliance or product suitability.

## Architectural plan and section

The plan and section set is north-up, cross-registered by section `A–A`, and uses one uncertainty language. Human room names lead; semantic IDs remain available for forensic checking. Known relationships whose exact geometry is absent are shown as unresolved obligations rather than plausible invented openings.

### Earlier ground-floor plan {#ground-floor}

![Earlier house model: ground-floor semantic inspection plan](./ground-floor-plan.svg)

[Open the raw ground-floor SVG](./ground-floor-plan.svg)

### Earlier first-floor plan {#first-floor}

![Earlier house model: first-floor semantic inspection plan](./first-floor-plan.svg)

[Open the raw first-floor SVG](./first-floor-plan.svg)

### Earlier section A–A {#principal-section-a–a}

![Earlier house model: principal semantic inspection section](./principal-section.svg)

[Open the raw principal-section SVG](./principal-section.svg)

## Structural topology

The structural view uses the same north-up projection as the plans. Span symbols are deliberately undirected because the compiler owns a span **axis**, not a one-way load vector. Stair and service interruptions are shown at their owned precision; exact trimming geometry is not manufactured.

![Earlier house model: first-floor structural topology inspection](./first-floor-structure.svg)

[Open the raw structural SVG](./first-floor-structure.svg)

## Semantic reports

Service and boundary topology are principally registers rather than drawings, so they are emitted as searchable, selectable and reflowable documents rather than fixed SVG canvases.

- [Service topology register](./service-register.md)
- [Envelope / boundary topology register](./boundary-register.md)

A graphical service or boundary companion should exist only where spatial form answers a question that the registers cannot answer efficiently. There is no requirement for every compiler domain to produce a picture.

## Machine identity

The [generated output manifest](./output-manifest.json) records the canonical compile fingerprint, renderer version and SHA-256 identity of each output. `npm run outputs:check` regenerates the family in memory and refuses stale committed outputs. The compile stamp identifies a bounded source/method/result summary, not every runtime route or the output bytes. Equal compile stamps can accompany different reports; the separate content hashes and regeneration check establish output equality. Neither layer establishes current-house applicability or physical adequacy.

## Reading the uncertainty language

- **solid** — controlled / represented geometry;
- **long dash** — provisional represented geometry;
- **short dash** — approximate geometry;
- **nested extents** — numeric range rather than a chosen midpoint;
- **dotted host / candidate edge** — relationship known, exact geometry unresolved;
- **REVIEW banner** — projection is inspectable but the compile carries unresolved diagnostics.

No wall faces, exact internal door positions, finished stair construction, structural member sizes, exact MEP routing or technical performance are added merely to make the output look more conventionally architectural.
