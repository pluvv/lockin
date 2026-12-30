# Lockin

A shared productivity challenge for two friends: daily plans, accountability, habit streaks, XP, reflections, a knowledge corner, beginner chess practice and a PDF Book Lab.

## Features
- Daily planner, completion tracking, XP and a 30-day habit challenge.
- Daily reflection and productivity score.
- Read-only friend comparison through exported/imported JSON snapshots.
- Daily learning facts and beginner chess practice.
- **Book Lab:** upload a text-based PDF, extract its pages locally in the browser, read it in four-page sections, view candidate key takeaways with page references, and search the extracted text with questions. PDF files are not sent to a server.

## Book Lab limitations
Book Lab currently uses browser-side PDF text extraction and keyword-based passage ranking. It does not yet use an AI model to interpret the entire book, infer themes, or generate expert summaries. Scanned/image-only PDFs need OCR and are not supported in this version. The PDF is held in browser memory for the current session and is not uploaded or saved as a permanent library.

## Data and privacy
Open `index.html` in a modern browser. Planner and profile data are stored locally in browser storage; use Export/Import to exchange read-only progress snapshots. Real-time sync, authentication, AI review and real-money payments are not included in this static starter.

## Deploy
Enable GitHub Pages in Settings → Pages and choose GitHub Actions as the source.
