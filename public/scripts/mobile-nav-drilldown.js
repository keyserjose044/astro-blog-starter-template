(() => {
  const openFamilyRootsFromHash = () => {
    if (window.location.hash !== '#family-roots') return;

    const feature = document.querySelector('[data-about-photo-feature]');
    const toggle = feature?.querySelector('[data-where-toggle]');
    if (!(feature instanceof HTMLElement)) return;

    if (!document.getElementById('family-roots')) feature.id = 'family-roots';
    if (toggle instanceof HTMLElement && toggle.getAttribute('aria-expanded') !== 'true') toggle.click();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.requestAnimationFrame(() => {
      feature.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  };

  window.addEventListener('hashchange', openFamilyRootsFromHash);

  const setup = () => {
    openFamilyRootsFromHash();
    const menu = document.querySelector('.mobile-nav .nav-toggle');
    const panel = menu?.querySelector('.menu-panel');
    const summary = menu?.querySelector('summary');
    const header = menu?.closest('.site-header');
    if (!menu || !panel || !summary || !header || menu.dataset.ready) return;
    menu.dataset.ready = 'true';
    const mobile = window.matchMedia('(max-width: 1000px)');

    const placePanel = () => {
      panel.style.setProperty('--mobile-nav-top', Math.max(0, header.getBoundingClientRect().bottom) + 'px');
    };
    const sync = () => {
      if (!mobile.matches) menu.open = false;
      document.documentElement.classList.toggle('mobile-nav-open', menu.open);
      summary.setAttribute('aria-label', menu.open ? 'Close menu' : 'Open menu');
      if (menu.open) {
        summary.focus({ preventScroll: true });
        placePanel();
        panel.scrollTop = 0;
      }
    };
    const close = () => {
      menu.open = false;
      summary.focus({ preventScroll: true });
    };

    menu.addEventListener('toggle', sync);
    sync();

    panel.addEventListener('click', event => {
      if (event.target === panel) return close();
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      menu.open = false;
      // A second tap after manually closing Family Roots won't fire hashchange.
      if (link.hash === '#family-roots' && link.href === window.location.href) {
        window.requestAnimationFrame(openFamilyRootsFromHash);
      }
    });

    window.addEventListener('resize', () => {
      if (!menu.open) return;
      if (mobile.matches) placePanel();
      else menu.open = false;
    }, { passive: true });

    menu.addEventListener('keydown', event => {
      if (!menu.open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
      if (event.key !== 'Tab') return;
      const last = panel.querySelector('.contact-btn');
      if (!last) return;
      if (event.shiftKey && document.activeElement === summary) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        summary.focus();
      }
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
  document.addEventListener('astro:page-load', setup);
})();
