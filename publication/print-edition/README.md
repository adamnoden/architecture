# Print Edition

This is a B5 reading edition, released on Pages only as a labelled public draft. The argument for selective permanence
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
Study spread locates the actual lower bay in the fixed occupied room, then shows
the source-fed guarded no-lift trial as an unselected finish-renewal comparison.
It makes no physical handling or selected-hardware claim. Chapter nine closes
on ordinary occupation; its authority is pinned to Design for Repose. The plan pair retains graphical
scales at a common reduction, but the separately sourced first-floor corridor
development is not a coordinated successor to the earlier ground, exterior and
sections. Its stair opening is withheld; Entrance/Garden are design-relative
reader labels, not geographic bearings. Canonical technical artwork is unchanged. The sections show reservations and provisional
construction, without implying verified structure or installed systems.

Run from the repository root with the publication dependencies and Poppler.

    node --import tsx --test publication/print-edition.test.ts
    npm run publication:build:print-edition
    python3 publication/print-edition/verify.py

Inspect every page at 176 × 250 mm, especially matched spreads, line weights
and captions. The private directory publication/.proof/print-edition contains
the PDF, work/receipt.json and the verified PDF and receipt digests in
verified.json. These remain the isolated reading-proof workspace; do not publish the work,
receipt, verified.json, sources or intermediate files. The owner authorizes only
the final verified rendered PDF in Pages, under `Print Edition · draft`, before
the Technical Edition and Primer. Pages rebuilds it from current sources,
verifies the final bytes and copies only that PDF. No other release, construction
admission or print order is authorized.
