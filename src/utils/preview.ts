import { existsSync } from 'node:fs';

// Called during static rendering. Small or external files keep their original URL.
export function preview(src: string, width: 640 | 1200 = 640): string {
  if (!src.startsWith('/') || src.startsWith('//') || src.includes('..')) return src;
  const url = `/previews/${width}${src}.webp`;
  return existsSync('public' + url) ? url : src;
}

// Wikimedia provides standard thumbnail sizes for original Commons files.
export function artPreview(src: string): string {
  const match = src.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f]\/[0-9a-f]{2}\/)([^/?#]+\.(?:jpe?g|png|webp))(?:[?#].*)?$/i);
  if (!match) return src;
  const [, folder, file] = match;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder}${file}/500px-${file}`;
}
