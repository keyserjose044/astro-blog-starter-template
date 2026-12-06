# Guitar repertoire data

The public guitar page uses `src/data/guitarSongs.ts`. Its reviewed seed combines the existing public repertoire with songbook columns supplied in chat. It excludes the dated learning archive and unrelated/private notes. Raindrop still powers the separate resource library and is not treated as a song database.

## Connect the Guitar Sheet

Keep the current visual sheet. Add two **public-safe, normalized tabs** for export:

- Songs CSV columns, in this exact order: `id,title,artist,genre,status,capo,tuning,chords,notes`
- Resources CSV columns, in this exact order: `song_id,kind,title,url`

Use one stable lowercase hyphenated `id` per song. A song can have any number of resource rows, including several tutorials and a separate original performance. Allowed genres: `Flamenco`, `Mexican/Latin`, `English/Other`, `Uncategorized`. Allowed statuses: `Playable / established`, `Learning / needs polish`, `Future queue`. Allowed resource kinds: `tutorial`, `performance`, `audio`, `lyrics`, `chords`, `reference`.

Leave capo blank when unknown. Enter `Open` or `0` only when explicitly recorded without a capo; otherwise enter a fret from 1 to 12. Separate chords with `|`. Leave any other missing field blank. For lyrics, use a verified HTTPS link to an authorized source; do not paste lyric text into the CSV. Use provider embeds/links for original recordings, never uploaded copies without rights.

After reviewing the two tabs for public release, download each as CSV and run:

```sh
node scripts/import-guitar-repertoire.mjs songs.csv resources.csv
npm run build
```

The importer rejects extra columns and invalid values, then writes only approved fields to `src/data/guitarSheetSongs.json`. When that file contains songs, it is the page's source of truth and the seed is ignored. Review the generated JSON before committing. Never export the full Guitar Sheet, its archive tab, sheet ID, tokens, credentials, or private notes into this repository. Updating the sheet alone does not publish a change; rerun the reviewed export and site deployment.

The dated learning archive can later become a separate event dataset keyed to these stable song IDs, alongside technique IDs. It is intentionally outside this first public repertoire release.
