# Print Edition

This is a private B5 reading edition. The argument for selective permanence
comes first. The unbuilt house in chapter eight is one application. The
Technical Edition and Primer retain their own adapters and release paths.

Edit the ordered leaves in opening, argument, closing and notes. A double
hash starts a leaf with a stable name and, on chapter openings, a label and
title separated by vertical bars. A leading equals sign selects one exact
canonical preface paragraph by unique prefix. An at sign introduces a plate
name, alternative text, subject and caption. A triple hash sets a subheading.
Contents and folios follow the actual sequence.

Before refreshing a source lock in sources.json, read the affected chapters
against the changed source. Each line anchor hashes the entire matched line
without its newline. The file hash also protects the surrounding argument.
Review plates.json against the actual sources, viewports, omitted labels and
composed SVG bytes. Keep the renewal pair diagrammatic and unscaled. The
Study pair compares unselected finishes. The plan pair retains graphical
scales at a common reduction. The sections show reservations and provisional
construction, without implying verified structure or installed systems.

Run from the repository root with the publication dependencies and Poppler.

    node --import tsx --test publication/print-edition.test.ts
    npm run publication:build:print-edition
    python3 publication/print-edition/verify.py

Inspect every page at 176 × 250 mm, especially matched spreads, line weights
and captions. The private directory publication/.proof/print-edition contains
the PDF, work/receipt.json and the verified PDF and receipt digests in
verified.json. These are reading proofs only. Do not put them in Pages,
public artifacts or a print order.
