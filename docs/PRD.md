# Akha Hymns: MVP requirements

## Android experience
- Home: search input, browse in hymn-number order, show unambiguous hymn number and title for each result.
- Search: exact number first, then title, then lyrics; case-insensitive matching. Exact Akha spelling is always displayed. If a relaxed accent search is offered, use it as a fallback, not a replacement for exact text.
- Reader: title, number, ordered verses and chorus with preserved line breaks, adjustable text size, readable high contrast, and natural Android Back to the prior results.
- Empty/no-result: distinguish no hymn data from an unmatched search. No external accounts or permissions for reading a bundled catalog.

## Content contract
A versioned catalog holds edition metadata and uniquely identified songs with number, title, ordered blocks, and source page references. A local intake report flags duplicate numbers, missing titles/verses, and uncertain text. Compare samples from the start, middle, and end with the PDF and review every flagged song. Confirm number, accents, and verse breaks before a populated release.

## Release checks
Run importer and search tests with synthetic fixtures. On Android, install a signed APK, open in airplane mode, search by number/title/lyric, verify diacritics and stanza formatting against the source, and test large text and Back. Record build environment, version, device or emulator tested, APK SHA-256, and gaps. Verify the public master branch from a clean checkout and confirm no PDF, catalog, or secrets are tracked.
