import { getDailyMeta, getYears } from '../utils/dailyData';
import { bindStatsDisclosures } from './statsDisclosures';

async function getArchive() {
  const meta = await getDailyMeta();
  if (!meta.availableYears.length) throw new Error('No archive years');
  const records = await getYears(meta.availableYears);
  if (!records.length) throw new Error('No archive records');
  return { meta, records };
}

async function populate(host: HTMLElement, body: HTMLElement, template: HTMLTemplateElement) {
  if (host.id === 'home-patterns') {
    const [{ bindCompareViews, mountPatterns }, { meta, records }] = await Promise.all([
      import('./statsSupportRuntime'), getArchive(), import('../styles/stats-support-runtime.css'),
    ]);
    body.replaceChildren(template.content.cloneNode(true));
    const card = body.querySelector<HTMLElement>('.stats-compare')!;
    bindCompareViews(card, false);
    mountPatterns(card, records, meta);
  } else {
    const [{ mountRecords }, { mountMilestones }, { records }] = await Promise.all([
      import('./statsRecordsRuntime'), import('./statsMilestonesRuntime'), getArchive(),
      import('../styles/stats-records-runtime.css'), import('../styles/stats-milestones-runtime.css'),
    ]);
    body.replaceChildren(template.content.cloneNode(true));
    const card = body.querySelector<HTMLElement>('.stats-lifetime')!;
    mountRecords(card, records);
    mountMilestones(card, records);
  }
}

export function initHomePanels(root: HTMLElement) {
  const buttons = root.querySelectorAll<HTMLButtonElement>('.panel-switch button');
  bindStatsDisclosures(root);
  buttons.forEach(button => {
    const host = root.querySelector<HTMLElement>('#' + button.getAttribute('aria-controls'))!;
    const body = host.querySelector<HTMLElement>('[data-panel-content]')!;
    const template = body.querySelector('template')!;
    const load = async () => {
      if (host.dataset.state === 'ready' || host.dataset.state === 'loading') return;
      host.dataset.state = 'loading';
      const status = document.createElement('div');
      status.className = 'panel-status';
      status.setAttribute('role', 'status');
      status.textContent = 'Loading ' + button.textContent!.trim().toLowerCase() + '…';
      body.replaceChildren(status);
      try {
        await populate(host, body, template);
        host.dataset.state = 'ready';
      } catch {
        host.dataset.state = 'error';
        status.textContent = 'The archive couldn’t load.';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Try again';
        retry.addEventListener('click', load);
        const fallback = document.createElement('a');
        fallback.href = host.id === 'home-patterns' ? '/stats/#hobby-time' : '/stats/#personal-records';
        fallback.textContent = 'Open Stats →';
        status.append(retry, fallback);
        body.replaceChildren(status);
      }
    };

    const desktop = matchMedia("(min-width: 701px)");
    const syncDesktop = () => {
      if (desktop.matches || host.id === "home-patterns") { host.hidden = false; button.setAttribute("aria-expanded", "true"); void load(); }
      else { host.hidden = true; button.setAttribute("aria-expanded", "false"); }
    };
    desktop.addEventListener("change", syncDesktop);
    syncDesktop();
    button.addEventListener('click', () => {
      if (desktop.matches) return;
      const opening = host.hidden;
      buttons.forEach(item => {
        const active = opening && item === button;
        item.setAttribute('aria-expanded', String(active));
        root.querySelector<HTMLElement>('#' + item.getAttribute('aria-controls'))!.hidden = !active;
      });
      if (opening) {
        void load();
        root.scrollIntoView({ block: 'start' });
      }
    });
  });

  root.addEventListener('click', event => {
    const target = (event.target as Element).closest<HTMLElement>('[data-open-metric]');
    const key = target?.dataset.openMetric;
    if (!key) return;
    event.preventDefault();
    const activity = document.querySelector('[data-home-activity]');
    const url = new URL('/stats/?view=monthly&range=lifetime#graphs', location.origin);
    url.searchParams.set('metric', key);
    const handled = activity && !activity.dispatchEvent(new CustomEvent('explore-metric', {
      detail: url, cancelable: true,
    }));
    if (!handled) location.href = url.href;
  });
}
