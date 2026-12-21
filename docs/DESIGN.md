# Akha Hymns 1.1 design

The product now uses an ink-and-cobalt palette with near-white paper, replacing green. The homepage leads to the real hymnbook and shows an original score, not a demo song. The browser and the signed Android source edition share the same reader markup, stylesheet, and interaction code.

- **Browse:** Search by number or Akha title. Continue reading opens the most recently viewed hymn. Favorites and that shortcut are stored on the device.
- **Read:** The reader clips each original spread to the selected printed hymn. When a hymn continues into the next column, part controls show the remaining lyrics and music. Crops do not alter or transcribe the original score.
- **Scope:** The catalog still contains 302 titles, of which 237 have scores. The 65 entries without PDFs remain labeled Index only.

Browser testing covers the actual built-in collection. The Android package is signed from the same UI on superjar01; physical-device testing is tracked separately from package checks.

## Rebuild the song boundaries

From a local copy of the original PDFs and rendered spreads, run `python scripts/map-hymn-crops.py private/source-pdfs docs/read/score docs/read/hymn-crops.mjs` (PyMuPDF and Pillow). Numbered PDF headings determine order; blank bands separate songs sharing a printed page. The build fails if the headings, coverage, or crop bounds cannot be verified.
