# Akha Hymns

An offline hymn reader, built for Android first. Search by hymn number, title, or a lyric fragment; open the hymn in an adjustable large-print reader. The same web interface can run in a browser and can be reused in a future iOS wrapper. There is no iOS release yet.

- [Proposal](docs/PROPOSAL.md)
- [Product requirements](docs/PRD.md)
- [Content intake and catalog format](docs/CONTENT.md)

This public repository uses fictional samples. It does not contain the supplied hymnbook or its lyrics. You can import a reviewed version 1 JSON catalog from Android Files, or set CATALOG_JSON when building a private APK. The app stores imported content on the device. Do not publish a populated build without redistribution permission.

## Development

Run the tests with **node --test tests/catalog.test.cjs** (Node.js 22; no npm packages). Serve the **web/** directory with a local static server to preview the UI. Android bundles the same assets without Internet permission.

The build script uses Java 21, Android 34 android.jar, Google D8/R8, aapt, zipalign and apksigner. Set JAVA_HOME, ANDROID_JAR, R8_JAR, AAPT, ZIPALIGN and APKSIGNER_JAR for an existing SDK. Run **bash scripts/build-android.sh**. It outputs a signed preview APK in build/. Use a separately managed signing key for production; the preview key stays in the local keys/ directory. APK verification includes signing and package inspection; test installation on an Android device before distributing.

## Homepage and browser reader

The live site is https://prof-lijar.github.io/akha-hymns-app/. Choose Hymns.zip directly in the web reader. PDF.js renders the originals and fflate opens the archive, with both libraries served from the same site. The ZIP is read in the browser, optionally kept in IndexedDB for reopening, and never submitted to the server. There is no public copy of the original hymnbook in this repository.

The web reader searches the original index by number and Akha title. It intentionally doesn't guess at lyric transcription from the legacy score notation. The Android source edition also displays original scores, and remains separate from the Android sample download.
