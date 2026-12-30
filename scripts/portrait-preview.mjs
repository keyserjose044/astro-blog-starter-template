import sharp from 'sharp';

// The grid and profile dialogs use the same local image. Leave animations intact.
export async function portraitPreview(original) {
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(original.extension)) return original;
  const image = sharp(original.bytes);
  if ((await image.metadata()).pages > 1) return original;
  const bytes = await image.rotate()
    .resize(800, 1000, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();
  return bytes.length < original.bytes.length ? { bytes, extension: 'webp' } : original;
}
