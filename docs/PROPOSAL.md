# Akha Hymns: project proposal

Build an offline hymnbook for Akha readers. The first release is a sideloadable Android APK. The interface and hymn data format should also be reusable on iOS; an iOS build is not part of this release.

**Core flow:** Open the app → enter a hymn number, title, or lyric fragment → select a result → read the complete hymn with verses and chorus in source order. No account, internet connection, advertising, or analytics is needed.

**Approach:** Audit the supplied PDF for embedded text, font encoding, and real hymn boundaries before picking an extraction method. Try layout-preserving text extraction first. Use OCR or a reviewed transcription where text extraction does not preserve Akha spelling. Never infer missing words. Preserve exact display text and use separate normalized search keys. Use a shared TypeScript or web UI and choose an Android wrapper after checking the ARM64 build toolchain on superjar01.

**Distribution:** Publish the app code, docs, and synthetic samples on GitHub with master as default. Keep the original PDF and derived lyrics outside git until permission to redistribute both source and extracted text is verified. Build the full songbook APK for the owner privately; no Play Store submission is in scope.
