import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.CANDIDATE_BASE || 'http://127.0.0.1:4173';
const output = 'about-me-responsive-audit';
await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.HOME_QA_CHROMIUM ? { executablePath: process.env.HOME_QA_CHROMIUM } : {});
const failures = [];

async function open(page, hash = '') {
  await page.goto(origin + '/about/me/' + hash, { waitUntil: 'domcontentloaded' });
}
async function setup(page) {
  page.setDefaultTimeout(10000);
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
}
async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'No horizontal overflow');
}
async function checkFavorites(page) {
  const favorites = page.locator('#cultural-favorites');
  assert.equal(await favorites.count(), 1);
  assert(await favorites.getByRole('heading', { name: 'My favorite things' }).isVisible());
  assert.deepEqual(await favorites.locator('.books a > strong').allTextContents(),
    ['Don Quijote', 'Catch-22', 'Cyrano de Bergerac']);
  assert(await favorites.locator('.books a').evaluateAll(links => links.every(link => {
    const image = link.querySelector('img');
    return image ? /^\/books\/\?book=\d+$/.test(link.getAttribute('href')) :
      link.querySelector('.fallback').offsetWidth > 0;
  })), 'Book covers link to notebooks or display a local fallback');
  assert.deepEqual(await favorites.locator('.works li').allTextContents(),
    ['Symphony No. 45', 'Symphony No. 49', 'String Quartet No. 6', 'String Octet', 'Symphony No. 5']);
  assert.equal(await favorites.locator('.portrait:visible').count(), 3);
  assert.equal(await favorites.locator('[data-shelf], .annotation').count(),0);
  const quote = favorites.locator('[data-visit-quote="favorites"]');
  const refresh = quote.getByRole('button', { name: 'Show another quotation' });
  await refresh.waitFor({ state: 'visible' });
  const allowedWorks = /^(Don Quijote(?:, I{1,2}, \d+)?|Catch-22|Cyrano de Bergerac)$/;
  assert.match(await quote.locator('cite a').textContent(), allowedWorks, 'Initial quote comes from a favorite book');
  const initial = await quote.locator('blockquote').textContent();
  await refresh.click();
  await page.waitForFunction(old => document.querySelector('[data-visit-quote="favorites"] blockquote').textContent !== old, initial);
  assert(await quote.locator('cite a[href]').isVisible());
  assert.match(await quote.locator('cite a').textContent(), allowedWorks, 'Refreshed quote comes from a favorite book');
  assert(await quote.evaluate(el => {
    const button = el.querySelector('button').getBoundingClientRect();
    return button.width >= 44 && button.height >= 44 &&
      el.querySelector('[aria-live]').getBoundingClientRect().right <= button.left &&
      button.right <= el.getBoundingClientRect().right;
  }));
  await noOverflow(page);
  assert.equal(await favorites.locator('.upcoming a, .upcoming button').count(), 0);
  assert(await favorites.locator('h3 a[href="/books/"]').isVisible());
  assert(await favorites.locator('a[href="/music/composers/"]').isVisible());
  assert(await favorites.locator('.cover').evaluateAll(covers => covers.every(el =>
    el.scrollWidth <= el.clientWidth + 1 && el.offsetTop === covers[0].offsetTop)));
}
async function checkProfile(page) {
  assert.equal(await page.locator('#tools-for-living, .quirks, .figuring').count(),0);
  const choices = page.locator('.lane-choices');
  const compact = await choices.isVisible();
  assert.equal(compact, await page.evaluate(() => matchMedia('(max-width:899px),(max-width:1024px) and (pointer:coarse)').matches));
  for (const [lane,count] of [['more',6],['learn',7],['do',9]]) {
    if (compact) {
      const choice = choices.locator('[aria-controls="lane-'+lane+'"]');
      await choice.click();
      assert.equal(await choice.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.lanes ul:visible').count(),1);
    }
    const list = page.locator('[data-lane='+lane+'] ul');
    assert.equal(await list.locator('li:visible').count(),count);
    assert(await list.evaluate(el => getComputedStyle(el).display === 'grid' && el.lastElementChild.offsetTop > el.firstElementChild.offsetTop));
  }
  const diary = page.locator('#day-rhythm-title');
  for (const [direction,date] of [['Next','2026-06-02'],['Next','2024-07-03'],['Next','2025-08-19'],['Previous','2024-07-03'],['Next','2025-08-19']]) {
    await diary.getByRole('button',{name:direction+' memory'}).click();
    assert.equal(await diary.locator('a:visible').getAttribute('href'),'/stats/?date='+date+'#daily');
  }
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  assert(await page.locator('.wave-field').evaluate(el => Number(getComputedStyle(el).opacity) > .05));
  const controls = page.locator('.about-photo-action, .lane-choices button, .lanes li > a, .lanes li > span');
  assert(await controls.evaluateAll(nodes => nodes.every(el => getComputedStyle(el).backgroundColor.startsWith('rgb('))),
    'Portrait and pursuit controls should have solid fills');
  if (compact) {
    const colors = await choices.locator('button').evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backgroundColor));
    assert.notEqual(colors[0], colors[1], 'The selected pursuit group has a distinct fill');
  }
  // A transparent wrapper alone still allows opaque cards to hide the wave field.
  const panels = page.locator([
    '.about-photo-feature', '.profile-family-fact', '.diary', '.memoir',
    '.memoir > section', '#philosophy .note', '#philosophy .essay', '.lanes > div',
    '.favorite-quote', '#principles',
    '#family-where-panel', '.about-photo-where-card'
  ].join(','));
  const fills = await panels.evaluateAll(nodes => nodes.filter(el => {
    const css = getComputedStyle(el);
    return css.backgroundColor !== 'rgba(0, 0, 0, 0)' || css.backgroundImage !== 'none';
  }).map(el => el.id || el.className));
  assert.deepEqual(fills, [], 'Profile surfaces should let the wave field show through');
  assert.equal(await page.locator('.desktop-about-intro,.profile-family-fact').filter({hasText:'Colonia Progreso'}).count(),0);
}

