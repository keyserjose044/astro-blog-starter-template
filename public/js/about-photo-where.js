(() => {
  if (typeof document === 'undefined') return;

  document.querySelectorAll('[data-about-photo-feature]').forEach((feature) => {
    const toggle = feature.querySelector('[data-where-toggle]');
    const panel = feature.querySelector('[data-where-panel]');
    const close = feature.querySelector('[data-where-close]');
    if (!toggle || !panel) return;

    const dad = panel.querySelector('[aria-labelledby="family-roots-dad-title"]');
    const mom = panel.querySelector('[aria-labelledby="family-roots-mom-title"]');
    const dadRoute = dad?.querySelector('.about-photo-roots-branch-route');
    const momRoute = mom?.querySelector('.about-photo-roots-branch-route');

    if (dadRoute) dadRoute.textContent = 'Amarillas de Esparza, Asientos, Aguascalientes, México';
    if (momRoute) momRoute.textContent = 'Colonia Progreso, Matamoros, Tamaulipas, México';

    const rootsDetails = [
      [dad, {
        galleryTitle: 'Life in Amarillas',
        gallerySubtitle: 'Family photographs and scenes from Amarillas de Esparza will live here.',
        places: [
          {
            url: 'https://es.wikipedia.org/wiki/M%C3%A9xico',
            source: 'wiki',
            population: 'POP. 126,014,024 · 2020 CENSUS',
            populationTitle: 'National population, 2020 Census (INEGI).',
          },
          {
            url: 'https://es.wikipedia.org/wiki/Aguascalientes',
            source: 'wiki',
            population: 'POP. 1,425,607 · 2020 CENSUS',
            populationTitle: 'State population, 2020 Census.',
          },
          {
            url: 'https://es.wikipedia.org/wiki/Municipio_de_Asientos',
            source: 'wiki',
            population: 'POP. 51,536 · 2020 CENSUS',
            populationTitle: 'Municipality population, 2020 Census.',
          },
          {
            url: 'https://mexico.pueblosamerica.com/i/amarillas-de-esparza-amarillas/',
            source: 'external',
            population: 'POP. 826 · 2020 CENSUS',
            populationTitle: 'Locality population, 2020 Census data reported from INEGI.',
          },
        ],
        slides: [
          ['Charreada', 'Local traditions and the scenes around them.'],
          ['Chapel', 'The chapel and landmarks that give the town its sense of place.'],
          ['Grandparents’ store', 'A family place directly tied to Dad’s side.'],
        ],
      }],
      [mom, {
        galleryTitle: 'Life in Colonia Progreso',
        gallerySubtitle: 'Family photographs and neighborhood scenes from Matamoros will live here.',
        places: [
          {
            url: 'https://es.wikipedia.org/wiki/M%C3%A9xico',
            source: 'wiki',
            population: 'POP. 126,014,024 · 2020 CENSUS',
            populationTitle: 'National population, 2020 Census (INEGI).',
          },
          {
            url: 'https://es.wikipedia.org/wiki/Tamaulipas',
            source: 'wiki',
            population: 'POP. 3,527,735 · 2020 CENSUS',
            populationTitle: 'State population, 2020 Census.',
          },
          {
            url: 'https://es.wikipedia.org/wiki/Heroica_Matamoros',
            source: 'wiki',
            population: 'POP. 510,739 · 2020 CENSUS',
            populationTitle: 'Heroica Matamoros city population, 2020 Census.',
          },
          {
            url: 'https://www.marketdatamexico.com/es/article/Perfil-sociodemografico-Colonia-Progreso-Matamoros-Tamaulipas',
            source: 'external',
            population: '≈251 RESIDENTS · EST.',
            populationTitle: 'Neighborhood estimate based on INEGI data; not presented as a census-locality total.',
          },
        ],
        slides: [
          ['Neighborhood', 'Street scenes and the physical setting Mom knew.'],
          ['Family home', 'The home and nearby places connected to Mom’s family.'],
          ['Family memory', 'Photographs that connect the neighborhood to the people who lived there.'],
        ],
      }],
    ];

    const setupGallery = (branch, details) => {
      const list = branch?.querySelector('.about-photo-where-steps');
      if (!branch || !list || branch.querySelector('[data-roots-gallery]')) return;

      const steps = Array.from(list.children).filter((child) => child.classList.contains('about-photo-where-step'));

      steps.slice(0, 4).forEach((step, index) => {
        const place = details.places[index];
        const name = step.querySelector('.about-photo-where-name');
        if (!place || !name) return;

        const visibleName = name.textContent.trim();
        const link = document.createElement('a');
        link.className = 'about-photo-where-place-link';
        link.href = place.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = place.source === 'wiki'
          ? `Read about ${visibleName} on Wikipedia`
          : `Learn more about ${visibleName}`;
        link.textContent = visibleName;

        const source = document.createElement('span');
        source.className = 'about-photo-place-source';
        source.dataset.source = place.source;
        source.setAttribute('aria-hidden', 'true');
        source.textContent = place.source === 'wiki' ? 'W' : '↗';
        link.appendChild(source);
        name.replaceChildren(link);

        if (place.population) {
          const population = document.createElement('span');
          population.className = 'about-photo-where-population';
          population.textContent = place.population;
          if (place.populationTitle) population.title = place.populationTitle;
          name.insertAdjacentElement('afterend', population);
        }
      });

      if (steps.length > 4) steps.slice(4).forEach((step) => step.remove());

      const gallery = document.createElement('section');
      gallery.className = 'about-photo-roots-gallery';
      gallery.dataset.rootsGallery = '';
      gallery.setAttribute('aria-label', `${details.galleryTitle} photo gallery`);

      const galleryHead = document.createElement('div');
      galleryHead.className = 'about-photo-roots-gallery-head';

      const galleryCopy = document.createElement('div');
      const kicker = document.createElement('span');
      kicker.className = 'about-photo-roots-gallery-kicker';
      kicker.textContent = 'The place beyond the map';
      const title = document.createElement('h4');
      title.className = 'about-photo-roots-gallery-title';
      title.textContent = details.galleryTitle;
      const subtitle = document.createElement('p');
      subtitle.className = 'about-photo-roots-gallery-subtitle';
      subtitle.textContent = details.gallerySubtitle;
      galleryCopy.append(kicker, title, subtitle);

      const playToggle = document.createElement('button');
      playToggle.className = 'about-photo-roots-gallery-toggle';
      playToggle.type = 'button';
      playToggle.dataset.galleryToggle = '';
      playToggle.textContent = '⏸ Pause';
      playToggle.setAttribute('aria-label', `Pause ${details.galleryTitle} slideshow`);
      galleryHead.append(galleryCopy, playToggle);

      const viewport = document.createElement('div');
      viewport.className = 'about-photo-roots-gallery-viewport';
      viewport.dataset.galleryViewport = '';
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'group');
      viewport.setAttribute('aria-label', `${details.galleryTitle} slides; use left and right arrow keys to browse`);

      const track = document.createElement('div');
      track.className = 'about-photo-roots-gallery-track';
      track.dataset.galleryTrack = '';

      details.slides.forEach(([slideTitle, slideCopy], index) => {
        const slide = document.createElement('article');
        slide.className = 'about-photo-roots-gallery-slide';
        slide.dataset.gallerySlide = String(index);
        slide.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');

        const caption = document.createElement('div');
        caption.className = 'about-photo-roots-gallery-caption';
        const strong = document.createElement('strong');
        strong.textContent = slideTitle;
        const copy = document.createElement('span');
        copy.textContent = slideCopy;
        caption.append(strong, copy);
        slide.appendChild(caption);
        track.appendChild(slide);
      });

      const previous = document.createElement('button');
      previous.className = 'about-photo-roots-gallery-arrow';
      previous.type = 'button';
      previous.dataset.galleryPrev = '';
      previous.setAttribute('aria-label', `Previous ${details.galleryTitle} photo`);
      previous.textContent = '‹';

      const next = document.createElement('button');
      next.className = 'about-photo-roots-gallery-arrow';
      next.type = 'button';
      next.dataset.galleryNext = '';
      next.setAttribute('aria-label', `Next ${details.galleryTitle} photo`);
      next.textContent = '›';

      viewport.append(track, previous, next);

      const foot = document.createElement('div');
      foot.className = 'about-photo-roots-gallery-foot';
      const status = document.createElement('span');
      status.className = 'about-photo-roots-gallery-status';
      status.dataset.galleryStatus = '';
      status.setAttribute('aria-live', 'polite');

      const dots = document.createElement('div');
      dots.className = 'about-photo-roots-gallery-dots';
      details.slides.forEach(([slideTitle], index) => {
        const dot = document.createElement('button');
        dot.className = 'about-photo-roots-gallery-dot';
        dot.type = 'button';
        dot.dataset.galleryDot = String(index);
        dot.setAttribute('aria-label', `Show ${slideTitle}`);
        dot.setAttribute('aria-current', index === 0 ? 'true' : 'false');
        dots.appendChild(dot);
      });
      foot.append(status, dots);
      gallery.append(galleryHead, viewport, foot);
      branch.appendChild(gallery);

      const slides = Array.from(track.children);
      const dotButtons = Array.from(dots.children);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      let index = 0;
      let timer = 0;
      let userPaused = false;
      let inView = false;
      let pointerStart = null;

      const updateToggle = () => {
        const paused = userPaused || reducedMotion.matches;
        playToggle.textContent = paused ? '▶ Play' : '⏸ Pause';
        playToggle.setAttribute(
          'aria-label',
          `${paused ? 'Play' : 'Pause'} ${details.galleryTitle} slideshow`
        );
      };

      const stopTimer = () => {
        window.clearTimeout(timer);
        timer = 0;
      };

      const schedule = () => {
        stopTimer();
        if (userPaused || reducedMotion.matches || document.hidden || !inView || slides.length < 2) return;
        timer = window.setTimeout(() => {
          showSlide(index + 1);
        }, 6000);
      };

      const showSlide = (requested, { manual = false } = {}) => {
        if (!slides.length) return;
        index = (requested + slides.length) % slides.length;
        track.style.transform = `translateX(-${index * 100}%)`;
        slides.forEach((slide, slideIndex) => {
          slide.setAttribute('aria-hidden', slideIndex === index ? 'false' : 'true');
        });
        dotButtons.forEach((dot, dotIndex) => {
          dot.setAttribute('aria-current', dotIndex === index ? 'true' : 'false');
        });
        status.textContent = `${index + 1} / ${slides.length} · ${details.slides[index][0]}`;

        if (manual) {
          userPaused = true;
          updateToggle();
        }
        schedule();
      };

      previous.addEventListener('click', () => showSlide(index - 1, { manual: true }));
      next.addEventListener('click', () => showSlide(index + 1, { manual: true }));
      dotButtons.forEach((dot, dotIndex) => {
        dot.addEventListener('click', () => showSlide(dotIndex, { manual: true }));
      });

      playToggle.addEventListener('click', () => {
        userPaused = !userPaused;
        updateToggle();
        schedule();
      });

      viewport.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          showSlide(index - 1, { manual: true });
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          showSlide(index + 1, { manual: true });
        }
      });

      viewport.addEventListener('pointerdown', (event) => {
        pointerStart = event.clientX;
      }, { passive: true });

      viewport.addEventListener('pointerup', (event) => {
        if (pointerStart === null) return;
        const delta = event.clientX - pointerStart;
        pointerStart = null;
        if (Math.abs(delta) < 45) return;
        showSlide(index + (delta < 0 ? 1 : -1), { manual: true });
      }, { passive: true });

      viewport.addEventListener('pointercancel', () => {
        pointerStart = null;
      }, { passive: true });

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          inView = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.35);
          schedule();
        }, { threshold: [0, 0.35, 0.7] });
        observer.observe(gallery);
      } else {
        inView = true;
      }

      document.addEventListener('visibilitychange', schedule);
      reducedMotion.addEventListener?.('change', () => {
        updateToggle();
        schedule();
      });

      updateToggle();
      showSlide(0);
    };

    rootsDetails.forEach(([branch, details]) => setupGallery(branch, details));

    const googleMaps = [
      [dad, [
        {
          title: 'Interactive Google Map showing Dad’s Aguascalientes roots within México',
          query: 'Aguascalientes, Mexico',
          zoom: 5,
        },
        {
          title: 'Interactive Google Map of the State of Aguascalientes, México',
          query: 'Estado de Aguascalientes, México',
          zoom: 8,
        },
        {
          title: 'Interactive Google Map of Asientos, Aguascalientes, México',
          query: 'Asientos, Aguascalientes, Mexico',
          zoom: 10,
        },
        {
          title: 'Interactive Google Map centered on Amarillas de Esparza, Asientos, Aguascalientes, México',
          query: '22.045308,-102.013514',
          zoom: 14,
        },
      ]],
      [mom, [
        {
          title: 'Interactive Google Map showing Tamaulipas within northeastern México',
          query: 'Tamaulipas, Mexico',
          zoom: 5,
        },
        {
          title: 'Interactive Google Map outlining the State of Tamaulipas, México',
          query: 'Tamaulipas, Mexico',
          zoom: 7,
        },
        {
          title: 'Interactive Google Map of Heroica Matamoros, Tamaulipas, México',
          query: 'Heroica Matamoros, Tamaulipas, Mexico',
          zoom: 10,
        },
        {
          title: 'Interactive Google Map of Progreso, 87440 Matamoros, Tamaulipas, México',
          query: 'Progreso, 87440 Matamoros, Tamaulipas, Mexico',
          zoom: 16,
        },
      ]],
    ];

    // All maps are available, but only the deliberately selected one can load.
    // This avoids both the old stack of iframes and accidental touch navigation.
    let activeMap = null;
    const unloadMap = () => {
      if (!activeMap) return;
      activeMap.querySelector('.about-photo-map-frame')?.remove();
      const button = activeMap.querySelector('[data-load-root-map]');
      if (button) button.hidden = false;
      activeMap = null;
    };

    googleMaps.forEach(([branch, maps]) => {
      branch?.querySelectorAll('.about-photo-map-slot').forEach((slot, index) => {
        const map = maps[index];
        if (!map) return;
        const src = new URL('https://maps.google.com/maps');
        src.search = new URLSearchParams({ hl: 'en', q: map.query, z: map.zoom, t: 'k', output: 'embed' });
        slot.removeAttribute('data-map-label');
        slot.removeAttribute('role');
        slot.removeAttribute('aria-label');
        slot.classList.add('about-photo-map-slot--live', 'about-photo-map-slot--google');
        slot.replaceChildren();
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'about-photo-root-map-load';
        button.dataset.loadRootMap = '';
        button.textContent = 'Load interactive map';
        button.setAttribute('aria-label', `Load ${map.title}`);
        slot.append(button);
        const external = document.createElement('a');
        external.className = 'about-photo-root-map-external';
        external.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map.query)}`;
        external.target = '_blank';
        external.rel = 'noopener noreferrer';
        external.textContent = 'Open in Google Maps ↗';
        slot.insertAdjacentElement('afterend', external);
        button.addEventListener('click', () => {
          if (panel.hidden || slot.closest('[hidden]')) return;
          unloadMap();
          const frame = document.createElement('iframe');
          frame.className = 'about-photo-map-frame';
          frame.src = src.toString();
          frame.dataset.mapSrc = src.toString();
          frame.title = map.title;
          frame.referrerPolicy = 'no-referrer-when-downgrade';
          frame.setAttribute('allowfullscreen', '');
          button.hidden = true;
          slot.append(frame);
          activeMap = slot;
          frame.focus({ preventScroll: true });
        });
      });
    });

    // The four geographic levels and photo gallery share a single detail area.
    const addPlaceSelector = (branch, key) => {
      if (!branch) return;
      const steps = [...branch.querySelectorAll('.about-photo-where-step')];
      const gallery = branch.querySelector('[data-roots-gallery]');
      const views = [...steps, gallery].filter(Boolean);
      const selector = document.createElement('div');
      selector.className = 'about-photo-roots-places';
      selector.setAttribute('role', 'tablist');
      selector.setAttribute('aria-label', 'Choose a place or photo gallery');
      const buttons = views.map((view, index) => {
        const button = document.createElement('button');
        button.className = 'about-photo-root-place';
        button.type = 'button';
        button.id = `family-root-${key}-tab-${index}`;
        button.dataset.rootPlace = String(index);
        button.setAttribute('role', 'tab');
        view.id = `family-root-${key}-view-${index}`;
        // Each card remains the detail for its corresponding place.
        view.setAttribute('role', 'tabpanel');
        view.setAttribute('aria-labelledby', button.id);
        button.setAttribute('aria-controls', view.id);
        const level = document.createElement('small');
        level.textContent = index < steps.length ? view.querySelector('.about-photo-where-level').textContent.trim() : 'Gallery';
        const name = document.createElement('strong');
        name.textContent = index < steps.length ? view.querySelector('.about-photo-where-place-link').firstChild.textContent.trim() : 'Life beyond the map';
        button.append(level, name);
        selector.append(button);
        return button;
      });
      const list = branch.querySelector('.about-photo-where-steps');
      list.before(selector);
      const select = (index, focus = false) => {
        // Selecting a different view closes its predecessor's live map.
        unloadMap();
        views.forEach((view, i) => {
          view.hidden = i !== index;
          const button = buttons[i];
          button.setAttribute('aria-selected', String(i === index));
          button.tabIndex = i === index ? 0 : -1;
        });
        list.hidden = index >= steps.length;
        if (focus) buttons[index].focus({ preventScroll: true });
      };
      buttons.forEach((button, index) => {
        button.addEventListener('click', () => {
          if (button.getAttribute('aria-selected') !== 'true') select(index);
        });
        button.addEventListener('keydown', event => {
          const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
          if (!keys.includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
            (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
          select(next, true);
        });
      });
      select(0);
    };
    addPlaceSelector(dad, 'dad');
    addPlaceSelector(mom, 'mom');

    /*
      Mobile browsers can restore this page from the back/forward cache after the
      Google Maps link inside an embed opens the Maps app/page. Cross-origin
      iframes are sometimes restored as blank rectangles. Rebuild the map srcs
      only after the page itself has actually been hidden, so ordinary panning
      and zooming inside an embed are left alone.
    */
    let mapsNeedRestore = false;
    let restoreTimer = 0;

    const activeElementIsMap = () =>
      document.activeElement instanceof HTMLIFrameElement &&
      document.activeElement.classList.contains('about-photo-map-frame');

    const restoreMapFrames = () => {
      if (!mapsNeedRestore) return;
      mapsNeedRestore = false;
      window.clearTimeout(restoreTimer);

      const frames = panel.querySelectorAll('.about-photo-map-frame[data-map-src]');
      frames.forEach((frame) => {
        const src = frame.dataset.mapSrc;
        if (!src) return;
        frame.setAttribute('src', 'about:blank');
        window.requestAnimationFrame(() => frame.setAttribute('src', src));
      });
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (activeElementIsMap()) mapsNeedRestore = true;
        return;
      }

      if (mapsNeedRestore) {
        restoreTimer = window.setTimeout(restoreMapFrames, 120);
      }
    });

    window.addEventListener('pagehide', () => {
      if (activeElementIsMap()) mapsNeedRestore = true;
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted && mapsNeedRestore) {
        restoreTimer = window.setTimeout(restoreMapFrames, 120);
      }
    });

    panel.querySelector('.about-photo-map-credit')?.remove();

    const head = panel.querySelector('.about-photo-where-head');
    if (head && !head.querySelector('.about-photo-mexico-mark')) {
      const mark = document.createElement('div');
      mark.className = 'about-photo-mexico-mark';
      mark.setAttribute('aria-label', 'México');

      const outline = document.createElement('img');
      outline.className = 'about-photo-mexico-outline';
      outline.src = 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Mexico_template.svg?width=180';
      outline.alt = 'Outline map of México';
      outline.loading = 'lazy';
      outline.decoding = 'async';

      const flag = document.createElement('img');
      flag.className = 'about-photo-mexico-flag';
      flag.src = 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Flag_of_Mexico.svg?width=120';
      flag.alt = 'Flag of México';
      flag.loading = 'lazy';
      flag.decoding = 'async';

      mark.append(outline, flag);
      head.insertBefore(mark, close);
    }

    const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)');
    const desktopRoots = window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)');
    let touchGuardTimer = 0;
    let activeBranch = 'dad';
    let branchTabs = null;
    let branchButtons = [];

    if (dad && mom && head) {
      dad.id = dad.id || 'family-roots-dad-panel';
      mom.id = mom.id || 'family-roots-mom-panel';

      branchTabs = document.createElement('div');
      branchTabs.className = 'about-photo-roots-tabs';
      branchTabs.dataset.rootsTabs = '';
      branchTabs.setAttribute('role', 'tablist');
      branchTabs.setAttribute('aria-label', 'Choose a family branch');

      [
        ['dad', 'Dad’s side', dad],
        ['mom', 'Mom’s side', mom],
      ].forEach(([key, label, branch]) => {
        const button = document.createElement('button');
        button.className = 'about-photo-roots-tab';
        button.type = 'button';
        button.dataset.rootsTab = key;
        button.id = `family-roots-${key}-tab`;
        branch.setAttribute('role', 'tabpanel');
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', branch.id);
        button.textContent = label;
        branchTabs.appendChild(button);
        branchButtons.push(button);
      });

      head.insertAdjacentElement('afterend', branchTabs);
    }

    const syncBranchView = ({ focus = false } = {}) => {
      if (!dad || !mom || !branchTabs) return;

      branchTabs.hidden = false;

      [['dad', dad], ['mom', mom]].forEach(([key, branch]) => {
        const selected = key === activeBranch;
        branch.hidden = !selected;
        branch.setAttribute('aria-hidden', selected ? 'false' : 'true');
      });

      branchButtons.forEach((button) => {
        const selected = button.dataset.rootsTab === activeBranch;
        button.setAttribute('aria-selected', selected ? 'true' : 'false');
        button.tabIndex = selected ? 0 : -1;
        if (focus && selected) button.focus({ preventScroll: true });
      });
    };

    branchButtons.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (activeBranch !== button.dataset.rootsTab) unloadMap();
        activeBranch = button.dataset.rootsTab || 'dad';
        syncBranchView();
      });

      button.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();

        let nextIndex = index;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + branchButtons.length) % branchButtons.length;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % branchButtons.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = branchButtons.length - 1;

        if (activeBranch !== branchButtons[nextIndex].dataset.rootsTab) unloadMap();
        activeBranch = branchButtons[nextIndex].dataset.rootsTab || 'dad';
        syncBranchView({ focus: true });
      });
    });

    syncBranchView();

    const releaseTouchGuard = () => {
      window.clearTimeout(touchGuardTimer);
      delete panel.dataset.touchGuard;
    };

    const guardMapsFromOpeningTap = () => {
      if (!coarsePointer.matches) return;
      window.clearTimeout(touchGuardTimer);
      panel.dataset.touchGuard = '1';
      touchGuardTimer = window.setTimeout(releaseTouchGuard, 650);
    };

    const setOpen = (open, { returnFocus = false } = {}) => {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
      panel.dataset.open = open ? '1' : '0';

      if (open) {
        panel.setAttribute('aria-hidden', 'false');
        guardMapsFromOpeningTap();
        syncBranchView();
      } else {
        unloadMap();
        releaseTouchGuard();
        panel.setAttribute('aria-hidden', 'true');
        if (returnFocus) toggle.focus({ preventScroll: true });
      }
    };

    toggle.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') event.stopPropagation();
    });

    toggle.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setOpen(panel.hidden);
    });

    close?.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') event.stopPropagation();
    });

    close?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false, { returnFocus: true });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || panel.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false, { returnFocus: true });
    }, true);

    /* Keep both controls available regardless of the initial disclosure state. */
    toggle.hidden = false;
    if (close) close.hidden = false;
    delete panel.dataset.permanent;

    /* Preserve existing defaults for other callers. The compact desktop profile
       starts collapsed, just like the touch version. */
    setOpen(desktopRoots.matches && !feature.hasAttribute("data-roots-collapsed"));
  });
})();
