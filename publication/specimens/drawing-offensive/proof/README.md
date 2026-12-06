# Candidate digital proof

This isolated utility exports frozen candidate SVG pages at their explicit physical size. It does not alter the publication compositor, manuscript or drawing register. Python3 with PyMuPDF, Inkscape and Poppler `pdffonts` are required.

```sh
python3 publication/specimens/drawing-offensive/proof/export.py --output /absolute/proof/path /absolute/frozen-page.svg
```

Each SVG must declare width/height in millimetres. Inkscape exports the full page, retaining vectors and embedding installed fonts. The manifest records input/output SHA256 identities, exporter version, exact PDF MediaBox dimensions, extracted type sizes, font resources and physical stroke widths. A type below 6.5pt or text outside the page is reported rather than hidden. Page dimensions differing by more than 0.02mm fail export.

96dpi and 150dpi full-page images preserve known physical magnification. The central 100mm square has a separate 300dpi raster. These are screen proofs; neither physical printing nor real binding is simulated. Verify architectural scale from source-controlled world distances and their measured PDF distances. Text counts and line widths cannot independently establish legibility, source fidelity or quality. Facing pages must be inspected together at their original physical size, with the intended 12mm gutter exclusion checked separately.

The utility verifies the active Source Sans3 Regular/Bold font-file SHA256 against TYP-06C before export and rejects PDF fallback faces. Install the exact bytes resolved by the existing pinned TYP font supplier in fontconfig; do not substitute an installed lookalike. This session recovered matching bytes from an existing local publication font cache. PDF replay uses `replay.py SOURCE.svg REFERENCE.pdf` and compares full-page150dpi raster SHA256, extracted text and MediaBox; this intentionally excludes timestamp/object-number noise. Frozen source bytes are copied beside every new export to prevent concurrent revisions invalidating the evidence identity.
