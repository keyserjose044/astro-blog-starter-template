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

## v0.3 linguistic encyclopedia

The dictionary now supports 13 banks, exact-accent-preferred search with accent-tolerant fallback, French/Spanish/English filters, domain/register filters, paginated ranked results, stable entry routes, grouped conjugations, word family members and bidirectional candidate lexical associations. Crosslinks are explicitly labeled as unverified sense associations. The existing progress key and vocabulary IDs remain unchanged.

### Install full content on a deployed or local site

1. Obtain `LLZ_French_Academy_v1.0_Content_Pack.zip`.
2. Visit `/french/#install`, select the ZIP, then choose Install course.
3. The browser reads and stores the ZIP in IndexedDB. No manuscript data or learner progress is sent to a server by this installer.
4. Subsequent visits reopen the installed pack. Removing it does not erase study progress.

This requires a modern browser with IndexedDB, Blob streams and DecompressionStream('deflate-raw'). It validates the ZIP directory, bounded expansion, manifest counts and asset paths; it does not authenticate a pack or constitute a full integrity/linguistic certification. The sample mode remains when neither hosted data nor a local pack is present. The existing importer continues to support hosted assets at `public/french-data/`.

Run `node scripts/test-french-encyclopedia.mjs` for the twelve search/edge regression cases and `node scripts/test-french-reader.mjs` for reader checks. Real-browser installation and storage testing remain necessary. A hosted full data publication requires separately transferring the actual assets into the deployment; this release does not contain those assets.

## v0.4 guided learning sessions

Today now offers a full guided lesson and a shorter 10-minute practice path. Sessions derive their steps from the selected daily curriculum record: assigned reading, active vocabulary, scheduled recall, workbook, listening, production, optional recognition vocabulary and reflection. The quick path samples up to three recall items and defers reading/workbook/recognition. It is a suggested time budget, not a timed test.

Typed French recall compares the normalized textbook answer, flags accent differences and permits self-evaluation of other natural translations. Open workbook and speaking tasks are self-assessed; no automated CEFR or speech score is implied. Model reveals do not count as exact recall. Step outcomes resume locally when navigating away to a chapter or the audio laboratory. In-progress step drafts stay in local storage; saved session summaries are included in the existing progress backup. A quick session does not mark the full assignment completed, and required skipped steps or missing resources prevent automatic full-day completion.

Run `node scripts/test-french-guided.mjs` for 18 regression checks covering answer comparison, full/quick sequencing, deduplication, resume and completion. Real-device interaction testing remains outstanding. Approximate study time is a capped foreground step estimate, not the LLZ personal archive time log.

## v0.5 adaptive review laboratory

The Practice & review page now offers daily curriculum, due, saved, difficult, new and custom vocabulary decks. The four self-assessed ratings (Again, Hard, Good, Easy) determine the next due date, with adaptive ease and lapse counts. The scheduler is a transparent heuristic, not Anki's FSRS or a validated memory model. Again can reinsert a card up to twice per session, preventing an infinite retry loop. Review progress and saved decks are included in the existing JSON backup; legacy intervals and due dates are retained. Legacy records do not contain historical lapse counts, so those counters start at zero. Guided lessons share the same vocabulary schedule. Typed answer matching remains conservative, with alternative translations self-assessed.

Custom decks share stable vocabulary IDs and do not duplicate review history. Session sizes are selectable; deck editing supports up to 50 decks. Run `node scripts/test-french-review.mjs` for 22 regression cases. Full real-device testing and direct hosted textbook assets remain outstanding.

## v0.6 listening and speaking laboratory

The 24 existing A1–C2 units and 72 MP3 assets now support four independent practice stages: blind comprehension with self-checked answers, typed dictation with word-edit alignment, transcript-assisted shadowing, and spontaneous speaking with model and follow-up. Recording speed and standard/slow versions are selectable. The 20 existing curriculum assignment links are optional alternatives, not extra mandatory tasks. Each stage has persistent completion data, and dictation comparisons and oral self-ratings are included in progress backups. Legacy unit completion markers remain intact.

Dictation comparison ignores case and punctuation, but identifies accent-only differences, substitutions, missing and extra words. The percentage describes text match only, not listening proficiency. Microphone recording is optional, permission-based, limited to 90 seconds and local to the current page; audio is not uploaded or stored in progress. Leaving the stage or route releases media resources. Browser microphone compatibility requires real-device testing. Supplied MP3s are synthetic practice speech, not independently verified native recordings.

