// Expand the existing weekly schedule on phones, leaving desktop notes visible.
export function initDanceClasses() {
  const context = document.querySelector<HTMLElement>('.pursuit-page--dance .pursuits-context');
  if (!context) return;
  context.querySelectorAll('article').forEach((card, i) => {
    const note = card.querySelector('p')!;
    note.id = 'dance-class-' + i;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dance-class-toggle';
    button.setAttribute('aria-label', card.querySelector('span')!.textContent + ' ' + card.querySelector('h3')!.textContent);
    button.setAttribute('aria-controls', note.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    });
    note.before(button);
  });
}
