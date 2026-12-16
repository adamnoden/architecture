# Print Edition

An independent illustrated reading edition, composed as sixteen B5 pages.
House and room organisation lead to a selected window-renewal relationship:
what remains, what is renewed, and what the design still has to provide.
The separate Technical Edition retains the technical apparatus and the Primer
remains unchanged.

```sh
npm run publication:build:print-edition
node --import tsx --test publication/print-edition.test.ts
```

The normal build prepares the proof and renders it with Vivliostyle. To use an
already installed browser, run preparation and then:

```sh
npm run publication:prepare:print-edition
npx vivliostyle build -c publication/print-edition/vivliostyle.config.js --executable-browser /absolute/path/to/chrome
```

Preparation retains the original drawings. Print-only typography, ink and label
omissions preserve geometry and graphical scale bars. The ground and first
plans face each other at the same size. Two compositions from the selected
opening-family schematic replace the detailed, unadmitted handling candidate;
they do not depict or prove a carrying route. The unselected Study comparisons
are excluded. Source identities, parent and composed artwork digests, viewports,
assembly authority, manuscript and stylesheet are recorded in the proof receipt.

The house is an unbuilt design study. Nominal roof, floor and foundation lines
are not selected construction. The opening schematic records an architectural
relationship, with support, handling and weather reinstatement still to be
resolved. Artwork at editorial size is not a scale drawing; graphical scales
remain useful. The assembly schematic is unscaled.

The output, `publication/.proof/print-edition/ovids-house-print-edition.pdf`,
stays private and does not enter Pages or ordinary publication artifacts.
Inspect the actual-size reading proof before owner acceptance. This is neither
a construction release nor printer imposition or a print order.
