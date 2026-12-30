import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'public', 'images_webp');

// Small neutral WebP. Album pages style the surrounding card, so the important
// guarantee here is a valid local image response rather than another broken URL.
const ALBUM_PLACEHOLDER_WEBP =
  'UklGRj4AAABXRUJQVlA4IDIAAACQAwCdASpAAEAAPlEokkajoqGhIggAcAoJaQAAEDdTUAV4hbkAAP77hEcR2vFwAAAAAA==';

await mkdir(outputDir, { recursive: true });
await writeFile(
  path.join(outputDir, 'album-placeholder.webp'),
  Buffer.from(ALBUM_PLACEHOLDER_WEBP, 'base64'),
);

console.log('[static placeholders] ensured album-placeholder.webp');

// Shared by Books, the homepage and daily snapshot data.
const bookIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320">
  <rect width="240" height="320" fill="#edf3ff"/>
  <path d="M120 130Q87 111 52 119V201Q87 193 120 212Q153 193 188 201V119Q153 111 120 130Z"
        fill="#fff" stroke="#315bc5" stroke-width="7" stroke-linejoin="round"/>
  <path d="M120 130V211" stroke="#315bc5" stroke-width="7"/>
  <path d="M147 111H166V156L156 147L147 156Z" fill="#efb440"/>
</svg>`;
await sharp(Buffer.from(bookIcon)).webp({ lossless: true })
  .toFile(path.join(outputDir, 'books-placeholder.webp'));

await import('./build-previews.mjs');