Run `node scripts/test-french-listening.mjs` for 16 regression checks. The full course pack still needs local installation unless its data is hosted separately.

## v0.7 interactive assessments

The Assessments route uses all 210 original items (35 per level) and extracts the 24 source passages directly from H1 and H2. It supports complete diagnostics or individual skill sections. Candidate responses are kept in memory during an attempt; answers and scoring are revealed after submitting each section. Listening uses a local French browser TTS voice when available or a partner reading the original script. The 72 listening-lab MP3s are distinct materials, not recordings of these examination passages.

Scoring follows H2: listening and reading are converted from /20 to /25; the two writing and speaking task scores are averaged separately. The four core skills total /100. Grammar (/10) and mediation (/10) are supplemental. Production tasks use the five-criterion rubrics, with self or tutor assessment. No automatic semantic grading or CEFR certification is claimed. H3 remediation thresholds and skill gaps produce review suggestions. Saved attempts preserve date, level, scope, scoring method and item scores in the local progress backup (up to 200 attempts); candidate answers and voice recordings are not saved. Unfinished attempts are not resumable yet.

The original content pack is required. The 210 unique IDs and all 120 reading/listening question-to-passage title links were checked against the pack; all 24 passages were extracted. Run `node scripts/test-french-assessment.mjs` for 15 scoring, source extraction, validation and history regression checks. Real-device TTS and full browser interaction testing remain outstanding.

## v0.8 study statistics and LLZ reconciliation

Study statistics records browser-local activity by the actual local calendar date, separately from the curriculum assignment date. The dashboard shows practice estimates, activity calendar, streaks, time by activity, review actions and saved diagnostic history by level. The clock estimates visible, recently active study-route usage (90-second idle cutoff, delayed tick cap of 15 seconds), not verified study time; quiet reading and listening may be undercounted. Additional off-site practice can be logged manually. Activity is included in the progress backup. Older completion records are retained without inventing historical timestamps.

The existing LLZ archive's languageMinutes field represents all languages. The French-only CSV is intended for manual reconciliation, not automatic addition to existing language totals. No public archive, private diary, spreadsheet or API records are modified or transmitted. The dashboard links to existing LLZ language statistics and the Languages pursuit.

Run `node scripts/test-french-activity.mjs` for 19 regression checks covering date validation, aggregation, streaks, calendar placement, CSV export, idle/background time and midnight splitting. Real-browser clock behavior, multi-tab use and full device acceptance testing remain outstanding.

## v0.9 reliability and hosting preparation

The guided lesson uses one small reading section from the day's assigned chapter choices, links the original focus resource within the existing time budget, limits quick recall to three cards, and links quarterly diagnostics to their suggested assessment level. Optional exercises, focus and recognition do not block completion. The mobile section selector reaches every academy route while retaining four quick links. Demo activity is excluded from actual course statistics; storage errors are visibly reported.

The local installer now checks ZIP CRCs, actual counts and unique IDs in eight principal datasets, and all listening audio paths, then verifies every packaged course asset before installation. The exact revised installer passed against the original v1.0 ZIP in Node 22 (231 course assets). Local Chromium could launch but the environment blocked navigation to its localhost server; real-browser installation was not verified here.

Production builds run all eight French regression suites before Astro. A dedicated browser workflow exercises the built preview on desktop and mobile; its complete-course checks run when the original ZIP is supplied. To run the full content integration checks locally, set LLZ_FRENCH_PACK to the original ZIP path and run npm run test:french. The checks include all daily plans and original assessment passages. Browser checks require Playwright and Chromium.

### Direct hosting

The build now supports the single original archive at:

    course-content/LLZ_French_Academy_v1.0_Content_Pack.zip

Place that specific content ZIP in the repository and commit it through the normal publication workflow. The prebuild verifies it and extracts the declared public JSON and MP3 assets into public/french-data. It refuses to overwrite a manually installed data directory. No ZIP is committed by this release; the GitHub connector has no direct local-file upload path, so a one-time transfer of the actual archive remains necessary. Once transferred, visitors will automatically load the hosted content without installing a local ZIP. The existing browser installer remains available. Do not upload the private LLZ archive or personal logs.

The manuscript is an original personal-learning edition, not independently reviewed publication-ready educational content. Full real-device acceptance, native speech validation and external linguistic review remain outstanding.

## v1.0 application release

