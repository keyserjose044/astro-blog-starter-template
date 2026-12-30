# French Through Two Languages · Learning academy

## Foundation preview

This feature introduces the standalone `/french/` learning area. It follows the site's static Astro architecture and does not use the private LifeLoggerz archive. The preview contains a few sample records until the full content pack is installed.

- Today: dated 730-day study plan, active and recognition vocabulary, linked reading and workbook.
- Textbook: individually indexed chapters and reference appendices.
- Dictionary: accent-insensitive French/Spanish/English search over vocabulary and specialist banks.
- Practice: recall cards with bilingual prompt options, self-grading, simple spaced repetition, and workbook answers.
- Listening: standard, slow and dictation MP3s with independently revealed questions and transcripts.
- Progress: browser-local completions, saved words, review state, and JSON backup/restore.

## Install the manuscript privately

From the repository root, on this feature branch:

```sh
python3 scripts/import-french-course.py /path/to/French_Through_Two_Languages_v1.0.zip public/french-data
npm ci
npm run dev
```

Open the dev server at `/french/`. The importer validates the canonical counts, daily chapter/vocabulary/exercise links and audio paths. The generated directory contains the actual manuscript and is **not included in this public foundation branch**. The alternative is to unpack the prepared content pack into the repo root (it contains `public/french-data/`).

**Do not commit or deploy the full content before making a deliberate publication decision.** A robots noindex tag is not access control. Static assets and answer keys are available to anyone who can reach the deployed site, even if omitted from navigation. For a personal trial, run the full course locally or use an authenticated private preview. The public sample is the only current preview content.

## Architecture

`public/french-data/manifest.json` indexes separate chapter and appendix JSON files, learning banks, and audio. Data IDs are preserved from the manuscript. Chapter data loads per chapter; searchable banks load on demand. The app uses native HTML/CSS and JavaScript, and stores learner progress under its own localStorage key. It makes no private Archive API calls and has no account or cross-device sync.

## Next milestones

1. Browser and mobile acceptance testing against the full private pack; validate the daily plan and long reference tables.
2. Add an entry point in Pursuits/Languages once ready to expose the course; add deep links from glossary results, planned review queues and focus resources.
3. Improve study-session sequencing, interactive assessment, audio practice, flashcard scheduling, and search indexing.
4. Design explicit opt-in account/sync and personal study-log integration, separate from public course content. Keep manual backup available.
5. Editorial and accessibility review, authentic speech recordings and source/licensing decisions before any public complete-course release.

The manuscript is a personal-learning edition, not independently validated commercial material. Synthetic recordings and self-reported completions are clearly identified; reading progress is not an assessment of proficiency.

## v0.2 reader and navigation

- Nine thematic chapter groups; searchable chapter/appendix index and local read markers.
- Structured chapter outlines with unique heading IDs, section navigation and explicit section resume.
- Language-tagged tables and five-layer comparisons, with independent Spanish and English recall controls and text-size settings.
- Wiki links to chapters/appendices and listening-unit routes. Historical editorial reports not shipped in the content pack remain readable labels, not dead links.
- Large tables initially display 100 rows, with incremental expansion or Show all. Printing includes the displayed rows; expand first when printing a complete table.
- Desktop and mobile Languages views now link to the academy route in the draft branch.

The installed v1.0 pack was inspected: 66 chapters, 50 appendices, 1,281 Markdown tables, 40,919 table body rows, 47 tables over 150 rows. The source Markdown has 132 wiki references: 57 chapter/appendix links, 72 audio references, and 3 editorial report references not included in the pack. These are content inventory counts, not a claim of pixel-level browser validation.

Run the reader contract tests with `node scripts/test-french-reader.mjs`. They exercise the renderer with a small DOM double; a real browser and the Astro production build are still required before merge. The renderer is intentionally a safe Markdown subset and does not automatically infer the language of arbitrary prose.

The full content pack remains excluded from public Git. Use a local or authenticated environment for the full manuscript until publication is authorized.
