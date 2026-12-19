export type MediaIndex = Record<string, { title: string; creator: string; image: string; href: string }>;

export const bookKey = (title: string) => title.normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