The Start here guide introduces the bilingual method, complete edition inventory, learning modes and browser-local progress backups. Access status distinguishes sample mode, a locally installed pack, a temporary local pack and complete hosted content. Hosted content takes precedence when available; users do not need to install a file when the hosted manifest is present. Today remains the default route for returning learners.

The v0.9 desktop/mobile preview browser workflow and production validation passed before merge. v1.0 adds onboarding checks plus conditional hosted and local full-pack browser checks. Production integration tests automatically discover the original ZIP at the documented repository path. No course archive is included by this application-only change. The verified 12,294,163-byte original pack is ready for upload; the `course-content/README.md` provides its SHA-256 and exact destination. Full hosted release is conditional on that one-time file transfer and subsequent successful validation/deployment.

This is the v1.0 application for the personal-learning edition, not a claim of a fully hosted or professionally certified textbook. Physical-device microphone, long-session accessibility and independent linguistic review remain outstanding.

## v1.1 trilingual reading library

Four original A1–B2 readings are available without the original textbook ZIP. Each has aligned natural French, Spanish and English paragraphs, individually hideable comparison languages, and curated French expression glosses. The mobile layout stacks each aligned paragraph. The texts and notes are authored for this personal-learning edition; no third-party articles are copied. They are not a substitute for the original textbook. Word coverage is selective; C1/C2 texts, speech, bookmarks and comprehension exercises are future extensions. No learner data is collected by this module.

## v1.2 advanced readings and glossary

Adds original B1 poetry, C1 essay and C2 literary prose (indicative difficulty bands, not certified levels). The seven readings span A1–C2; genre and level filters can be combined. Every reading has an accent-insensitive searchable glossary covering curated French, Spanish and English annotations. Selecting an entry returns focus to the expression in context. Glossaries work without the original textbook pack. No external text or learner data is used. Coverage remains selective, not a comprehensive word-by-word dictionary.

## v1.3 active reading laboratory

All seven readings include two French comprehension questions, per-paragraph translation from English or Spanish, model-answer comparison, and dictation with optional local French speech synthesis. No audio files are bundled. Actual playback requires an on-device French voice; remote voices are not selected. Speech is canceled when leaving the reading. Comparisons ignore punctuation and case but retain accents; alternate translations require self-review. Practice scores are session-only and not proficiency measures. No private archive access, microphone recording or learner data transmission.

## v1.4 personal reading dashboard

The independent trilingual library now records recent reading visits, manual completion, bookmarks, saved curated expressions, and the latest checked result per distinct comprehension, dictation and translation prompt. Empty free-text attempts are not recorded. No raw answers are saved; exact-match comparisons are not translation quality scores. Reading history and saved items are part of the existing validated browser-local progress JSON export/import. The dashboard is available in the library and My progress. No archive access, login, telemetry or cloud synchronization.

## v1.5 vocabulary retention laboratory

Saved reading expressions automatically become independent recall cards with Spanish, English, mixed and French sentence-completion modes. Due/all queues use the existing transparent review heuristic (Again, Hard, Good, Easy); the established indicator means at least a 21-day interval and three consecutive non-Again ratings, not certified mastery. Schedule is shared across modes for each expression. Removing a saved expression also removes its schedule. Review state is validated and included in the existing browser-local backup. No raw answers are saved and no personal archive is accessed.


## v1.6 resource discovery and hosted academy

The original course ZIP is now committed to the explicitly designated public course-content directory; production hosting was verified on December 30, 2026. The unfragmented academy URL opens the Start here dashboard, with actual edition counts as linked inventory, study and reading paths, direct encyclopedia-bank shortcuts and a search form. Today remains one click away. The new Explore resources directory searches chapter and appendix titles, generated level-2/3 Markdown section headings, trilingual reading titles in all three languages, listening titles and level, and bank categories. Results are filtered by resource type and paginated; matching section titles deep-link into the reader. This is a title/heading directory, not a search of every prose sentence. Individual lexical records remain searchable in the encyclopedia, including a direct filtered bank route. Local ZIP and sample mode retain title discovery without the generated hosted section index.

The build generates the lightweight discovery index from the same 116 verified public chapter and reference files. It does not read the private archive or personal progress; no new network services, account or telemetry are introduced. Independent linguistic review, authentic recording review and physical-device acceptance remain outstanding.

Production also uses a digest of all French application assets as the static script and stylesheet directory. Each changed release gets new URLs for every relative module, avoiding cached old scripts paired with new HTML. Development continues serving the editable source assets; the generated production directory is ignored by Git. The original course asset paths and progress keys remain unchanged.
