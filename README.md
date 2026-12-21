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

The HTML homepage and browser reader live in docs/ for GitHub Pages. Run the stage-website script after changing shared reader code. The website repository contains demonstration data only unless the hymnbook has been explicitly cleared for public redistribution. The Android source edition uses the original score pages for lyrics and does not offer full-text search within those images.
