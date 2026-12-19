import type { APIRoute } from 'astro';
import { fetchAllRaindrops, getLoggedDate } from '../../../utils/raindrop';
import { bookKey, type MediaIndex } from '../../../utils/snapshotMedia';

// Build only from the three public galleries. Keep notes, tags and API credentials off the wire.
export async function getStaticPaths() {
  const token = import.meta.env.RAINDROP_TOKEN;
  const collections = [
    { token, collectionId: import.meta.env.RAINDROP_COLLECTION_BOOKS_ID || '54514877',
      label: 'books', placeholder: '/images_webp/books-placeholder.webp' },
    { token, collectionId: import.meta.env.RAINDROP_COLLECTION_ALBUMS_ID || '54514878',
      label: 'albums', placeholder: '/images_webp/album-placeholder.webp',
      cleanVideoCovers: true, cleanVideoCoversAfter: '2026-07-20' },
    { token, collectionId: import.meta.env.RAINDROP_COLLECTION_ART_ID || '58506976',
      label: 'art', placeholder: '/images_webp/art-placeholder.webp' },
  ];
  const files = new Map<string, MediaIndex>([['books', {}]]);
  for (const collection of collections) {
    const books = collection.label === 'books';
    for (const row of await fetchAllRaindrops(collection)) {
      const [, name, creator] = row.note.split(/\s*[·•]\s*/);
      const title = name?.trim() || row.title;
      const time = getLoggedDate(row.note);
      if (!books && time === null) continue;
      const date = time === null ? '' : new Date(time).toISOString().slice(0, 10);
      const key = books ? 'books' : date.slice(0, 4);
      const lookup = books ? bookKey(title) : collection.label + ':' + date;
      const index = files.get(key) ?? {};
      if (!lookup || Object.hasOwn(index, lookup)) continue;
      index[lookup] = {
        title, creator: creator || '', image: row.cover,
        href: /^https?:\/\//i.test(row.href) ? row.href : '',
      };
      files.set(key, index);
    }
  }
  return Array.from(files, ([key, index]) => ({ params: { key }, props: { index } }));
}

export const GET: APIRoute = ({ props }) => new Response(JSON.stringify(props.index), {
  headers: { 'Content-Type': 'application/json' },
});
