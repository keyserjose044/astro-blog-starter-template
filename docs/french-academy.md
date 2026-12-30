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
