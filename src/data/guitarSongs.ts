/**
 * Public-safe repertoire data. A reviewed Guitar Sheet export replaces this seed
 * via the documented workflow; Raindrop remains a separate resource library.
 * null capo means unrecorded. 0 means explicitly recorded as open.
 */
export type GuitarGenre = 'Flamenco' | 'Mexican/Latin' | 'English/Other' | 'Uncategorized';
export type GuitarStatus = 'Playable / established' | 'Learning / needs polish' | 'Future queue';
export type GuitarResourceKind = 'tutorial' | 'performance' | 'audio' | 'lyrics' | 'chords' | 'reference';

export interface GuitarResource {
  kind: GuitarResourceKind;
  title: string;
  url: string;
}

export interface GuitarSong {
  id: string;
  title: string;
  artist?: string;
  genre: GuitarGenre;
  status: GuitarStatus;
  capo: number | null;
  tuning?: string;
  chords?: string[];
  notes?: string;
  resources: GuitarResource[];
}

// Titles and statuses come from the existing public page and the owner's
// songbook columns. Linked videos match its live Raindrop resource feed.
// Genres follow the owner's songbook sections where present.
import sheetSongs from './guitarSheetSongs.json';

const seedSongs: GuitarSong[] = [
  // These entries are from the songbook columns supplied by the owner.
  { id: 'mirala-cara-a-cara', title: 'Mírala Cara a Cara (La Conquista)', genre: 'Flamenco', status: 'Playable / established', capo: 3, resources: [] },
  { id: 'verde-que-te-quiero-verde', title: 'Verde (Que Te Quiero Verde)', genre: 'Flamenco', status: 'Playable / established', capo: 2, resources: [] },
  { id: 'tangos-de-triana', title: 'Tangos de Triana', genre: 'Flamenco', status: 'Playable / established', capo: 2, resources: [] },
  { id: 'lagrimas-negras', title: 'Lágrimas Negras', genre: 'Flamenco', status: 'Playable / established', capo: 2, resources: [] },
  { id: 'el-adios', title: 'El Adiós', genre: 'Flamenco', status: 'Playable / established', capo: 3, resources: [] },
  { id: 'solea', title: 'Soleá', genre: 'Flamenco', status: 'Playable / established', capo: null, resources: [] },
  { id: 'guajira', title: 'Guajira', genre: 'Flamenco', status: 'Playable / established', capo: null, resources: [] },
  { id: 'rosa-maria', title: 'Rosa María', genre: 'Flamenco', status: 'Playable / established', capo: 4, resources: [] },
  { id: 'arrinconamela', title: 'Arrincónamela', genre: 'Flamenco', status: 'Playable / established', capo: 6, resources: [] },
  { id: 'vente-pa-madrid', title: 'Vente Pa’ Madrid', genre: 'Flamenco', status: 'Playable / established', capo: 0, resources: [] },
  { id: 'agua-fresca', title: 'Agua Fresca', genre: 'Flamenco', status: 'Playable / established', capo: 3, resources: [] },
  { id: 'peces-en-el-rio', title: 'Peces En El Río', genre: 'Flamenco', status: 'Playable / established', capo: 3, resources: [] },
  { id: 'sevillana-navidena', title: 'Sevillana Navideña', genre: 'Flamenco', status: 'Playable / established', capo: 5, resources: [] },
  { id: 'feliz-navidad', title: 'Feliz Navidad', genre: 'Flamenco', status: 'Playable / established', capo: 0, chords: ['Am', 'D7', 'G', 'Em'], resources: [] },
  { id: 'villancico-del-gloria', title: 'Villancico del Gloria', genre: 'Flamenco', status: 'Playable / established', capo: 2, resources: [] },
  { id: 'carbonero', title: 'Carbonero', genre: 'Flamenco', status: 'Playable / established', capo: 5, resources: [] },
  { id: 'a-mi-manera', title: 'A Mi Manera', genre: 'Flamenco', status: 'Playable / established', capo: 4, resources: [] },
  { id: 'pasa-la-vida', title: 'Pasa La Vida (Albahaca)', genre: 'Flamenco', status: 'Playable / established', capo: 2, chords: ['C', 'G7', 'Am', 'D7'], notes: 'Sevillana', resources: [] },
  { id: 'volando-voy', title: 'Volando Voy', genre: 'Flamenco', status: 'Playable / established', capo: null, resources: [] },
  { id: 'gerudo-valley', title: 'Gerudo Valley', genre: 'Flamenco', status: 'Playable / established', capo: 0, chords: ['Fm', 'D', 'Em', 'C#'], resources: [] },
  { id: 'maruja-limon', title: 'Maruja Limón', genre: 'Flamenco', status: 'Playable / established', capo: null, resources: [] },
  { id: 'cielito-lindo', title: 'Cielito Lindo', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'prisionero-de-tus-brazos', title: 'Prisionero De Tus Brazos', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'lucio-vazquez', title: 'Lucio Vázquez', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'ya-viene-amaneciendo', title: 'Ya Viene Amaneciendo', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'mi-gusto-es', title: 'Mi Gusto Es', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'un-puno-de-tierra', title: 'Un Puño de Tierra', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'el-hijo-desobediente', title: 'El Hijo Desobediente', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'no-me-se-rajar', title: 'No Me Se Rajar', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'el-rey', title: 'El Rey', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'el-reloj', title: 'El Reloj', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [
    { kind: 'tutorial', title: 'El reloj · Mexican bolero guitar tutorial', url: 'https://www.youtube.com/watch?v=gX8DVysquiI' },
  ] },
  { id: 'esos-ojitos-negros', title: 'Esos Ojitos Negros', genre: 'Uncategorized', status: 'Playable / established', capo: null, resources: [
    { kind: 'reference', title: 'Esos Ojitos Negros · Dúo Dinámico', url: 'https://www.youtube.com/watch?v=5fiSkouW7gE' },
  ] },
  { id: 'el-cascabel', title: 'El Cascabel', genre: 'Uncategorized', status: 'Playable / established', capo: null, resources: [] },
  { id: 'los-machetes', title: 'Los Machetes', genre: 'Mexican/Latin', status: 'Playable / established', capo: null, resources: [] },
  { id: 'cortijo', title: 'Cortijo', genre: 'Flamenco', status: 'Playable / established', capo: null, resources: [] },
  { id: 'piel-canela', title: 'Piel Canela', genre: 'Uncategorized', status: 'Learning / needs polish', capo: null, resources: [] },
  { id: 'la-bikina', title: 'La Bikina', genre: 'Uncategorized', status: 'Learning / needs polish', capo: null, resources: [] },
  { id: 'la-cama-vacia', title: 'La Cama Vacía', genre: 'Uncategorized', status: 'Learning / needs polish', capo: null, resources: [] },
  { id: 'deja-que-salga-la-luna', title: 'Deja Que Salga La Luna', genre: 'Mexican/Latin', status: 'Learning / needs polish', capo: null, chords: ['Em', 'B7'], resources: [
    { kind: 'tutorial', title: 'Deja Que Salga La Luna · guitar tutorial', url: 'https://www.youtube.com/watch?v=vH8xY_eM_ig' },
  ] },
  { id: 'merceditas', title: 'Merceditas', genre: 'Mexican/Latin', status: 'Learning / needs polish', capo: null, resources: [
    { kind: 'reference', title: 'Mercedita · Grupo Querencia', url: 'https://www.youtube.com/watch?v=0WzTCWr_LGU' },
  ] },
  { id: 'malaguena', title: 'Malagueña', genre: 'Uncategorized', status: 'Learning / needs polish', capo: null, resources: [] },
  { id: 'etude-in-e-minor', title: 'Étude in E minor — Tárrega', genre: 'English/Other', status: 'Learning / needs polish', capo: null, resources: [
    { kind: 'reference', title: 'Étude in E minor · Tárrega', url: 'https://www.youtube.com/watch?v=Pr2UyQHcpG8' },
  ] },
  { id: 'pelea-de-gallos', title: 'Pelea de Gallos', genre: 'Uncategorized', status: 'Future queue', capo: null, resources: [] },
  { id: 'vive', title: 'Vive', genre: 'Uncategorized', status: 'Future queue', capo: null, resources: [] },
  { id: 'en-tu-pelo', title: 'En Tu Pelo', genre: 'Uncategorized', status: 'Future queue', capo: null, resources: [] },
  { id: 'malaguena-salerosa', title: 'Malagueña Salerosa', genre: 'Mexican/Latin', status: 'Future queue', capo: null, resources: [] },
  { id: 'lastima-que-seas-ajena', title: 'Lástima Que Seas Ajena', genre: 'Uncategorized', status: 'Future queue', capo: null, resources: [] },
  { id: 'pichak', title: 'Pichak', genre: 'Uncategorized', status: 'Future queue', capo: null, resources: [] },
];

export const guitarSongs: GuitarSong[] = sheetSongs.length
  ? sheetSongs as GuitarSong[]
  : seedSongs;

export function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let id: string | null = null;
    if (host === 'youtu.be') id = parsed.pathname.slice(1).split('/')[0];
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      id = parsed.searchParams.get('v') || (parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null);
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
