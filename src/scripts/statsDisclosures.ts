export function bindStatsDisclosures(root: Document | HTMLElement) {
  root.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-mobile-disclosure]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('aria-controls') || '');
    if (!target) return;
    const expanded = target.classList.toggle('is-expanded');
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? button.dataset.labelClose || 'Show less' : button.dataset.labelOpen || 'Show more';
  });
}
