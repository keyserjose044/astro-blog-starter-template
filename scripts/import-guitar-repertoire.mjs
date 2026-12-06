/**
 * Import two reviewed, public-safe CSV tabs exported from the Guitar Sheet.
 * Usage: node scripts/import-guitar-repertoire.mjs songs.csv resources.csv
 * Only the explicit fields below reach the website. Never pass the raw archive.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [songsPath, resourcesPath] = process.argv.slice(2);
if (!songsPath || !resourcesPath) {
  throw new Error('Usage: node scripts/import-guitar-repertoire.mjs songs.csv resources.csv');
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (char !== '\r') cell += char;
  }
  if (quoted) throw new Error('Unclosed CSV quote');
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((values) => values.some((value) => value.trim()));
}

function readTab(path, expected) {
  const rows = parseCsv(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const header = rows.shift()?.map((value) => value.trim().toLowerCase());
  if (!header || header.join(',') !== expected.join(',')) {
    throw new Error(`${path}: expected columns exactly ${expected.join(',')}`);
  }
  return rows.map((row, index) => {
    if (row.length !== expected.length) throw new Error(`${path}: row ${index + 2} has the wrong number of cells`);
    return Object.fromEntries(expected.map((field, i) => [field, row[i].trim()]));
  });
}

const genres = new Set(['Flamenco', 'Mexican/Latin', 'English/Other', 'Uncategorized']);
const statuses = new Set(['Playable / established', 'Learning / needs polish', 'Future queue']);
const kinds = new Set(['tutorial', 'performance', 'audio', 'lyrics', 'chords', 'reference']);
const songs = readTab(songsPath, ['id', 'title', 'artist', 'genre', 'status', 'capo', 'tuning', 'chords', 'notes'])
  .map((row) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id)) throw new Error(`Invalid song ID: ${row.id}`);
    if (!row.title || row.title.length > 180) throw new Error(`Invalid title for ${row.id}`);
    if (!genres.has(row.genre)) throw new Error(`Invalid genre for ${row.id}`);
    if (!statuses.has(row.status)) throw new Error(`Invalid status for ${row.id}`);
    const capo = row.capo === '' ? null : /^(open|0)$/i.test(row.capo) ? 0 : Number(row.capo);
    if (capo !== null && (!Number.isInteger(capo) || capo < 0 || capo > 12)) throw new Error(`Invalid capo for ${row.id}`);
    const optional = (value, max) => value ? value.slice(0, max) : undefined;
    return {
      id: row.id,
      title: row.title,
      genre: row.genre,
      status: row.status,
      capo,
      ...(optional(row.artist, 140) && { artist: optional(row.artist, 140) }),
      ...(optional(row.tuning, 100) && { tuning: optional(row.tuning, 100) }),
      ...(row.chords && { chords: row.chords.split('|').map((value) => value.trim()).filter(Boolean) }),
      ...(optional(row.notes, 500) && { notes: optional(row.notes, 500) }),
      resources: [],
    };
  });

const byId = new Map(songs.map((song) => [song.id, song]));
if (byId.size !== songs.length) throw new Error('Duplicate song ID');
for (const row of readTab(resourcesPath, ['song_id', 'kind', 'title', 'url'])) {
  const song = byId.get(row.song_id);
  if (!song) throw new Error(`Resource refers to missing song: ${row.song_id}`);
  if (!kinds.has(row.kind) || !row.title || row.title.length > 180) throw new Error(`Invalid resource for ${row.song_id}`);
  let url;
  try { url = new URL(row.url); } catch { throw new Error(`Invalid URL for ${row.song_id}`); }
  if (url.protocol !== 'https:') throw new Error(`Only HTTPS resources are allowed: ${row.song_id}`);
  song.resources.push({ kind: row.kind, title: row.title, url: url.toString() });
}

const output = new URL('../src/data/guitarSheetSongs.json', import.meta.url);
writeFileSync(output, JSON.stringify(songs, null, 2) + '\n');
console.log(`Wrote ${songs.length} public-safe songs to ${output.pathname}`);
