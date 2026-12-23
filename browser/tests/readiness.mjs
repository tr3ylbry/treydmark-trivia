import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const site = process.env.TRIVIA_TEST_URL;
const url = site ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const axe = process.env.AXE_PATH && await readFile(process.env.AXE_PATH, 'utf8');
const findings = new Set();
const key = 'treydmark-trivia-player-led-preview-v1';

async function check(page, screen, audit) {
  const width = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
  assert.ok(width[1] <= width[0], screen + ' overflow ' + width);
  if (!audit || !axe) return;
  if (!await page.evaluate(() => !!window.axe)) await page.evaluate(axe);
  const result = await page.evaluate(async () => {
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const report = await window.axe.run({ runOnly: { type: 'tag', values: tags } });
    return report.violations.flatMap(v => v.nodes.map(n => [v.id, n.target, n.failureSummary]));
  });
  for (const row of result) findings.add(screen + ' ' + JSON.stringify(row));
}

async function game(page, audit = false, large = false) {
  const fits = name => check(page, name, audit);
  const tap = selector => page.locator(selector).click();
  await fits('home');
  await tap('#help');
  await fits('help');
  await page.keyboard.press('Escape');
  await tap('[data-pack="wildlife-v1"]');
  await fits('setup');
  await tap('[name=length][value="3"]');
  await tap('#start');
  await page.locator('#guess').press('Enter');
  assert.equal(await page.locator('#guess').getAttribute('aria-invalid'), 'true');
  await tap('.hint summary');
  await fits('validation');
  for (let i = 0; i < 3; i++) {
    await page.locator('#guess').fill('x'.repeat(120));
    await page.locator('#guess').press('Enter');
    if (i < 2) {
      if (!i) {
        await page.reload();
        if (large)
          await page.addStyleTag({ content: ':root {font-size:200% !important}' });
        await page.locator('.evidence summary').last().click();
        await tap('.inside-index summary');
        assert.ok(await page.locator('.index-card').isVisible());
        await fits('recovered reveal');
      }
      await tap('#next');
    }
  }
  await tap('#missed');
  await page.locator('#review summary').first().click();
  await fits('results');
  await tap('#again');
  await fits('replay');
  await tap('#home');
  await tap('#history');
  await fits('history');
  await tap('#home');
  await tap('#topic');
  await fits('custom');
  await page.context().setOffline(true);
  await page.locator('#topic-query').fill('Test article');
  await page.locator('#topic-query').press('Enter');
  await page.locator('#topic-query:enabled').waitFor();
  await fits('offline');
  await page.context().setOffline(false);
  await tap('#topic-back');
  await page.evaluate(() => localStorage.setItem('unrelated', 'keep'));
  await tap('#privacy');
  await fits('privacy');
  await tap('#erase');
  await fits('confirm');
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(k => !!localStorage.getItem(k), key));
  await tap('#erase');
  await tap('#confirm-erase');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
  assert.equal(await page.evaluate(() => localStorage.getItem('unrelated')), 'keep');
  await tap('#history');
  assert.ok(await page.locator('.empty').isVisible());
  await tap('#home');
  assert.equal(await page.locator('#resume').count(), 0);
}

const engines = process.env.TRIVIA_FIREFOX ? [firefox] : [chromium, webkit];
for (const engine of engines) {
  const browser = await engine.launch({
    executablePath: process.env.FIREFOX_PATH, timeout: 12000,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 720 }, reducedMotion: 'reduce', hasTouch: true,
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('https://en.wikipedia.org/**', r => r.abort());
    await page.goto(url);
    console.log(engine.name(), browser.version(), 'load ms',
      await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0].duration)));
    await game(page, engine === chromium);
    if (!site && engine === chromium) {
      await page.addStyleTag({ content: ':root {font-size:200% !important}' });
      await game(page, false, true);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

if (site && !process.env.TRIVIA_FIREFOX) {
  const dir = fileURLToPath(new URL('./zoom', import.meta.url));
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: null,
    args: ['--window-size=1440,960', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  });
  try {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', { timeout: 6000 });
    const page = context.pages()[0];
    await page.route('https://en.wikipedia.org/**', r => r.abort());
    await page.goto(url);
    const dpr = await page.evaluate(() => devicePixelRatio);
    for (const factor of [2, 4, 1]) {
      const zoom = await worker.evaluate(async value => {
        const [tab] = await chrome.tabs.query({ active: true });
        await chrome.tabs.setZoom(tab.id, value);
        return chrome.tabs.getZoom(tab.id);
      }, factor);
      assert.ok(Math.abs(zoom - factor) < 1e-10);
      await page.waitForFunction(r => Math.abs(devicePixelRatio - r) < 1e-10, dpr * factor, { timeout: 5000 });
      console.log('Native zoom', zoom, await page.evaluate(() => [innerWidth, devicePixelRatio]));
      if (factor !== 1) {
        await page.evaluate(k => localStorage.removeItem(k), key);
        await page.reload();
        await game(page);
      }
    }
  } finally {
    await context.close();
  }
}
assert.deepEqual([...findings], []);
console.log('Readiness flows passed', axe ? 'with axe' : 'without optional axe');
