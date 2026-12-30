import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.HOME_QA_URL || 'http://127.0.0.1:4173';
const out = 'homepage-responsive-audit';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.HOME_QA_CHROMIUM ? { executablePath: process.env.HOME_QA_CHROMIUM } : {});
const failures = [];
// Deterministic synthetic data used exclusively inside the browser test. No
// fixture data is shipped to the homepage or written into the public archive.
const rows = Array.from({ length: 64 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 8, 19 + i)).toISOString().slice(0, 10);
  return {
    date, status: 'complete', schemaVersion: 1, day: null, dayEvent: null,
    sleep: { hours: 6 + i % 3, napHours: 0, category: null },
    weather: { highF: 78, lowF: 55, flags: [] },
    food: { breakfastType: 'Breakfast', lunchType: null, dinnerType: null },
    diary: { words: 500 + i * 7 }, work: { hours: 4 + i % 6, category: 'Work' },
    hobbies: { bibleChapter: null, dictionaryPage: 30, languageMinutes: 20 + i % 7, runningMiles: i % 4,
      treadmillMinutes: 60, treadmillMiles: 2, totalDistanceMiles: 2 + i % 4,
      guitarMinutes: 45 + i % 5, danceMinutes: 12 + i % 2 },
    audiobook: { title: 'QA book ' + (i % 2 + 1), started: false, timestamp: null, minutes: 80 + i % 10 },
    public: { summary: 'Synthetic archive test entry.', workDescription: null, breakfast: null, lunch: null,
      dinner: null, sleepTime: null, wakeTime: null },
  };
});
const last = rows.at(-1);
const prior = rows.at(-2);
const meta = { schemaVersion: 1, availableYears: [2026], dataThrough: last.date,
  latestCompleteDate: last.date, timeZone: 'America/Chicago', updatedAt: last.date,
  recordCount: rows.length, supportedViews: [], supportedMetrics: [] };
const media = Object.fromEntries([prior, last].flatMap(row => ['albums', 'art'].map(key => [
  key + ':' + row.date, { title: 'QA ' + key + ' ' + row.date, creator: 'Test creator',
    image: '/images_webp/daily_snapshot.webp', href: key === 'albums' ? '/music/albums/' : '/art/' },
])));
const books = Object.fromEntries(['qa book 1', 'qa book 2'].map((key, i) => [key, {
  title: 'QA book ' + (i + 1), creator: 'Test author', image: '/images_webp/daily_snapshot.webp', href: '/books/',
}]));