async function height(page) { return page.evaluate(() => document.documentElement.scrollHeight); }
async function screenshot(page, name) {
  await page.screenshot({ path: output + '/' + name + '.jpg', type: 'jpeg', quality: 85, fullPage: true });
}
async function photoControls(page, touch = false) {
  const feature = page.locator('[data-about-photo-feature]');
  const who = feature.locator('button[data-whos-who]');
  const root = feature.locator('[data-where-toggle]');
  const panel = feature.locator('#family-where-panel');
  const click = locator => touch ? locator.tap() : locator.click();
  assert.equal(await feature.locator('polygon[data-person]').count(), 10);
  if (!touch) {
    const spot = feature.locator('polygon[data-person="little-jose"]');
    await spot.focus();
    await spot.press('Enter');
    assert.equal(await feature.locator('#family-thought-bubble').getAttribute('data-visible'), '1');
    assert.match(await feature.locator('#family-thought-bubble').textContent(), /Déjenme terminar esto/);
    await page.keyboard.press('Escape');
    assert.equal(await feature.locator('#family-thought-bubble').getAttribute('data-visible'), '0');
    const wrapper = feature.locator('[data-family-photo]');
    const bubble = wrapper.locator('.speech-bubble');
    for (const person of await wrapper.locator('.person-hotspot').all()) {
      await person.focus();
      await person.press('Enter');
      await page.waitForFunction(() => {
        const b = document.querySelector('.about-me-hero .speech-bubble');
        const img = b.querySelector('.cloud-adornment');
        return b.dataset.visible === '1' && (!img.getAttribute('src') || (img.complete && img.naturalWidth && b.dataset.hasAdornment === '1'));
      });
      await page.waitForTimeout(220);
      const rect = await wrapper.boundingBox();
      for (const part of [bubble, bubble.locator('.cloud-adornment')]) {
        if (part === bubble || await part.getAttribute('src')) {
          const b = await part.boundingBox();
          assert(b.x >= rect.x - 2 && b.y >= rect.y - 2 && b.x+b.width <= rect.x+rect.width+2 && b.y+b.height <= rect.y+rect.height+2,
            'Thought bubble and cutout stay inside the portrait for ' + await person.getAttribute('data-person'));
        }
      }
      await page.keyboard.press('Escape');
    }

  }
  await click(who);
  assert.equal(await who.getAttribute('aria-pressed'), 'true');
  await click(who);
  assert.equal(await who.getAttribute('aria-pressed'), 'false');
  await click(feature.locator('[data-random-thought]'));
  assert.equal(await feature.locator('#family-thought-bubble').getAttribute('data-visible'), '1');
  assert.equal(await root.getAttribute('aria-expanded'), 'false');
  assert.equal(await panel.isVisible(), false);
  assert.equal(await panel.locator('iframe').count(), 0);
  await click(root);
  await panel.waitFor({state:'visible'});
  assert.equal(await root.getAttribute('aria-expanded'), 'true');
  assert(await panel.locator('#family-roots-dad-title').isVisible());
  const dad = panel.locator('#family-roots-dad-panel');
  const mom = panel.locator('#family-roots-mom-panel');
  assert(await dad.isVisible());
  assert.equal(await mom.isVisible(), false);
  assert.equal(await dad.locator('.about-photo-where-step:visible').count(), 1);
  assert.equal(await dad.locator('iframe').count(), 1, 'Opening Family Roots loads the selected map');
  const firstMap = await dad.locator('iframe').getAttribute('src');
  await click(dad.locator('[data-root-place="3"]'));
  assert.match(await dad.locator('.about-photo-where-step:visible .about-photo-where-name').textContent(), /Amarillas de Esparza/);
  assert.notEqual(await dad.locator('iframe').getAttribute('src'), firstMap);
  assert.equal(await panel.locator('iframe').count(), 1);
  assert.match(await panel.locator('iframe').getAttribute('src'), /t=k/);
  await click(dad.locator('[data-root-place="4"]'));
  assert.equal(await panel.locator('iframe').count(), 0);
  assert(await dad.locator('[data-roots-gallery]').isVisible());
  await click(dad.locator('[data-gallery-next]'));
  assert.match(await dad.locator('[data-gallery-status]').textContent(), /2 \/ 3/);
  await click(panel.locator('[data-roots-tab=mom]'));
  assert(await mom.isVisible());
  assert.equal(await mom.locator('iframe').count(), 1);
  assert.equal(await panel.locator('[data-load-root-map]').count(), 0);
  assert.equal(await dad.isVisible(), false);
  await click(mom.locator('[data-root-place="3"]'));
  assert.match(await mom.locator('.about-photo-where-step:visible .about-photo-where-name').textContent(), /Colonia Progreso/);
  await click(mom.locator('.about-photo-where-step:visible .about-photo-where-facts-toggle'));
  assert(await mom.locator('.about-photo-where-facts-popover:visible').isVisible());
  await click(mom.locator('.about-photo-where-step:visible .about-photo-where-facts-toggle'));
  await click(panel.locator('[data-roots-tab=dad]'));
  assert(await dad.isVisible());
  await click(dad.locator('[data-root-place="0"]'));
  assert(await dad.locator('.about-photo-where-step:visible').count() === 1);
  await noOverflow(page);
  if (!touch && page.viewportSize().width >= 900) {
    assert((await panel.boundingBox()).width > (await feature.locator('figure').boundingBox()).width, 'Family roots uses full row');
  }
  await click(panel.locator('[data-where-close]'));
  await panel.waitFor({state:'hidden'});
  assert.equal(await panel.locator('iframe').count(), 0);
  assert.equal(await root.getAttribute('aria-expanded'), 'false');
}

