# Content intake

The supplied archive contains 53 files: numbered score PDFs, indexes in PDF and DOCX, a responsive reading PDF, and a byte-identical duplicate for hymns 60–65. Score filenames cover 237 candidate hymn numbers: 1–221 and 287–302. Numbers 222–286 are not represented by those filenames. This coverage is not a count of verified lyrics.

Use the index for Unicode titles and the score PDFs as the primary source for lyrics. Extract and review each spread independently. The scores use a legacy font encoding for tone marks and put lyrics between staff notation, often in two columns. Raw text extraction is not a clean transcription. Review verse ordering, diacritics, missing titles and duplicates before release. Never invent missing lyrics or label a title-only entry as verified.

Store the ZIP, extracted PDFs, private catalog and populated APK in private/. The public code uses fictional samples only. The phone can import a reviewed catalog without an app update.

## Version 1 JSON

Use a top-level version integer (1), an edition label, and a songs array. Each song has a unique positive integer number, title in Unicode, and a blocks array. Block kind must be verse, chorus, or lyrics. Block text preserves newlines. An empty blocks array explicitly means lyrics are absent. Example (fictional):

    {"version":1,"edition":"Example","songs":[{"number":1,"title":"Morning light","blocks":[{"kind":"verse","text":"Morning light across the hills."}]}]}

When the ZIP is on superjar01, run **python3 scripts/audit-hymns.py private/Hymns.zip --extract-to private/source-pdfs** from the project root. The audit reports duplicates and missing ranges without processing PDFs as code.
