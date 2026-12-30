export function initBlog() {
  const main = document.querySelector<HTMLElement>('main.blog-main');
  if (!main) return;
  const mobile = matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const upcoming = main.querySelector<HTMLButtonElement>('.phone-upcoming')!;
  const setUpcomingDefault = () => upcoming.setAttribute('aria-expanded', String(!mobile.matches));
  setUpcomingDefault();
  mobile.addEventListener('change', setUpcomingDefault);
  upcoming.addEventListener('click', () => {
    upcoming.setAttribute('aria-expanded', String(upcoming.getAttribute('aria-expanded') !== 'true'));
  });
  main.dataset.enhanced = 'true';

  const search = main.querySelector<HTMLInputElement>('#q');
  const list = main.querySelector<HTMLUListElement>('#grid');
  if (!search || !list) return;
  const count = main.querySelector<HTMLElement>('[data-result-count]')!;
  const empty = main.querySelector<HTMLElement>('#empty')!;
  const topic = main.querySelector<HTMLSelectElement>('[data-topic]')!;
  const topicName = main.querySelector<HTMLElement>('[data-topic-name]')!;
  const modes = main.querySelectorAll<HTMLButtonElement>('[data-mode]');
  const chips = main.querySelectorAll<HTMLButtonElement>('[data-filter]');
  const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const articles = Array.from(list.querySelectorAll<HTMLElement>('[data-search]'));
  const guides = articles.filter(el => el.dataset.step).sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step));
  const readingOrder = [...guides, ...articles.filter(el => !el.dataset.step)];
  const linkedQuery = new URLSearchParams(location.search).get('q')?.trim();
  if (linkedQuery) {
    search.value = linkedQuery;
    main.setAttribute('data-search-entry', '');
  }
  function linkedMode() {
    const view = new URLSearchParams(location.search).get('view');
    if (view === 'start' && mobile.matches) return view;
    return view && Array.from(chips).some(chip => chip.dataset.filter === view) ? view : 'all';
  }
  let mode = linkedMode();
  let reading = false;

  const render = () => {
    const start = mobile.matches && mode === 'start';
    const showGuidesFirst = !mobile.matches || start;
    if (reading !== showGuidesFirst) {
      // Preserve the same order for keyboard navigation and the visible guides.
      list.append(...(showGuidesFirst ? readingOrder : articles));
      reading = showGuidesFirst;
    }
    main.dataset.reading = String(start);
    search.placeholder = 'Search posts';
    const query = normalize(search.value);
    let total = 0;
    for (const item of articles) {
      const inTopic = start ? !!item.dataset.step : mode === 'all' || item.dataset.tags?.split('|').includes(mode);
      const text = normalize(item.dataset.search || '');
      const matches = query.split(/\s+/).every(word => text.includes(word));
      item.hidden = !(inTopic && matches);
      if (!item.hidden) total++;
    }
    count.textContent = total + (total === 1 ? ' post' : ' posts');
    empty.style.display = total ? 'none' : 'block';
    modes.forEach(button => button.setAttribute('aria-pressed', String(mode === button.dataset.mode)));
    chips.forEach(button => {
      const active = mode === button.dataset.filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    topic.value = ['stories','essays'].includes(mode) ? 'all' : mode;
    const filtered = topic.value !== 'all' && !!topic.value;
    topicName.textContent = filtered ? topic.selectedOptions[0].textContent : 'Topics';
    topicName.parentElement!.classList.toggle('selected', filtered);
  };

  function select(value = 'all') {
    const url = new URL(location.href);
    if (value !== 'all') url.searchParams.set('view', value);
    else url.searchParams.delete('view');
    if (search?.value.trim()) url.searchParams.set('q', search.value.trim());
    else url.searchParams.delete('q');
    history.replaceState(history.state, '', url);
    mode = value;
    render();
  }
  function reset() {
    search!.value = '';
    select();
    search!.focus();
  }

  search.addEventListener('input', () => select(mode));
  modes.forEach(button => button.addEventListener('click', () => select(button.dataset.mode)));
  chips.forEach(button => button.addEventListener('click', () => select(button.dataset.filter)));
  topic.addEventListener('change', () => select(topic.value));
  main.querySelector('[data-reset]')?.addEventListener('click', reset);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (event.target === search || event.target === document.body)) reset();
    if (event.key === '/' && event.target === document.body) {
      event.preventDefault();
      search.focus();
    }
  });
  mobile.addEventListener('change', () => mode === 'start' ? select() : render());
  window.addEventListener('pageshow', render);
  render();
}
