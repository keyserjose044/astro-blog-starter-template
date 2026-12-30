import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.PURSUITS_QA_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch(process.env.PURSUITS_QA_CHROMIUM ? { executablePath: process.env.PURSUITS_QA_CHROMIUM } : {});
const out = process.env.PURSUITS_QA_OUT || 'pursuits-responsive-audit';
await mkdir(out, { recursive: true });
const keys = ['guitar', 'dance', 'running', 'languages'];
// Synthetic archive records used only by this test, not by the published site.
const rows = Array.from({ length: 74 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 8, 19 + i)).toISOString().slice(0, 10);
  return { date, status: 'complete', schemaVersion: 1, day: null, dayEvent: null,
    sleep: { hours: 7, napHours: 0 }, weather: { flags: [] }, food: {}, diary: { words: 500 }, work: { hours: 5 },
    hobbies: { guitarMinutes: 45 + i % 5, danceMinutes: i % 3 ? 0 : 60, runningMiles: i % 4, languageMinutes: 30 },
    audiobook: { minutes: 0 }, public: { summary: 'Synthetic test record' } };
});
const meta = { schemaVersion: 1, availableYears: [2026], dataThrough: rows.at(-1).date, latestCompleteDate: rows.at(-1).date,
  timeZone: 'America/Chicago', updatedAt: rows.at(-1).date, recordCount: rows.length, supportedViews: [], supportedMetrics: [] };