try {
  for (const width of [769, 1024, 1100, 1440, 1920]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await setup(page);
    const constellationRequests = [];
    page.on('request', req => { if (/jose-constellation/i.test(req.url())) constellationRequests.push(req.url()); });
    try {
      await open(page);
      const main = page.locator('.about-me-page');
      const principles = main.locator('#principles');
      await principles.waitFor();
      assert.equal(await page.locator('.mobile-profile').isVisible(), false);
      assert.equal(await page.locator('.prose > .title').isVisible(), false);
      const intro = page.locator('.desktop-about-intro');
      assert(await intro.isVisible());
      assert.equal(await page.locator('.profile-family-fact').isVisible(), false);
      assert.equal(await main.locator('.farewell a').count(), 4);
      assert(await main.locator('a[href="/stories/eras/"]').isVisible());
      assert.equal(await page.locator('[data-jose-constellation], #jose-constellation, #desktop-constellation').count(), 0);
      assert.equal(constellationRequests.length, 0);
      await page.waitForFunction(() => document.querySelector('.about-me-hero .about-photo-img').naturalWidth > 0);
      await page.evaluate(() => document.fonts.ready);
      if (width >= 900) {
        const a = await page.locator('.about-me-hero .about-photo-block').boundingBox();
        const b = await intro.boundingBox();
        assert(a.x + a.width <= b.x + 1, 'Portrait and biography sit side by side');
      }
      assert.deepEqual(await main.locator(':scope > section, :scope > details').evaluateAll(nodes =>
        nodes.map(el => el.id || el.className)), ['philosophy', 'principles', 'how-i-live-title', 'cultural-favorites', 'chapter farewell']);
      assert(await page.locator('a[href="/stats/?date=2025-08-19#daily"]').isVisible());
      await checkFavorites(page);
      await checkProfile(page);
      assert(await main.locator('[data-lane=do] a[href="/books/"]').isVisible());
      assert.equal(await principles.locator('.principle-card').count(), 18);
      assert.equal(await principles.locator('.principle-card:visible').count(), 0);
      await noOverflow(page);
      assert.equal(await page.locator('#family-where-panel').isVisible(), false, 'Family Roots is available on request, not auto-open');
      const compactHeight = await height(page);
      const mainRect = await main.boundingBox();
      const heroRect = await page.locator('.about-me-hero').boundingBox();
      assert(Math.abs(mainRect.width - heroRect.width) < 4, 'Hero and main sections share a common width');
      console.log('LAYOUT desktop ' + width + ': ' + compactHeight + 'px default');
      await screenshot(page, 'desktop-' + width);
      await principles.locator('summary').click();
      assert.equal(await principles.locator('.principle-card:visible').count(),18);
      assert.equal(await principles.locator('.principle-groups h3:visible').count(),3);
      await principles.locator('summary').click();
      await open(page, '#worldview-living-fully');
      await page.locator('#worldview-living-fully').waitFor({state:'visible'});
      await open(page, '#culture-memory-title');
      await page.waitForURL(url => url.hash === '#cultural-favorites');
      await open(page, '#jose-constellation');
      await page.waitForURL(url => url.hash === '#about-me-title');
      await open(page);
      await photoControls(page);
      await noOverflow(page);
      console.log('PASS desktop ' + width + ': ' + compactHeight + 'px default; 22 pursuits, 18 principles, portrait and legacy links');
    } catch (err) {
      console.log(err.message); failures.push(width + ': ' + err.stack);
      await screenshot(page, 'failure-' + width).catch(() => {});
    } finally { await page.close(); }
  }
  for (const width of [390, 768, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await setup(page);
    try {
      await open(page);
      const profile = page.locator('.about-me-page');
      await profile.waitFor();
      assert.equal(await page.locator('.desktop-about-intro').isVisible(), false);
      assert(await page.locator('.profile-intro').first().isVisible());
      assert(await page.locator('.profile-family-fact').isVisible());
      assert.equal(await profile.locator('.lanes li:visible').count(),9);
      await profile.locator('#principles summary').tap();
      assert.equal(await profile.locator('.principle-card:visible').count(),18);
      await checkFavorites(page);
      await checkProfile(page);
      await open(page, '#memory-heading');
      await page.waitForURL(url => url.hash === '#cultural-favorites');
      assert(await profile.locator('[data-lane=do] a[href="/books/"]').isVisible());
      await open(page, '#principles');
      await profile.locator('#principles').waitFor({state:'visible'});
      await photoControls(page, true);
      await noOverflow(page);
      await open(page);
      await screenshot(page, 'touch-' + width);
      console.log('PASS touch ' + width + ': mobile profile, beliefs, links and family portrait');
    } catch (err) {
      console.log(err.message); failures.push('touch ' + width + ': ' + err.stack);
      await screenshot(page, 'failure-touch-' + width).catch(() => {});
    } finally { await page.close(); }
  }
  const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  await setup(fallback);
  await open(fallback);
  await fallback.locator('#principles summary').click();
  assert.equal(await fallback.locator('.about-me-page .principle-card:visible').count(), 18);
  assert.equal(await fallback.locator('.principles-topic-controls').isVisible(), false);
  await fallback.close();
  console.log('PASS no-JavaScript: all principles accessible without scripting');

  // Best-effort baseline measurement against the currently deployed version.
  if (!failures.length) {
    const baseline = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    try {
      await baseline.goto('https://lifeloggerz.com/about/me/', {waitUntil:'domcontentloaded', timeout:20000});
      await baseline.evaluate(() => document.fonts.ready);
      console.log('LIVE BASELINE desktop 1440: ' + await height(baseline) + 'px');
    } catch (err) { console.log('Live baseline unavailable: ' + err.message); }
    finally { await baseline.close(); }
  }
} finally { await browser.close(); }
if (failures.length) throw new Error(failures.join('\n'));
