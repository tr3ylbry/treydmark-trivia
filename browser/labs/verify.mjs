import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const study = '/labs/treydmark-trivia';
const base = '/labs/trivia/v1.0.0-rc.1/';
const play = base + 'index.html';
const types = { 'index.html': 'text/html', 'game.js': 'text/javascript', 'style.css': 'text/css' };

export async function boundary(origin, production) {
  const denied = [study, ...Object.keys(types).map(name => base + name), base + 'manifest.json'];
  if (production) denied.push('/labs', '/labs/cluelab');
  for (const path of denied) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path + ' returned ' + response.status);
  }
  for (const path of ['/', '/sitemap.xml']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert.doesNotMatch(await response.text(), /(?:href="|<loc>)(?:https:\/\/www\.treydmarktech\.com)?\/labs/);
  }
  if (!production) {
    const home = await (await fetch(origin + '/labs')).text();
    assert.ok(home.includes('href="/labs/cluelab"'));
    assert.ok(!home.includes('href="' + play + '"'));
  }
  console.log(production ? 'Production unavailable' : 'Mismatched manifest unavailable, legacy draft retained');
}

export async function verify(origin, files) {
  for (const [name, type] of Object.entries(types)) {
    const response = await fetch(origin + base + name);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type').split(';')[0], type);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    assert.match(response.headers.get('content-security-policy'), /connect-src https:\/\/en.wikipedia.org;/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), files.get('/trivia/' + name).bytes);
  }
  for (const name of ['manifest.json', 'Treydmark%20Trivia.html', 'field-guide.png']) {
    assert.equal((await fetch(origin + base + name)).status, 404);
  }
  const output = new URL('../../private/stage7/checks/', import.meta.url);
  await mkdir(output, { recursive: true });
  for (const [engine, width, height] of [[chromium, 1440, 960], [webkit, 390, 844]]) {
    const browser = await engine.launch();
    try {
      const mobile = width < 500;
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile,
        reducedMotion: 'reduce', acceptDownloads: true });
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const el = selector => page.locator(selector);
      const activate = async selector => {
        if (mobile) await el(selector).tap();
        else await el(selector).press('Enter');
      };
      const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const capture = async label => {
        await fits();
        await page.screenshot({ fullPage: true, path: fileURLToPath(new URL(width + '-' + label + '.png', output)) });
      };
      await page.goto(origin + '/labs');
      await el('#trivia-title').waitFor();
      await capture('labs');
      await activate('a[href="' + study + '"]');
      await el('#miss').waitFor();
      await page.reload();
      await el('meta[name=robots][content*="noindex"]').waitFor({ state: 'attached' });
      assert.equal(await el('article img').evaluate(async image => { await image.decode(); return image.naturalWidth; }), width);
      await capture('case');
      await activate('a[href="#miss"]');
      await page.waitForURL(origin + study + '#miss');
      await activate('a[href="' + play + '"]');
      await page.waitForURL(origin + play);
      await el('#history').waitFor();
      await capture('start');
      await activate('[data-pack="wildlife-v1"]');
      await el('[name=length][value="3"]').check();
      await activate('#start');
      await activate('.hint summary');
      const first = await el('#prompt').textContent();
      const answer = await page.evaluate(prompt => Catalog.packs['wildlife-v1'].clues.find(q => q[1] === prompt)[3], first);
      await el('#guess').fill(answer);
      await activate('#guess-form button');
      await page.locator('.evidence summary').last().click();
      await capture('source');
      await page.reload();
      assert.ok((await el('.output').textContent()).includes(answer));
      for (let i = 1; i < 3; i++) {
        await activate('#next');
        await el('#guess').fill('unknown');
        await activate('#guess-form button');
      }
      if (mobile) await el('.review-title label').tap();
      else await el('#missed').press('Space');
      assert.equal(await el('#review li').count(), 2);
      const download = page.waitForEvent('download');
      await activate('#download');
      const receipt = JSON.parse(await readFile(await (await download).path(), 'utf8'));
      assert.equal(receipt.totals.player, 100);
      assert.equal(receipt.rounds.length, 3);
      await capture('results');
      await page.goBack();
      await el('#miss').waitFor();
      await activate('a[href="/labs/cluelab"]');
      await el('img[alt*="recovered"]').waitFor();
      await activate('nav[aria-label=Breadcrumb] a');
      await activate('a[href="' + play + '"]');
      await activate('#again');
      assert.deepEqual(await el('.score b').allTextContents(), ['0', '0']);
      await page.goBack();
      await el('#trivia-title').waitFor();
      await activate('a[href="' + study + '"]');
      await activate('nav[aria-label="Continue exploring"] a[href="/labs"]');
      await el('#trivia-title').waitFor();
      assert.deepEqual(errors, []);
      console.log(engine.name(), width, 'navigation, recovery, receipt, replay passed');
    } finally {
      await browser.close();
    }
  }
  const suites = [['curated-browser.mjs'], ['topic-browser.mjs']];
  if (process.argv.includes('--live')) suites.push(['topic-browser.mjs', '--live']);
  for (const [suite, ...args] of suites) {
    const test = spawn(process.execPath, [fileURLToPath(new URL('../tests/' + suite, import.meta.url)), ...args], {
      env: { ...process.env, TRIVIA_TEST_URL: origin + play, TRIVIA_CAPTURE_DIR: fileURLToPath(output) }, stdio: 'inherit',
    });
    assert.equal((await once(test, 'exit'))[0], 0, suite);
  }
}