try {
  for (const width of [320, 390, 700, 701, 768, 1024, 1440, 1920]) {
    const mobile = width <= 700;
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    });
    // Render populated archive panels even when the external feed is offline.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const json = data => route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
      if (url.origin === origin) {
        if (url.pathname === '/data/snapshot/2026.json') return json(media);
        if (url.pathname === '/data/snapshot/books.json') return json(books);
        return route.continue();
      }
      if (url.hostname === 'script.google.com') {
        switch (url.searchParams.get('view')) {
          case 'meta': return json(meta);
          case 'day': return json(rows.find(row => row.date === url.searchParams.get('date')) || last);
          case 'year': return json(rows);
          case 'same-date': return json([]);
          default: return json({ diaryWords: 50000 });
        }
      }
      return route.abort();
    });
    try {
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const main = page.locator('main.home-main');
      await main.locator('.guide-card').first().waitFor();
      const pulse = main.locator('[data-live-archive-pulse]');
      const snapshot = main.locator('[data-mobile-snapshot]');
      const guides = main.locator('.guide-grid');
      if (width === 1440) {
        const title = main.locator('#home-title .letter-play');
        const sleep = snapshot.locator('[data-motion="sleep"] dt a').first();
        for (const target of [title, sleep]) {
          await target.hover();
          assert.equal(await target.evaluate(el => getComputedStyle(el).outlineStyle), 'none', 'No pointer outline');
        }
        await page.keyboard.press('Tab');
        await title.focus();
        assert(await title.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'));
        await title.evaluate(el => el.blur());
        await page.mouse.move(1,1);
        await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
      }
      await page.waitForFunction(date => document.querySelector('[data-mobile-snapshot] time')?.dateTime === date, last.date);
      assert.equal(await main.locator('.hero-actions').count(), 0, 'Redundant hero buttons removed');
      const quote = main.locator('.hero [data-visit-quote]');
      assert.equal(await main.locator('[data-visit-quote]').count(), 1);
      const refresh = quote.getByRole('button', { name: 'Show another quotation' });
      assert(await refresh.isVisible());
      assert(await quote.evaluate(el => {
        const button = el.querySelector('button').getBoundingClientRect();
        const panel = el.getBoundingClientRect();
        return button.width >= 44 && button.height >= 44 && button.right <= panel.right &&
          el.querySelector('[aria-live]').getBoundingClientRect().right <= button.left &&
          panel.bottom <= Math.min(...['.day-preview', '.featured-section'].map(selector =>
            document.querySelector(selector).getBoundingClientRect().top));
      }), 'Quote and refresh control fit in the introduction');
      const initialQuote = await quote.locator('blockquote').textContent();
      await refresh.click();
      assert.notEqual(await quote.locator('blockquote').textContent(), initialQuote);
      assert(await quote.locator('cite a[href]').isVisible());
      assert.equal(await snapshot.locator('[data-desktop-media]:visible').count(), mobile ? 0 : 3);
      assert.equal(await snapshot.locator('.pick').isVisible(), mobile);
      if (!mobile) {
        await page.waitForFunction(() => ['home-patterns', 'home-lifetime'].every(id => document.getElementById(id)?.dataset.state === 'ready'));
        await main.locator('[data-home-activity] .sev2-chart svg').waitFor();
        await page.waitForFunction(title => document.querySelector('[data-desktop-media="1"] strong')?.textContent === title, 'QA albums ' + last.date);
        assert.equal(await snapshot.locator('[data-desktop-media="2"] strong').textContent(), 'QA art ' + last.date);
        assert.equal(await snapshot.locator('[data-desktop-media="0"] strong').textContent(), last.audiobook.title);
        assert.equal(await main.locator('#home-lifetime .lifetime-tiles button:visible').count(), 12);
        assert.equal(await main.locator('#home-lifetime .snapshot-card:visible').count(), 0);
        assert.equal(await main.locator('#home-patterns .stats-support-chart svg:visible').count(), 2);
        assert.equal(await main.locator('.sev2-tabs button:visible').count(), 4);
        assert(await main.locator('.sev2-summary').evaluate(el => {
          const bounds = el.getBoundingClientRect();
          return [...el.children].every(card => card.getBoundingClientRect().right <= bounds.right + 1);
        }), 'Activity summary cards are contained within their row');
      }
      assert.equal(await pulse.isVisible(), false, `pulse visibility at ${width}`);
      assert.equal(await snapshot.isVisible(), true, `daily snapshot visibility at ${width}`);
      assert.equal(await main.locator('[data-home-activity]').isVisible(), true);
      assert.equal(await main.locator('[data-home-panels]').isVisible(), true);
      for (const selector of ['.featured-section', '.phone-explore', '.phone-family']) {
        assert(await main.locator(selector).isVisible(), `${selector} at ${width}`);
      }
      const layout = await main.evaluate(root => {
        const get = selector => root.querySelector(selector).getBoundingClientRect();
        return {
          scroll: document.documentElement.scrollWidth,
          width: document.documentElement.clientWidth,
          pulseTop: get('.archive-pulse').top,
          guideTop: get('.featured-section').top,
          snapshotTop: get('.day-preview').top,
          guideCards: [...root.querySelectorAll('.guide-card')].map(el => ({
            left: el.getBoundingClientRect().left, top: el.getBoundingClientRect().top,
          })),
          photo: get('.about-photo-feature').left, bio: get('#behind-title').left,
          exploreTop: get('.phone-explore').top, familyTop: get('.phone-family').top,
          archiveDay: get('.pulse-card--day').left, album: get('.pulse-card--album').left,
        };
      });
      assert(layout.scroll <= layout.width + 2, `horizontal page overflow at ${width}: ${layout.scroll}`);
      assert(layout.exploreTop > layout.guideTop);
      assert(mobile ? layout.familyTop < layout.exploreTop : layout.familyTop > layout.exploreTop);
      const features = main.locator('.archive-features');
      const cards = features.locator('.archive-story:visible');
      assert.equal(await cards.count(), 3);
      const [month, year, story] = await cards.evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().toJSON()));
      const panelBottom = await main.locator('[data-home-panels]').evaluate(el => el.getBoundingClientRect().bottom);
      assert(month.top > panelBottom && story.bottom <= Math.min(layout.familyTop, layout.exploreTop),
        'Archive previews sit between statistics and the personal and Explore sections');
      assert.equal(month.top, year.top);
      assert(Math.abs(month.width - year.width) < 1 && month.height === year.height);
      if (mobile) {
        assert(story.top > month.bottom && Math.abs(story.width - (year.right - month.left)) < 1);
        assert(story.bottom - month.top < 300, 'Compact preview rows');
      } else {
        assert.equal(story.top, year.top);
        assert(Math.abs(story.width - month.width) < 1 && story.height === month.height);
      }
      assert.equal(await features.locator('.practice-preview i').count(), 31);
      assert.deepEqual(await features.locator('.year-story [data-preview-panel]').evaluateAll(panels =>
        panels.map(panel => [panel.getAttribute('href'), panel.querySelector('strong').textContent,
          [...panel.querySelectorAll('.year-preview path')].reduce((n, path) => n + path.getAttribute('d').split('M').length - 1, 0)])), [
        ['/years/?year=2025&metric=audio', '754h 35m', 365],
        ['/years/?year=2024&metric=guitar', '193h 25m', 366],
        ['/years/?year=2023&metric=sleep', '7h 20m avg.', 365],
      ]);
      assert(await features.locator('[aria-label="Play heatmap rotation"]').isVisible());
      assert(await features.locator('.stories a[href="/stories/march-2026/"] .dawn').isVisible());
      assert(await features.locator('[aria-label="Play graph rotation"]').isVisible());
      for (const href of ['/months/', '/years/', '/years/?year=2025&metric=audio', '/stories/march-2026/', '/stories/eras/', '/stories/self-improvement/', '/blog/?view=stories']) {
        assert(await features.locator(`a[href="${href}"]`).isVisible());
      }
      assert.deepEqual(await features.locator('.month-story [data-preview-panel]').evaluateAll(nodes => nodes.map(el => el.getAttribute('href'))), [
        '/months/?month=2025-05&metric=guitar', '/months/?month=2026-03&metric=sleep',
        '/months/?month=2025-04&metric=miles', '/months/?month=2025-02&metric=audio',
      ]);
      assert(await features.locator('[data-preview-panel]').evaluateAll(nodes =>
        nodes.every(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.parentElement.clientHeight + 1)));
      if (width === 390 || width === 1440) {
        const monthPreview = features.locator('.month-story .current');
        const yearPreview = features.locator('.year-story .current');
        const toggle = features.locator('.year-story button');
        // Reduced motion starts both previews paused. Opt in before testing rotation.
        const initialMonth = await monthPreview.getAttribute('href');
        await page.waitForTimeout(2200);
        assert.equal(await monthPreview.getAttribute('href'), initialMonth);
        await features.locator('.month-story button').click();
        const paused = await yearPreview.getAttribute('href');
        const rotating = await monthPreview.getAttribute('href');
        await page.waitForFunction(old => document.querySelector('.month-story .current').getAttribute('href') !== old,
          rotating, { timeout: 4000 });
        assert.equal(await yearPreview.getAttribute('href'), paused, 'Pausing the year leaves the month rotating');
        await features.locator('.month-story button').click();
        const frozen = await monthPreview.getAttribute('href');
        await toggle.click();
        await page.waitForFunction(old => document.querySelector('.year-story .current').getAttribute('href') !== old,
          paused, { timeout: 4000 });
        assert.equal(await monthPreview.getAttribute('href'), frozen);
        assert.equal(await features.locator('[data-preview-panel][tabindex="0"]').count(), 2);
      }
      if (!mobile) {
        assert(layout.guideTop < layout.snapshotTop, 'Guides directly follow hero on desktop');
        assert(await main.locator('[data-home-activity]').evaluate(el => el.open), 'Activity is open');
        const sizes = await main.locator('.template-action:visible').evaluateAll(elements => elements.map(el => ({ h: el.offsetHeight, w: el.offsetWidth, sw: el.scrollWidth })));
        assert(sizes.every(el => el.h >= 40 && el.sw <= el.w + 2), 'Readable template buttons');
        const panels = await main.locator('#home-lifetime').boundingBox();
        assert(panels.height < 1500, 'Lifetime Stats no longer stacks eleven full records');
        assert(await main.locator('#home-patterns').isVisible(), 'Patterns is open');
        assert(await main.locator('#home-lifetime').isVisible(), 'Lifetime Stats is open');
        assert(layout.guideCards.every(card => Math.abs(card.top - layout.guideCards[0].top) < 2), 'Guides share a row');
        assert(layout.photo < layout.bio, 'Photo and biography side by side');

        const destinations = main.locator('.desktop-destination:visible');
        const destinationPaths = ['/books/', '/music/albums/', '/music/composers/', '/art/', '/pursuits/#guitar', '/pursuits/#dance', '/pursuits/#running', '/pursuits/#languages', '/about/lifeloggerz/', '/templates/', '/inspirations/', '/blog/'];
        assert.equal(await destinations.count(), 12, 'Twelve separate desktop destinations');
        assert.deepEqual(await destinations.evaluateAll(links => links.map(link => link.getAttribute('href'))), destinationPaths);
        assert.equal(await main.locator('.destinations').isVisible(), false, 'Grouped mobile destinations are hidden on desktop');
        const geometry = await destinations.evaluateAll(cards => cards.map(card => {
          const visual = card.querySelector('.desktop-visual').getBoundingClientRect();
          const bounds = card.getBoundingClientRect();
          return { name: card.querySelector('strong').textContent, top: bounds.top,
            imageHeight: visual.height, imageWidth: visual.width, cardHeight: bounds.height, cardWidth: bounds.width };
        }));
        assert(geometry.every(card => card.imageHeight >= 78 && card.imageWidth >= card.cardWidth - 3 && card.imageHeight >= card.cardHeight * .45),
          'Images occupy a substantial portion of every desktop card: ' + JSON.stringify(geometry));
        assert(geometry.every(card => geometry.filter(peer => Math.abs(peer.top - card.top) < 2).every(peer => Math.abs(peer.imageHeight - card.imageHeight) < 2)),
          'Every image in a row has the same height');
        for (const href of [...destinationPaths, '/stats/', '/timeline/', '/faq/', '/about/', '/about/me/']) {
          assert(await main.locator(`a[href="${href}"]:visible`).count(), `Missing visible link ${href} at ${width}`);
        }
        assert.equal(await main.locator('.template-action:visible').count(), 3);
      } else {
        assert.equal(await main.locator('.desktop-destination:visible').count(), 0);
        assert.equal(await main.locator('.destinations a:visible').count(), 6);
        assert.equal(await main.locator('.family-links > a:visible').count(), 1);
        assert.equal(await main.locator('.desktop-archive-links').isVisible(), false);
        assert.equal(await main.locator('.desktop-mission').isVisible(), false);
        assert(await guides.evaluate(el => el.scrollWidth > el.clientWidth), 'Mobile guides remain swipeable');
        assert(layout.snapshotTop < layout.guideTop, 'Mobile information order unchanged');
        assert.equal(await main.locator('#home-patterns').isVisible(), false);
        assert.equal(await main.locator('#home-lifetime').isVisible(), false);
      }
      // Full-page screenshots do not necessarily trigger below-the-fold lazy images.
      // Scroll through the guide and personal sections and let their local previews decode.
      for (const img of await main.locator('.guide-media img, .about-photo-img, .desktop-destination img:visible').all()) {
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(el => el.decode());
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await features.screenshot({ path: `${out}/archive-${width}.png`, animations: 'disabled' });
      if (!mobile && (width === 768 || width === 1440 || width === 1920)) {
        for (const name of ['phone-explore', 'phone-family']) {
          await main.locator('.' + name).screenshot({ path: `${out}/${name}-${width}.png`, animations: 'disabled' });
        }
      }
      if (mobile && width === 390) {
        assert.equal(await main.locator('.destinations .culture').evaluate(el => getComputedStyle(el).display), 'grid');
        assert.equal(await main.locator('.destinations .pursuits').evaluate(el => getComputedStyle(el).display), 'grid');
        await main.locator('.phone-explore').screenshot({ path: `${out}/phone-explore-390.png`, animations: 'disabled' });
        await main.locator('.phone-family').screenshot({ path: `${out}/phone-family-390.png`, animations: 'disabled' });
      }
      await page.screenshot({ path: `${out}/home-${width}.png`, fullPage: true, animations: 'disabled' });
      if (width === 390 || width === 1440) {
        // Date change should refresh media without showing an older result.
        const motion = snapshot.locator('[data-snapshot-motion]');
        await motion.scrollIntoViewIfNeeded();
        assert.match(await motion.innerText(), /Play/);
        assert.equal(await snapshot.evaluate(el => el.classList.contains('awake')), false);
        await motion.click();
        const scenes = snapshot.locator('.scene');
        assert.equal(await scenes.count(),8);
        await page.waitForFunction(() => document.querySelector('[data-mobile-snapshot]').classList.contains('awake'), null, {timeout:4000});
        assert(await scenes.evaluateAll(nodes => nodes.every(node => node.getAnimations({subtree:true}).some(a => a.playState==='running'))));
        const runner = snapshot.locator('.runner');
        const x = () => runner.evaluate(el => el.getBoundingClientRect().x);
        const startX = await x();
        await page.waitForTimeout(350);
        assert(Math.abs(await x()-startX)>1,'Runner moves without a click');
        await motion.click();
        await page.waitForTimeout(100);
        const stillX = await x();
        await page.waitForTimeout(350);
        assert.equal(await x(),stillX);
        await motion.click();
        await page.waitForTimeout(350);
        assert(Math.abs(await x()-stillX)>1,'Runner resumes');
        if (width === 1440) {
          const plot = main.locator('.sev2-chart svg').first();
          await plot.scrollIntoViewIfNeeded();
          assert.equal(await plot.evaluate(el => el.getAnimations({subtree:true}).some(a => a.id.startsWith('llz-'))), false);
        }
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        if (width === 1440) {
          await page.waitForFunction(() => document.querySelector('.sev2-chart svg')?.getAnimations({subtree:true})
            .some(a => ['llz-plot','llz-trace'].includes(a.id)), null, {timeout:5000});
          const links = page.locator('.desktop-links .nav-tooltip-wrapper > a');
          await links.first().hover();
          const indicator = page.locator('.motion-indicator');
          const start = await indicator.evaluate(el => el.offsetLeft);
          await links.nth(2).hover();
          assert(await indicator.evaluate(el => el.offsetLeft) > start);
          await page.mouse.move(1, 300);
        }
        await snapshot.evaluate(panel => {
          const observer = new MutationObserver(() => {
            if (panel.querySelector('time').getAnimations().length && [...panel.querySelectorAll('.metrics dd')].some(cell => cell.getAnimations().length)) {
              panel.dataset.motionVerified = 'yes';
              observer.disconnect();
            }
          });
          observer.observe(panel, {childList:true, subtree:true});
        });
        await snapshot.locator('[data-prev]').click();
        await page.waitForFunction(date => document.querySelector('[data-mobile-snapshot] time')?.dateTime === date, prior.date);
        if (mobile) {
          await snapshot.locator('.pick button').nth(1).click();
          await page.waitForFunction(title => document.querySelector('#media-preview strong')?.textContent === title, 'QA albums ' + prior.date);
        } else {
          await page.waitForFunction(title => document.querySelector('[data-desktop-media="1"] strong')?.textContent === title, 'QA albums ' + prior.date);
          assert.equal(await snapshot.locator('[data-desktop-media="2"] strong').textContent(), 'QA art ' + prior.date);
          assert.equal(await snapshot.locator('[data-desktop-media="0"] strong').textContent(), prior.audiobook.title);
          for (const view of ['changes', 'years', 'weekdays', 'timeline']) {
            await main.locator(`[data-activity-view="${view}"]`).click();
            assert.equal(await main.locator('.stats-explorer-v2').getAttribute('data-activity'), view);
            assert.equal(await main.locator('.sev2-chart-panel').isVisible(), view === 'timeline');
          }
          const hobby = main.locator('[data-hobby-mobile-toggle="guitar"]');
          await hobby.click();
          assert.equal(await hobby.getAttribute('aria-pressed'), 'false');
          await main.locator('[data-hobby-all]').click();
          assert.equal(await hobby.getAttribute('aria-pressed'), 'true');
          const tile = main.locator('[data-lifetime-key="guitar"]');
          await tile.click();
          assert.equal(await main.locator('#lifetime-guitar').isVisible(), true);
          assert.equal(await main.locator('#home-lifetime .snapshot-card:visible').count(), 1);
          await tile.click();
          assert.equal(await main.locator('#home-lifetime .snapshot-card:visible').count(), 0);
          await main.locator('[data-goal-record="guitar"]').click();
          assert.equal(await main.locator('#lifetime-guitar').isVisible(), true);
          await tile.click();
        }
        assert.equal(await snapshot.getAttribute('data-motion-verified'), 'yes');
        if (!mobile) {
          const cover = snapshot.locator('[data-desktop-media="2"] .cover');
          await cover.hover();
          await page.waitForFunction(() => {
            const el = document.querySelector('[data-desktop-media="2"] .cover');
            return el.querySelector('img').getBoundingClientRect().width > el.getBoundingClientRect().width * 1.7;
          }, null, {timeout:4000});
        }
        await snapshot.locator('[data-random]').click();
        await page.waitForFunction(date => document.querySelector('[data-mobile-snapshot] time').dateTime !== date, prior.date);
        await page.emulateMedia({ reducedMotion:'reduce' });
        const zoom = main.locator('.sheet-zoom').nth(mobile ? 1 : 0);
        await zoom.click();
        assert(await page.locator('#sheet-viewer').isVisible(), 'Spreadsheet viewer opens');
        await page.locator('#sheet-viewer [data-close]').click();
        assert(!(await page.locator('#sheet-viewer').isVisible()), 'Spreadsheet viewer closes');
        const who = main.locator('button[data-whos-who]');
        await who.click();
        assert.equal(await who.getAttribute('aria-pressed'), 'true');
        await who.click();
        assert.equal(await who.getAttribute('aria-pressed'), 'false');
      }
      console.log(`PASS homepage at ${width}px`);
    } catch (error) {
      failures.push(`${width}px: ${error.message}`);
      console.error(`FAIL homepage at ${width}px`, error);
      await page.screenshot({ path: `${out}/home-${width}-failure.png`, fullPage: true, animations: 'disabled' }).catch(() => {});
    } finally {
      await page.close();
    }
  }
  // No gallery token in PR builds. Supply local images to the real carousel
  // before its inline initializer runs, preserving Astro's scoped attributes.
  const preview = await browser.newPage({ viewport: { width: 1760, height: 950 }, reducedMotion: 'reduce' });
  await preview.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname !== '/') return route.continue();
    const response = await route.fetch();
    const html = await response.text();
    const hook = "const root = document.querySelector('#archive-heading');";
    assert(html.includes(hook), 'Explore initializer present');
    const fixtures = () => {
      for (const scene of document.querySelectorAll('[data-scene="Books"],[data-scene="Albums"]')) {
        const shelf = scene.cloneNode(false);
        shelf.className = 'shelf';
        shelf.removeAttribute('data-scene');
        shelf.dataset.covers = JSON.stringify(['art','dictionary','composers','stilllife'].map(name => '/images_webp/'+name+'.webp'));
        const cell = document.createElement('i');
        for (const attr of scene.attributes) if (attr.name.startsWith('data-astro-')) cell.setAttribute(attr.name,'');
        shelf.append(cell);
        if (scene.dataset.scene === 'Books') shelf.append(cell.cloneNode());
        scene.querySelector('.shelf')?.remove();
        scene.append(shelf);
      }
    };
    await route.fulfill({ response, body: html.replace(hook, () => '(' + fixtures.toString() + ')();' + hook) });
  });
  await preview.goto(origin, {waitUntil:'domcontentloaded'});
  const grid = preview.locator('#archive-heading');
  const play = grid.locator('.motion-toggle');
  await grid.scrollIntoViewIfNeeded();
  assert.match(await play.innerText(), /Play previews/);
  assert.equal(await grid.locator('.playing').count(), 0);
  assert.equal(await grid.locator('video').getAttribute('src'), null);
  await play.click();
  assert.match(await play.innerText(), /Pause previews/);
  for (const scene of ['Inspirations','Blog']) {
    const shelf = grid.locator('[data-scene="'+scene+'"] .shelf');
    const covers = JSON.parse(await shelf.getAttribute('data-covers'));
    assert(covers.length >= (scene === 'Inspirations' ? 9 : 2));
    assert.equal(await shelf.locator('i').count(),1);
    await shelf.locator('img').waitFor({timeout:8000});
  }
  assert(await grid.locator('.playing').count() > 0);
  await play.click();
  assert.match(await play.innerText(), /Play previews/);
  const album = grid.locator('[data-scene="Albums"] .shelf img');
  await album.waitFor({timeout:8000});
  await grid.locator('[data-scene="Books"] .shelf img').nth(1).waitFor({timeout:8000});
  assert.equal(await grid.locator('.playing').count(),0);
  assert.match(await grid.locator('video').getAttribute('src'), /guitar.mp4/);
  assert.equal(await grid.locator('[data-scene="Running"] img, [data-scene="Dance"] img').count(),0);
  const position = () => grid.locator('.jog, .steps .count').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().x));
  const before = await position();
  const initial = await album.getAttribute('src');
  await play.click();
  await preview.waitForFunction(src => document.querySelector('[data-scene="Albums"] .shelf img').getAttribute('src') !== src,initial,{timeout:5000});
  const after = await position();
  assert.equal(after.length,2);
  assert(after.every((x,i) => Math.abs(x-before[i])>2),'Runner and salsa count move after explicit Play');
  const size = await album.boundingBox();
  await grid.locator('[data-scene="Albums"] .shelf i').hover();
  const held = await album.getAttribute('src');
  await preview.waitForTimeout(1250);
  assert.equal(await album.getAttribute('src'),held);
  assert((await album.boundingBox()).width > size.width*1.4,'Hovered cover magnifies');
  await play.click();
  // Wait for the pause style to be painted before comparing two stationary frames.
  await preview.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const stopped = await position();
  await preview.waitForTimeout(600);
  assert.deepEqual(await position(),stopped);
  await preview.emulateMedia({reducedMotion:'no-preference'});
  await preview.evaluate(() => window.scrollTo({top:0, behavior:'instant'}));
  await preview.waitForFunction(() => Number(document.querySelector('[data-lifeloggerz-background]').dataset.waveRate) > 1, null, {timeout:4000});
  await preview.waitForFunction(() => Number(document.querySelector('[data-lifeloggerz-background]').dataset.waveRate) === 1, null, {timeout:4000});
  await preview.locator('.archive-features').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await preview.waitForFunction(() => document.querySelector('#archive-features-title').style.backgroundSize !== '',null,{timeout:4000});
  await preview.emulateMedia({reducedMotion:'reduce'});
  await preview.waitForFunction(() => Number(document.querySelector('[data-lifeloggerz-background]').dataset.waveRate) === 1);
  await preview.locator('.motion-choice').click();
  assert(await preview.locator('.home-main.full-motion').count());
  await preview.locator('.letter-play').click();
  assert(await preview.locator('.letter-play b').evaluateAll(letters => letters.length === 11 && letters.every(l=>l.getAnimations().length)));
  await preview.waitForTimeout(1550);
  await preview.locator('.archive-features').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await preview.waitForFunction(() => document.querySelector('#archive-features-title').getAnimations().some(a=>a.id==='home-scroll'),null,{timeout:4000});
  await preview.locator('#philosophy').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  const verbs = preview.locator('.verbs [data-word]');
  assert.equal(await verbs.count(),9);
  assert.equal(await verbs.evaluateAll(nodes => new Set(nodes.map(n=>getComputedStyle(n).getPropertyValue('--act'))).size),9);
  await preview.waitForFunction(() => document.querySelector('.verbs .current b').getAnimations().some(a => a.playState === 'running'), null, {timeout:4000});
  await preview.locator('#philosophy button').click();
  assert(await preview.locator('#philosophy.still').count());
  await preview.close();
  console.log('PASS Explore autoplay and galleries, animated scenes, pause, rotation and hover zoom');
  // Audit actual static output, including new posts and the error page.
  // Use the runner's Chrome for the full route audit.
  const chrome = existsSync('/usr/bin/google-chrome') ? await chromium.launch({ channel:'chrome' }) : browser;
  const routes = [];
  for (const file of await readdir('dist', {recursive:true})) {
    if (!file.endsWith('.html')) continue;
    const html = await readFile('dist/' + file,'utf8');
    if (!html.includes('site-header') && /http-equiv=["']?refresh|location\.replace\(/i.test(html)) continue;
    assert(html.includes('site-header') && html.includes('data-lifeloggerz-background'), file);
    routes.push('/' + file.replace(/index\.html$/, ''));
  }
  assert(routes.includes('/404.html') && routes.includes('/stats/') && routes.includes('/faq/'));
  for (const width of [390,1440]) {
    const mobile = width === 390;
    const audit = await chrome.newPage({viewport:{width,height:900},hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference'});
    audit.setDefaultTimeout(8000);
    await audit.route('**/*', route => {
      const url = new URL(route.request().url());
      const json = data => route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
      if (url.origin === origin) {
        if (url.pathname === '/data/snapshot/2026.json') return json(media);
        if (url.pathname === '/data/snapshot/books.json') return json(books);
        return route.continue();
      }
      if (url.hostname === 'script.google.com') {
        switch (url.searchParams.get('view')) {
          case 'meta': return json(meta);
          case 'day': return json(rows.find(row => row.date === url.searchParams.get('date')) || last);
          case 'year': return json(rows);
          case 'same-date': return json([]);
          default: return json({ diaryWords: 50000 });
        }
      }
      return route.abort();
    });

    await audit.emulateMedia({reducedMotion:'reduce'});
    const checkWaves = async () => {
      const sample = await audit.locator('[data-lifeloggerz-background] path').evaluate(path => path.getAttribute('d')?.slice(0,120));
      await audit.waitForFunction(start => {
        const v = document.querySelector('[data-lifeloggerz-background]');
        const d = v.querySelector('path').getAttribute('d');
        return d && d.slice(0,120) !== start && +getComputedStyle(v).opacity > .1;
      }, sample);
    };
    for (const route of routes) {
      await audit.goto(origin + route, {waitUntil:'domcontentloaded'});
      if (mobile && route === '/faq/') await audit.waitForURL('**/about/lifeloggerz/?view=faq');
      assert.equal(await audit.locator('html[data-motion-enabled]').count(),0,route);
      await checkWaves();
    }
    console.log('PASS waves autoplay with reduced motion on',routes.length,'pages at',width);
    await audit.goto(origin + '/', {waitUntil:'domcontentloaded'});
    await audit.locator('.motion-choice').click();
    await audit.waitForFunction(() => document.documentElement.hasAttribute('data-motion-enabled'));
    for (const route of routes) {
      console.log('Checking shared UI',width,route);
      await audit.goto(origin + route, {waitUntil:'domcontentloaded'});
      if (mobile && route === '/faq/') await audit.waitForURL('**/about/lifeloggerz/?view=faq');
      await audit.locator('.motion-indicator').waitFor({state:'attached'});
      const waves = audit.locator('[data-lifeloggerz-background]');
      assert.equal(await waves.count(),1,route);
      assert(await waves.isVisible(),route);
      assert(await waves.evaluate(svg => svg instanceof SVGSVGElement && getComputedStyle(svg).position === 'fixed' && svg.clientWidth >= innerWidth - 20 && svg.clientHeight >= innerHeight - 2),route);
      const control = audit.locator(mobile ? '.mobile-nav .nav-toggle > summary' : '.desktop-links .desktop-dropdown > summary').first();
      assert(await control.isVisible(),route);
      await checkWaves();
      if (route === '/stats/') {
        const plot = audit.locator('#graphs .sev2-chart svg').first();
        await plot.waitFor();
        await plot.scrollIntoViewIfNeeded();
        await audit.waitForFunction(() => document.querySelector('#graphs .sev2-chart svg')
          ?.getAnimations({subtree:true}).some(a => ['llz-plot','llz-trace'].includes(a.id)));
        console.log('PASS Stats animates with saved full motion at',width);
      }
      if (route === '/faq/') {
        if (mobile) await control.tap();
        else await control.click();
        await audit.waitForFunction(() => document.querySelector('.site-header details[open]')?.getAnimations({subtree:true}).some(a => a.id === 'llz-feedback'));
        await audit.keyboard.press('Escape');
        await audit.locator('.site-header details[open]').first().waitFor({state:'hidden'});
        const question = audit.locator(mobile ? '[data-faq-item] > summary:visible' : '.faq-item > summary:visible').first();
        await question.focus();
        if (await question.evaluate(el => el.parentElement.open)) {
          await audit.keyboard.press('Enter');
          await audit.waitForFunction(() => !document.activeElement.parentElement.open);
        }
        await audit.keyboard.press('Enter');
        await audit.waitForFunction(() => document.activeElement?.closest('details[open]')?.getAnimations({subtree:true}).some(a => a.id === 'llz-feedback'));
        await audit.locator('.motion-choice').click();
        assert.equal(await audit.locator('html[data-motion-enabled]').count(),0);
        await checkWaves();
        await audit.locator('.motion-choice').click();
        assert.equal(await audit.locator('html[data-motion-enabled]').count(),1);
        await checkWaves();
      }
    }
    console.log('PASS shared navigation and waves on',routes.length,'pages at',width);
    await audit.close();
  }
  if (chrome !== browser) await chrome.close();
} finally {
  await browser.close();
}

assert.equal(failures.length, 0, failures.join('\n'));

