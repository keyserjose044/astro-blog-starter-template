export function initBlog() {
  const main = document.querySelector<HTMLElement>('main.blog-main');
  if (!main) return;
  const mobile = matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const upcoming = main.querySelector<HTMLButtonElement>('.phone-upcoming')!;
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
  let mode = 'all';
  let reading = false;

  const render = () => {
    const start = mobile.matches && mode === 'start';
    if (reading !== start) {
      // Preserve the same order for keyboard navigation and the visible guides.
      list.append(...(start ? readingOrder : articles));
      reading = start;
    }
    main.dataset.reading = String(start);
    search.placeholder = mobile.matches ? 'Search posts' : 'Search more posts';
    const query = normalize(search.value);
    let total = 0;
    for (const item of articles) {
      const inArchive = mobile.matches || !!linkedQuery || !item.hasAttribute('data-starter');
      const inTopic = start ? !!item.dataset.step : mode === 'all' || item.dataset.tags?.split('|').includes(mode);
      const text = normalize(item.dataset.search || '');
      const matches = mobile.matches ? query.split(/\s+/).every(word => text.includes(word)) : text.includes(query);
      item.hidden = !(inArchive && inTopic && matches);
      if (!item.hidden) total++;
    }
    count.textContent = total + (total === 1 ? ' post' : ' posts');
    const guidesOnly = !mobile.matches && !linkedQuery && articles.every(el => el.hasAttribute('data-starter'));
    empty.style.display = total || guidesOnly ? 'none' : 'block';
    modes.forEach(button => button.setAttribute('aria-pressed', String(mode === button.dataset.mode)));
    chips.forEach(button => {
      const active = mode === button.dataset.filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    topic.value = start ? 'all' : mode;
    const filtered = topic.value !== 'all' && !!topic.value;
    topicName.textContent = filtered ? topic.selectedOptions[0].textContent : 'Topics';
    topicName.parentElement!.classList.toggle('selected', filtered);
  };

  function select(value = 'all') {
    mode = value;
    render();
  }
  function reset() {
    search!.value = '';
    select();
    search!.focus();
  }

  search.addEventListener('input', render);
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
  mobile.addEventListener('change', () => select());
  window.addEventListener('pageshow', render);
  render();
}
