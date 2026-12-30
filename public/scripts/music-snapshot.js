// The listening log, repeated listens and titles all read the same snapshot.
let pending;

export function loadMusicSnapshot() {
  if (!pending) {
    pending = fetch(new URL('../data/music-listening.json', import.meta.url), {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    }).then(response => {
      if (!response.ok) throw new Error(`Music snapshot returned ${response.status}`);
      return response.json();
    }).catch(error => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}
