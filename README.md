# Akha Hymns

An offline hymn reader, built for Android first. Search by hymn number, or title; open the hymn in an adjustable large-print reader. The same web interface can run in a browser and can be reused in a future iOS wrapper. There is no iOS release yet.

- [Proposal](docs/PROPOSAL.md)
- [Product requirements](docs/PRD.md)
- [Content intake and catalog format](docs/CONTENT.md)

The Android development build defaults to fictional samples, but the signed 1.0.0 release includes the supplied score edition. Set CATALOG_JSON when building a populated APK. Keep unrelated files and signing keys out of the repository.

## Development

Run the tests with **node --test tests/*** (Node.js 22; no npm packages). Serve **docs/** locally to preview the published hymnbook, or **web/** for the sample development build. Android bundles the same assets without Internet permission.

The build script uses Java 21, Android 34 android.jar, Google D8/R8, aapt, zipalign and apksigner. Set JAVA_HOME, ANDROID_JAR, R8_JAR, AAPT, ZIPALIGN and APKSIGNER_JAR for an existing SDK. Run **bash scripts/build-android.sh**. It outputs a signed preview APK in build/. Use a separately managed signing key for production; the preview key stays in the local keys/ directory. APK verification includes signing and package inspection; test installation on an Android device before distributing.

## Homepage and browser reader

The live site is https://prof-lijar.github.io/akha-hymns-app/. It opens directly to the built-in original hymn index. The web reader searches 302 Akha titles by number or title and includes 119 original score spreads for 237 hymns. The remaining titles are marked as index only. The originals are presented as printed, without an unverified lyric transcription. No file chooser, account or upload is required.

The signed Android release bundles the original score PDFs and rendered pages. The public website includes the rendered score pages and the index, not the input ZIP. Visiting the website requires a connection; the installed Android app works without one.

## Hymnbook interface

See [design notes](docs/DESIGN.md). Web and the Android source edition share the cobalt reader, saved hymns, recent hymn shortcut, and individual hymn crops with part controls for continuations.
