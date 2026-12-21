# Akha Hymns 1.1 design

The product now uses an ink-and-cobalt palette with near-white paper, replacing green. The homepage leads to the real hymnbook and shows an original score, not a demo song. The browser and the signed Android source edition share the same reader markup, stylesheet, and interaction code.

- **Browse:** Search by number or Akha title. Continue reading opens the most recently viewed hymn. Favorites and that shortcut are stored on the device.
- **Read:** The whole-spread view preserves the PDF layout. Left Page and Right Page crop the printed spread to make the original letters larger on a phone, with additional zoom if needed. They do not alter the score or transcribe the words.
- **Scope:** The catalog still contains 302 titles, of which 237 have scores. The 65 entries without PDFs remain labeled Index only.

Browser testing covers the actual built-in collection. The Android package is signed from the same UI on superjar01; physical-device testing is tracked separately from package checks.
