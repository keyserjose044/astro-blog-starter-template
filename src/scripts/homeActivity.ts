import type { mountActivityExplorer } from './statsExplorerV2';

type Explorer = NonNullable<Awaited<ReturnType<typeof mountActivityExplorer>>>;

export function initHomeActivity(panel: HTMLDetailsElement, snapshot: HTMLElement) {
  const mobile = matchMedia('(max-width: 700px)');
  const summary = panel.querySelector('summary')!;
  const host = panel.querySelector<HTMLElement>('[data-chart-host]')!;
  const retry = panel.querySelector<HTMLButtonElement>('[data-retry]')!;
  const stats = panel.querySelector<HTMLAnchorElement>('[data-stats-link]')!;
  const picker = snapshot.querySelector<HTMLInputElement>('input[type=date]')!;
  let explorer: Explorer | undefined;
  let loading = false;
  let selection: URL | undefined;

  function openDay(date: string) {
    if (picker.disabled || date < picker.min || date > picker.max) {
      location.href = '/stats/?date=' + date + '#daily';
      return;
    }
    snapshot.dispatchEvent(new CustomEvent('snapshot-date', { detail: date }));
    picker.focus({ preventScroll: true });
    snapshot.scrollIntoView({ block: 'start' });
  }

  function selectMetric(url: URL) {
    explorer?.select(
      url.searchParams.get('metric') || 'guitar',
      Number(url.searchParams.get('year')),
      url.searchParams.get('range') === 'lifetime' ? 'lifetime' : 'year',
    );
  }

  async function load() {
    if (loading || explorer || !panel.open) return;
    loading = true;
    retry.hidden = true;
    host.setAttribute('aria-busy', 'true');
    const status = document.createElement('p');
    status.className = 'sev2-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Loading activities…';
    host.replaceChildren(status);
    try {
      const [{ mountActivityExplorer }] = await Promise.all([
        import('./statsExplorerV2'), import('../styles/stats-explorer-v2.css'),
      ]);
      const initial = selection ?? new URL('/stats/#graphs', location.origin);
      if (!selection && picker.value) initial.searchParams.set('year', picker.value.slice(0, 4));
      status.remove();
      explorer = await mountActivityExplorer(host, {
        initial, onDay: openDay, onChange: url => { stats.href = url.href; },
      });
      // Keep reset beside the other actions instead of reserving a toolbar row.
      const reset = host.querySelector('[data-sev2-reset]');
      if (reset) stats.before(reset);
      // Another metric may have been tapped while the public archive was loading.
      if (selection && selection !== initial) selectMetric(selection);
      selection = undefined;
    } catch {
      status.textContent = 'The graph couldn’t load. Try again or open Stats.';
      host.replaceChildren(status);
      retry.hidden = false;
      if (selection) stats.href = selection.href;
    } finally {
      host.removeAttribute('aria-busy');
      loading = false;
    }
  }

  function openExplorer(url: URL) {
    panel.open = true;
    if (explorer) selectMetric(url);
    else {
      selection = url;
      stats.href = url.href;
      void load();
    }
    summary.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }

  panel.addEventListener('explore-metric', event => {
    event.preventDefault();
    openExplorer((event as CustomEvent<URL>).detail);
  });
  snapshot.querySelectorAll<HTMLAnchorElement>('.metrics a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openExplorer(new URL(link.href));
    });
  });
  panel.addEventListener('toggle', () => {
    if (panel.open && !explorer && retry.hidden) void load();
  });
  retry.addEventListener('click', load);
  panel.querySelector('[data-collapse]')!.addEventListener('click', () => {
    panel.open = false;
    summary.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
  });

  // An open chart may have been measured while hidden by rotation or a closed panel.
  let width = 0;
  const resize = new ResizeObserver(([entry]) => {
    const next = entry.contentRect.width;
    if (next && width !== next && panel.open) explorer?.render();
    width = next;
  });
  resize.observe(host);
  const syncViewport = () => { if (!mobile.matches) { panel.open = true; void load(); } };
  mobile.addEventListener("change", syncViewport);
  syncViewport();
  if (panel.open) void load();
}