async function pageFor(width, touch = false) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: touch, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    // Never load or play audio/video during layout tests.
    if (request.resourceType() === 'media') return route.abort();
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'script.google.com') {
      const data = url.searchParams.get('view') === 'meta' ? meta : rows;
      return route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
    }
    return route.abort();
  });
  return { page, errors };
}
async function noDuplicates(page) {
  const duplicates = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  assert.deepEqual(duplicates, []);
}
async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Page overflows viewport horizontally');
}
try {
  for (const width of [1440, 820, 1024, 1920]) {
    const { page, errors } = await pageFor(width);
    await page.goto(origin + '/pursuits/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-desktop-pursuit][data-mounted]').last().waitFor();
    const desktopNav = page.locator('header .desktop-nav');
    const statsLink = desktopNav.locator('.desktop-links > .nav-tooltip-wrapper > a[href="/stats/"]');
    const pursuitsMenu = desktopNav.locator('.desktop-dropdown:has(> .pursuits-panel)');
    assert.equal(await statsLink.count(), 1, 'Stats is a direct top-level link');
    assert.equal(await desktopNav.locator('a[href="/stats/#daily"]').count(), 0, 'Daily Snapshot is not a separate header destination');
    assert.equal(await statsLink.getAttribute('aria-current'), null, 'Stats is not active while browsing Pursuits');
    assert.equal(await pursuitsMenu.count(), 1, 'Pursuits has its own dropdown');
    assert.ok(await pursuitsMenu.evaluate(el => el.classList.contains('section-active')));
    assert.deepEqual(await pursuitsMenu.locator('.dropdown-panel a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/pursuits/', ...keys.map(key => '/pursuits/#' + key)]);
    if (width > 1000) {
      assert.ok(await statsLink.isVisible());
      const railFits = await desktopNav.evaluate(nav => {
        const brand = nav.querySelector('.brand-link').getBoundingClientRect();
        const links = nav.querySelector('.desktop-links').getBoundingClientRect();
        const rail = nav.querySelector('.right-rail').getBoundingClientRect();
        return brand.right <= links.left + 2 && links.right <= rail.left + 2;
      });
      assert.ok(railFits, 'Top-level menu fits between brand and contact links');
      await pursuitsMenu.locator('summary').hover();
      await pursuitsMenu.locator('a[href="/pursuits/#guitar"]').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      assert.equal(await pursuitsMenu.getAttribute('open'), null);
    }
    for (const key of keys) {
      const section = page.locator('#' + key);
      assert.equal(await section.locator('[data-embedded-pursuit]').count(), 1);
      assert.equal(await section.isVisible(), true);
      await section.locator('[data-pursuit-chart-host] svg').waitFor();
      assert.notEqual(await section.locator('[data-detail-lifetime]').innerText(), '—');
      if (key !== 'guitar') {
        await section.locator('[data-month-body]').waitFor();
        assert.ok(await section.locator('.log-steps details[open]').count() > 0);
      }
      // Desktop header retains individual anchor links.
      assert.ok(await page.locator('header a[href="/pursuits/#' + key + '"]').count());
      await page.locator('[data-pursuit-summary="' + key + '"] > a').click();
      await page.waitForFunction(k => location.hash === '#' + k && Math.abs(document.getElementById(k).getBoundingClientRect().top) < 180, key);
    }
    if (width === 1440) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: out + '/desktop-overview.png' });
      await page.locator('#running').screenshot({ path: out + '/desktop-running.png' });
      await page.locator('#guitar').screenshot({ path: out + '/desktop-guitar.png' });
    }
    await noDuplicates(page);
    await noOverflow(page);
    // Catch visible clipping even when the main shell masks horizontal overflow.
    const layoutIssues = await page.evaluate(() => {
      const issues = [];
      const selectors = ['.pursuits-live-overview', '[data-desktop-pursuit] .pursuits-live-detail', '[data-desktop-pursuit] .pursuits-context'];
      for (const el of document.querySelectorAll(selectors.join(','))) {
        const bounds = el.getBoundingClientRect();
        const parent = el.closest('.pursuits-live-teleport').getBoundingClientRect();
        if (bounds.right > parent.right + 2 || bounds.left < parent.left - 2) issues.push(el.className + ' clips its container');
      }
      for (const hero of document.querySelectorAll('[data-desktop-pursuit] .hero')) {
        if (hero.getBoundingClientRect().height > 200) issues.push('Tall section banner: ' + hero.textContent.trim().slice(0, 40));
      }
      return issues;
    });
    assert.deepEqual(layoutIssues, [], 'Desktop panels fit and section headings remain compact');
    await page.locator('#guitar [data-guitar-tab="songs"]').click();
    assert.equal(await page.locator('#guitar [data-guitar-section="songs"]').last().isVisible(), true);
    assert.equal(await page.locator('#guitar [data-guitar-section="skills"]').first().isVisible(), false);
    assert.equal(await page.locator('#guitar .repertoire-card:visible').count(), 12);
    await page.locator('#guitar #song-search').fill('zzzz-nonexistent');
    assert.equal(await page.locator('#guitar .repertoire-card:visible').count(), 0);
    await page.locator('#guitar #song-search').fill('');
    await page.locator('#guitar [data-guitar-tab="skills"]').click();
    assert.equal(await page.locator('#guitar #roadmap-section').isVisible(), true);
    await page.locator('#guitar [data-guitar-tab="library"]').click();
    assert.equal(await page.locator('#guitar #resources-title').isVisible(), true);
    await page.locator('#guitar [data-guitar-tab="practice"]').click();
    await page.locator('#dance [data-pursuit-chart="curve"]').click();
    assert.equal(await page.locator('#dance [data-pursuit-chart="curve"]').evaluate(el => el.classList.contains('is-active')), true);
    await page.locator('#running [data-prev]').click();
    await page.locator('#running [data-calendar-link]').click();
    const calendarUrl = new URL(page.url());
    assert.equal(calendarUrl.searchParams.get('pursuits'), 'running');
    assert.equal(calendarUrl.hash, '#calendar');
    assert.ok(calendarUrl.searchParams.has('year') && calendarUrl.searchParams.has('month'));
    assert.equal(await page.locator('[data-desktop-pursuit][data-mounted]').count(), 4);
    if (width === 1440) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: out + '/desktop-overview.png' });
      await page.locator('#running').scrollIntoViewIfNeeded();
      await page.locator('#running').screenshot({ path: out + '/desktop-running.png' });
      await page.locator('#guitar').screenshot({ path: out + '/desktop-guitar.png' });
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Desktop', width, 'passed');
  }
  for (const [width, touch] of [[390, true], [768, true], [1024, true]]) {
    const { page, errors } = await pageFor(width, touch);
    await page.goto(origin + '/pursuits/', { waitUntil: 'domcontentloaded' });
    await page.locator('main[data-hub="overview"]').waitFor();
    assert.equal(await page.locator('[data-embedded-pursuit]').count(), 0);
    for (const key of keys) {
      await page.locator('[data-pursuit-summary="' + key + '"] > a').click();
      assert.equal(await page.locator('#pursuit-detail').count(), 1);
      assert.equal(await page.locator('#pursuit-detail').getAttribute('data-embedded-pursuit'), key);
      await noDuplicates(page);
      await noOverflow(page);
      if (key === 'guitar') await page.locator('[data-guitar-tab="practice"]').click();
      else await page.locator('[data-log-tab="progress"]').click();
      await page.locator('#pursuit-detail [data-pursuit-chart-host] svg').waitFor();
      await page.locator('[data-hub-overview]').click();
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Mobile', width, 'passed');
  }
  const { page, errors } = await pageFor(1440);
  await page.goto(origin + '/pursuits/guitar/#song-grid', { waitUntil: 'domcontentloaded' });
  await page.waitForURL('**/pursuits/#guitar/song-grid');
  await page.locator('#guitar [data-desktop-panel="songs"]').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('main[data-hub="guitar"] #pursuit-detail[data-panel="songs"]').waitFor();
  await noDuplicates(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#languages [data-embedded-pursuit]').waitFor();
  await noDuplicates(page);
  for (const key of keys.slice(1)) {
    await page.goto(origin + '/pursuits/' + key + '/?legacy=1#roadmap', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(url => url.pathname === '/pursuits/' && url.hash === '#' + key + '/roadmap' && url.searchParams.get('legacy') === '1');
    await page.locator('#' + key + ' .log-skills').waitFor();
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Legacy URLs and responsive reparenting passed');
  for (const width of [390,1440]) {
    const {page: tab,errors: issues} = await pageFor(width)
    const records = new Map()
    await tab.route('**/api/songbook/*', route => {
      const req = route.request()
      const owner = req.url().endsWith('/owner')
      if (req.method() === 'POST') {
        assert.ok(owner)
        const song = req.postDataJSON()
        song.version++
        records.set(song.id,song)
        return route.fulfill({json:song})
      }
      const songs = [...records.values()].map(({personal,...song})=>owner?{...song,personal}:song)
      return route.fulfill({json:{owner,songs}})
    })
    await tab.emulateMedia({colorScheme:'dark'})
    await tab.goto(origin+'/pursuits/?editSongs=1#guitar/song-grid',{waitUntil:'domcontentloaded'})
    await tab.getByRole('button',{name:'+ Add song',exact:true}).click()
    const form = tab.locator('.book-editor')
    assert.ok(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await form.locator('[name=title]').fill('Synthetic practice entry')
    await form.locator('.book-save').click()
    await tab.locator('.song-dialog[open] .dialog-head .book-action').click()
    await form.locator('[name=chords]').fill('Am · G7')
    const area = form.locator('[name=personal]')
    await area.fill('Synthetic private note\n\n[Verse]\nTest line')
    await area.press('End')
    await area.press('Home')
    await form.locator('.chord-tools').getByText('Am',{exact:true}).click()
    assert.ok((await area.inputValue()).includes('[Am]Test line'))
    assert.equal(await form.locator('.arrangement-preview .lyric-chord').count(),1)
    await form.locator('[name=links]').fill('https://youtu.be/abcdefghijk\nhttps://youtu.be/abcdefghijl')
    await form.locator('.book-save').click()
    await tab.locator('.score-dialog .lyric-line').filter({hasText:'Synthetic private note'}).waitFor()
    for(const mode of ['?editSongs=1','']) {
      await tab.goto(origin+'/pursuits/'+mode+'#guitar/song-grid',{waitUntil:'domcontentloaded'})
      await tab.locator(mode?'.repertoire-toolbar .book-save':'.book-login').waitFor()
      await tab.locator('#song-search').fill('Synthetic practice entry')
      await tab.getByText('Synthetic practice entry',{exact:true}).click()
      const reader=tab.locator('.score-dialog[open]')
      assert.ok(await reader.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'))
      if(mode) {
        await reader.getByText('Hide chords').click()
        assert.equal(await reader.locator('.lyric-chord').isVisible(),false)
        await reader.getByText('Show chords').click()
        assert.ok(await reader.locator('.lyric-chord').isVisible())
      }
      assert.equal(await tab.locator('.song-dialog[open] [data-video-id]').count(),2)
      assert.equal(await tab.locator('.score-dialog .lyric-line').filter({hasText:'Synthetic private note'}).count(),mode?1:0)
      assert.equal(await tab.locator('.song-dialog[open] .dialog-head .book-action').count(),mode?1:0)
    }
    assert.deepEqual(issues,[])
    await tab.close()
    console.log('Songbook editor passed at',width)
  }
} finally {
  await browser.close();
}
