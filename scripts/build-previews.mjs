import sharp from 'sharp';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const output = join(root, 'previews');
await rm(output, { recursive: true, force: true });

const cards = [
  'images/2026cleanrawdatatemplate.png',
  'images_webp/rawdatapost/2025-raw-data-sheet.webp',
  ...['art', 'composers', 'dictionary', 'stilllife', 'phil_von_stade',
    '2026cleanrawdatatemplate', 'behind-the-scenes-summarygs', 'daily_snapshot']
    .map(name => 'images_webp/' + name + '.webp'),
  'templates/covers/todo-cover.png', 'templates/covers/research-template-cover.png',
  'templates/examples/rpfo-ex-1.png', 'templates/examples/todo-example.png',
];
const galleries = [
  'images/research-paper-fill-in-template-explained.png',
  'templates/examples/rpfo-ex-1.png', 'templates/examples/rpfo-ex-2.png',
  'templates/examples/todo-example.png',
  ...['daily_snapshot', 'day-summary-diary-log', 'day-summary-condensed-log',
    'behind-the-scenes-summarygs', 'day-vs-day-archive-comparison', '2026cleanrawdatatemplate']
    .map(name => 'images_webp/' + name + '.webp'),
  ...(await readdir(join(root, 'images_webp/rawdatapost')))
    .filter(name => name.endsWith('.webp')).map(name => 'images_webp/rawdatapost/' + name),
];

// Keep originals for zoom and downloads. A failed conversion leaves the original in use.
async function generate(file, width) {
  const source = join(root, file);
  const { size } = await stat(source);
  if (size < 40000) return;
  const image = sharp(source);
  if ((await image.metadata()).pages > 1) return;
  const bytes = await image.rotate()
    .resize(width, Math.round(width * 1.4), { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 }).toBuffer();
  if (bytes.length >= size) return;
  const destination = join(output, String(width), file + '.webp');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
}

for (const [width, files] of [[640, cards], [1200, galleries]]) {
  for (const file of files) {
    await generate(file, width).catch(error => console.warn('[preview]', file, error.message));
  }
}
