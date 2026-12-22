// Each round uses one date from the public Daily Archive and the published
// album and book snapshots. Titles omit upload labels and release years.
export const archiveYearRounds = [
  {
    date: '2025-05-15',
    album: { title: 'My Favorite Tune', artist: 'Ryo Fukui', href: 'https://youtu.be/XXKh50tgnGw' },
    book: { title: 'Pride and Prejudice', author: 'Jane Austen', href: 'https://www.goodreads.com/book/show/129915654-pride-prejudice' },
    guitarMinutes: 25,
  },
  {
    date: '2024-11-21',
    album: { title: 'Journey to the Centre of the Earth', artist: 'Rick Wakeman', href: 'https://www.youtube.com/watch?v=9HVDIPmbCnE' },
    book: { title: 'Journey to the Center of the Earth', author: 'Jules Verne', href: 'https://www.goodreads.com/book/show/32829.Journey_to_the_Center_of_the_Earth' },
    guitarMinutes: 20,
  },
  {
    date: '2026-06-14',
    album: { title: 'The Queen Is Dead', artist: 'The Smiths', href: 'https://www.youtube.com/watch?v=UL6dq4jm34E' },
    book: { title: 'Holes', author: 'Louis Sacher', href: 'https://www.goodreads.com/book/show/38709.Holes' },
    guitarMinutes: 70,
  },
] as const;

export const archiveYearChoices = [2023, 2024, 2025, 2026] as const;
