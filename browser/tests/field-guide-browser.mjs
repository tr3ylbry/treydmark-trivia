import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const playwright = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR ?? 'playwright');
const site = process.env.TRIVIA_TEST_URL;
const url = site ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const store = 'treydmark-trivia-player-led-preview-v1';
const saveDir = new URL('../previews/' + (site ? 'site' : 'file') + '/', import.meta.url);

for (const [engine, width, height] of [
  ['chromium', 1440, 960],
  ['webkit', 390, 844],
]) {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.setDefaultTimeout(6500);
    const el = (selector) => page.locator(selector);
    const activate = (selector) => (width < 500 ? el(selector).tap() : el(selector).click());
    const snapshot = () => page.evaluate((key) => localStorage.getItem(key), store);
    const fits = async () =>
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const capture = async (name) => {
      await fits();
      await page.screenshot({
        fullPage: true,
        path: fileURLToPath(new URL('guide-' + width + '-' + name + '.png', saveDir)),
      });
    };
    const guess = async (value) => {
      await el('#guess').fill(value);
      await activate('#guess-form button');
    };
    await page.goto(url);
    await capture('home');
    await activate('#privacy');
    await activate('#about details summary');
    assert.equal(await el('#note-credits li').count(), 239);
    assert.match(await el('#note-credits a').first().getAttribute('href'), /oldid=\d+$/);
    await page.keyboard.press('Escape');
    await activate('#help');
    assert.ok(await el('#guide').isVisible());
    await page.keyboard.press('Escape');
    assert.ok(await el('#help').evaluate((node) => node === document.activeElement));
    await activate('#history');
    assert.ok(await el('.empty').isVisible());
    await activate('#home');
    for (const group of ['Arts & culture', 'Places & history', 'Science', 'All']) {
      const selector = '[data-group="' + group + '"]';
      if (width < 500) await activate(selector);
      else await el(selector).press('Enter');
      assert.equal(await el(selector).getAttribute('aria-pressed'), 'true');
      assert.equal(await el('.topic:visible').count(), group === 'All' ? 14 : 4);
      if (group !== 'All') assert.equal(await el('.topic:visible[data-subject="' + group + '"]').count(), 4);
      await fits();
    }
    // Exercise the real Fresh match button, then clear this test profile.
    await activate('[data-pack="music-v2"]');
    assert.match(await el('#matchup').textContent(), /Try Quick/);
    assert.deepEqual(await el('#opponent small').allTextContents(), ['7/15 right', '8/15 right', '15/15 right']);
    await activate('[name="opponent"][value="focused"]');
    await activate('#start');
    const prompts = new Set();
    for (let game = 0; game < 3; game++) {
      const mode = ['focused', 'quick', 'full'][game];
      if (game) {
        const saved = await snapshot();
        await activate('[name="opponent"][value="' + mode + '"]');
        assert.equal(await snapshot(), saved);
        if (mode === 'full') assert.match(await el('#index-help').textContent(), /perfect score ties/);
        await activate('#fresh');
      }
      const active = JSON.parse(await snapshot()).state;
      assert.equal(active.indexMode, mode);
      assert.equal(active.pack, 'music-v2');
      assert.deepEqual(await el('.score b').allTextContents(), ['0', '0']);
      for (let n = 0; n < 5; n++) {
        prompts.add(await el('.quiz').textContent());
        await guess('skip');
        if (n < 4) await activate('#next');
      }
      await page.reload();
      await fits();
      assert.equal(await el('#fresh').count(), game < 2 ? 1 : 0);
      if (game < 2) assert.match(await el('#matchup').textContent(), new RegExp('0/' + prompts.size + ' '));
      else assert.equal(await el('#opponent').count(), 0);
    }
    assert.equal(prompts.size, 15);
    await activate('#change');
    assert.match(await el('[data-pack="music-v2"]').innerText(), /0\/15 fresh/);
    await page.evaluate(key => localStorage.removeItem(key), store);
    await page.reload();
    await activate('[data-pack="wildlife-v1"]');
    await activate('[name="opponent"][value="quick"]');
    await capture('setup');

    // Only seed the shuffle. The UI must earn both scores with the real scorer and Index.
    await page.evaluate(() => {
      const random = Math.random;
      const shuffle = [0.95, 0.94, 0.81, 0.5, 0.25, 0.7, 0.87, 0.5, 0.75];
      Math.random = () => shuffle.shift() ?? random();
    });
    await activate('#start');
    for (const [i, answer] of [
      'Cheetah',
      'Panda',
      'Zebra',
      'Platypus',
      'Komodo dragon',
    ].entries()) {
      if (i === 2) {
        assert.equal(await el('#view-title').textContent(), 'Forest stripes');
        assert.deepEqual(await el('.score b').allTextContents(), ['200', '0']);
        await capture('gameplay');
        await el('#guess').fill('draft');
        await activate('#help');
        await activate('#guide .primary');
        assert.equal(await el('#guess').inputValue(), 'draft');
        await activate('.hint summary');
        assert.ok(await el('.hint p').isVisible());
      }
      await guess(answer);
      if (i === 2) {
        assert.match(await el('.output').textContent(), /Okapi/);
        assert.deepEqual(await el('.score b').allTextContents(), ['200', '100']);
        await activate('.evidence:last-child summary');
        await capture('reveal');
      }
      if (i < 4) await activate('#next');
    }
    assert.deepEqual(await el('.score b').allTextContents(), ['400', '300']);
    assert.equal(await el('#view-title').textContent(), 'You beat the Index.');
    assert.deepEqual(JSON.parse(await snapshot()).state.rounds.map(r => r.opponent.answer),
      [null, null, 'Okapi', 'Platypus', 'Komodo dragon']);
    assert.equal(await el('.cup').count(), 1);
    await capture('results');
    await activate('#missed');
    assert.equal(await el('.row').count(), 1);
    await activate('.row>details>summary');
    await activate('.inside-index summary');
    assert.match(await el('.index-call').innerText(), /Picked Okapi/);
    await capture('inside-index');
    assert.deepEqual(await el('.evidence summary').allTextContents(), [
      'Opponent retrieved: Okapi',
      'Answer support: Okapi',
    ]);
    await activate('.evidence:last-child summary');
    assert.equal(
      await el('.expanded a').last().getAttribute('href'),
      'https://animals.sandiegozoo.org/animals/okapi',
    );
    await fits();

    // Keep the first finished game while pausing a scored second match.
    await activate('[name="opponent"][value="full"]');
    await activate('#again');
    assert.equal(JSON.parse(await snapshot()).state.indexMode, 'quick');
    await guess('x'.repeat(120));
    await fits();
    const paused = await snapshot();
    await activate('#home');
    assert.ok(await el('#resume').isVisible());
    await activate('#history');
    await capture('history');
    await activate('#history-0');
    assert.equal(await el('#fresh').count(), 0);
    assert.equal(await el('#opponent').count(), 0);
    await activate('#again');
    await el('#replace').waitFor();
    await page.keyboard.press('Escape');
    await el('#replace').waitFor({ state: 'hidden' });
    await activate('#home');
    assert.equal(await snapshot(), paused);
    await activate('#resume');
    assert.match(await el('.output').textContent(), /x{120}/);
    await page.reload();
    assert.equal(await snapshot(), paused);
    await activate('#next');
    const second = await el('.quiz').textContent();
    await activate('#home');
    await activate('[data-pack="daily-v6"]');
    await activate('#start');
    await activate('#replace .secondary');
    await activate('#topics');
    await activate('#resume');
    assert.equal(await el('.quiz').textContent(), second);
    await activate('#home');
    await activate('[data-pack="daily-v6"]');
    await activate('#start');
    await activate('#replace .primary');
    await el('#guess').waitFor();
    const after = JSON.parse(await snapshot());
    assert.equal(after.state.pack, 'daily-v6');
    assert.deepEqual(after.history, JSON.parse(paused).history);
    assert.deepEqual(after.state.rounds, []);
    await page.setViewportSize({ width: 320, height: 700 });
    await fits();
    await activate('#home');
    await fits();
    await page.evaluate(() => document.documentElement.style.setProperty('font-size', '150%', 'important'));
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), '24px');
    await fits();
    await activate('#resume');
    await fits();
    await guess('extra');
    await fits();
    await page.setViewportSize({ width: 844, height: 390 });
    await fits();
    await activate('#next');
    await fits();

    // A pre-mode, pre-length save must keep its scored round and the original Full policy.
    const legacy = JSON.stringify({
      state: {
        pack: 'warmup',
        order: [0, 1, 2, 3, 4],
        index: 0,
        rounds: [
          {
            guess: 'Luna',
            player: 100,
            computer: 100,
            opponent: { answer: 'The Moon', evidence: 'moon' },
          },
        ],
      },
      history: [],
    });
    await page.evaluate(([key, raw]) => localStorage.setItem(key, raw), [store, legacy]);
    await page.reload();
    assert.equal(await snapshot(), legacy);
    assert.match(await el('.output').textContent(), /Luna/);
    assert.equal(await el('.score-label').last().textContent(), 'Full Index');
    await activate('.inside-index summary');
    assert.match(await el('.index-call').innerText(), /Picked The Moon/);
    for (const answer of ['Mercury', 'Venus', 'Mars', 'Jupiter']) {
      await activate('#next');
      await guess(answer);
    }
    assert.equal(await el('#view-title').textContent(), 'It’s a tie.');
    assert.deepEqual(await el('.score b').allTextContents(), ['500', '500']);
    await activate('#missed');
    assert.equal(await el('#review').textContent(), 'No missed clues.');
    await fits();

    // Denied storage still supports in-tab resume.
    const denied = await browser.newPage({ viewport: { width: 320, height: 700 } });
    denied.on('pageerror', (err) => errors.push(err.message));
    await denied.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error('not available');
        },
      }),
    );
    await denied.goto(url);
    assert.match(await denied.locator('.notice').textContent(), /unavailable/);
    await denied.locator('[data-pack="orchestra-v1"]').click();
    await denied.locator('#start').click();
    await denied.locator('#guess').fill('one');
    await denied.locator('#guess').press('Enter');
    await denied.locator('#home').click();
    await denied.locator('#resume').click();
    assert.match(await denied.locator('.output').textContent(), /one/);
    assert.deepEqual(errors, []);
    console.log(
      engine,
      width,
      'Field Guide: help, scripted 400:300, sources, review, pause, replacement and in-tab recovery passed',
    );
  } finally {
    await browser.close();
  }
}
