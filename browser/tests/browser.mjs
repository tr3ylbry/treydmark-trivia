import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const playwright = require(process.env.PLAYWRIGHT_DIR ?? 'playwright');
const base = fileURLToPath(new URL('../', import.meta.url));
const url =
  process.env.TRIVIA_TEST_URL ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const answers = {
  'Earth’s companion': 'What is Luna?',
  'Small worlds': 'Mercury',
  'A bright evening': 'Venus',
  'A red world': 'Mars',
  'An outer giant': 'Jupiter',
  'An icy surface': 'Europa',
  'Distant orbits': 'Neptune',
  'On its side': 'Uranus',
  'Hazes and lakes': 'Titan',
  'In the asteroid belt': 'Ceres',
};
const checkWidth = async (page) =>
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    'No horizontal page overflow',
  );
const errors = [];
for (const [browserName, width, height, pack] of [
  ['chromium', 1280, 900, 'warmup'],
  ['chromium', 320, 780, 'standard-v2'],
  ['webkit', 390, 844, 'standard-v2'],
]) {
  const browser = await playwright[browserName].launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width, height },
      offline: !process.env.TRIVIA_TEST_URL && browserName !== 'webkit',
      acceptDownloads: true,
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      Math.random = () => 0.999999;
    });
    page.on('pageerror', (error) => errors.push(error.message));
    const requests = [];
    page.on('request', (req) => {
      if (/^https?:/.test(req.url()) && ![url, new URL('game.js', url).href, new URL('style.css', url).href].includes(req.url())) requests.push(req.url());
    });
    await page.goto(url);
    const back = page.locator('#mast .labs-link');
    assert.equal(await back.count(), process.env.TRIVIA_TEST_URL ? 1 : 0);
    if (process.env.TRIVIA_TEST_URL) assert.equal(await back.getAttribute('href'), '/labs#trivia-title');
    await checkWidth(page);
    await page.screenshot({
      path: join(
        base,
        'previews',
        process.env.TRIVIA_TEST_URL ? 'site' : 'file',
        browserName + '-' + width + '-lobby.png',
      ),
      fullPage: true,
    });
    const solar = page.locator('[data-pack="standard-v2"]');
    const opponent = mode => page.locator('input[name="opponent"][value="' + mode + '"]');
    if (browserName === 'chromium' && width === 1280) {
      await page.keyboard.press('Tab');
      assert.match(await page.evaluate(() => document.activeElement.className), /skip/);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.pack), 'daily-v6');
      for (const group of ['All', 'Science', 'Places & history', 'Arts & culture']) {
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.dataset.group), group);
      }
      await page.keyboard.press('Tab');
      assert.ok(await solar.evaluate(el => el === document.activeElement));
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'view-title');
      for (const name of ['difficulty','length','opponent']) {
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.name), name);
        if (name === 'difficulty') await page.keyboard.press('ArrowLeft');
        if (name === 'opponent') {
          assert.ok(await opponent('quick').isChecked());
          await page.keyboard.press('ArrowRight');
          assert.ok(await opponent('focused').isChecked());
          assert.match(await page.locator('#index-help').textContent(), /perfect score can still tie/);
          await page.keyboard.press('ArrowRight');
        }
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'start');
    } else {
      await solar.click();
      assert.ok(await opponent('quick').isChecked());
      await opponent('full').check();
      await page.locator('#start').focus();
    }
    assert.ok(await page.locator('input[value="' + pack + '"]').isChecked());
    assert.ok(await opponent('full').isChecked());
    assert.match(await page.locator('#index-help').textContent(), /hint, even when closed/);
    // Observe the production handoff without changing any decisions.
    const observeSearch = () => page.evaluate(() => {
      const retrieve = IndexSearch.retrieve;
      window.searchInputs = [];
      IndexSearch.retrieve = (...args) => {
        const [prompt, hint, docs, policy, version] = args;
        window.searchInputs.push({ prompt, hint, notesOnly: docs === Catalog.scope(Catalog.packs.warmup, 0, 3).corpus && docs.length === 33,
          policy, version, count: args.length });
        return retrieve(...args);
      };
    });
    await observeSearch();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'view-title');
    assert.deepEqual(await page.evaluate(() => window.searchInputs), [{
      prompt: await page.locator('.quiz').textContent(),
      hint: await page.locator('.hint p').textContent(),
      notesOnly: true, policy: 'full', version: 3, count: 5,
    }]);
    for (let n = 0; n < 5; n++) {
      if (n === 0 || n === 2) {
        const before = await page.locator('#view-title').textContent();
        await page.reload();
        assert.equal(
          await page.locator('#view-title').textContent(),
          before,
          'Page reload restores active clue',
        );
      }
      const title = await page.locator('#view-title').textContent();
      assert.equal(
        await page.getByText('Accepted answer:', { exact: true }).count(),
        0,
        'No answer shown before submission',
      );
      const hint = page.locator('.hint summary');
      assert.equal(await hint.textContent(), 'Show hint');
      await hint.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.hint').getAttribute('open'), '');
      await page.getByText('Hide hint', { exact: true }).waitFor();
      await page.locator('#guess').focus();
      if (n === 0) {
        await page.keyboard.press('Enter');
        assert.equal(await page.getByRole('alert').textContent(), 'Enter an answer first.');
        await checkWidth(page);
        await page.screenshot({
          path: join(
            base,
            'previews',
            process.env.TRIVIA_TEST_URL ? 'site' : 'file',
            browserName + '-' + width + '-clue.png',
          ),
          fullPage: true,
        });
      }
      await page.keyboard.insertText(n === 1 ? '<b>untrusted</b>' : answers[title]);
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'view-title');
      await checkWidth(page);
      if (n < 4) {
        assert.equal(await page.getByText('Accepted answer:', { exact: true }).count(), 1);
        for (const label of ['Opponent retrieved:', 'Answer support:']) {
          const panel = page.locator('details').filter({hasText: label});
          await panel.locator('summary').press('Enter');
          assert.match(await panel.locator('a').getAttribute('href'), /^https:\/\/science\.nasa\.gov\//);
          assert.equal(await panel.locator('a').isVisible(), true);
        }
        if (n === 1)
          assert.equal(
            await page.locator('.output b').count(),
            3,
            'answer rendered as text, not markup',
          );
        await page.locator('#next').focus();
        await page.keyboard.press('Space');
      }
    }
    assert.equal(
      await page.locator('[aria-label="Game scores"] .score').first().locator('b').textContent(),
      '400',
    );
    assert.equal(
      await page.locator('[aria-label="Game scores"] .score').last().locator('b').textContent(),
      '500',
    );
    await page.reload();
    assert.equal(await page.locator('#view-title').textContent(), 'The Index wins.');
    await page.locator('#missed').focus();
    assert.equal(await page.locator('.results .labs-link').count(), process.env.TRIVIA_TEST_URL ? 1 : 0);
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#review > ul > li').count(), 1);
    await page.screenshot({
      path: join(
        base,
        'previews',
        process.env.TRIVIA_TEST_URL ? 'site' : 'file',
        browserName + '-' + width + '-results.png',
      ),
      fullPage: true,
    });
    const promise = page.waitForEvent('download');
    await page.locator('#download').focus();
    await page.keyboard.press('Enter');
    const download = await promise;
    assert.equal(download.suggestedFilename(), 'treydmark-trivia-browser-results.json');
    const receipt = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.deepEqual(receipt.totals, { player: 400, computer: 500 });
    assert.equal(receipt.rounds.length, 5);
    assert.equal(receipt.indexMode, 'full');
    await page.locator('#change').click();
    await page.locator('#history').click();
    assert.match(await page.locator('#history-0').textContent(), /400 : 500/);
    await page.locator('#history-0').click();
    for (const [policy, label, points] of [['quick', 'Quick Index', 200], ['focused', 'Focused Index', 400]]) {
      await page.locator('#change').click();
      await solar.click();
      await page.locator('input[value="standard-v2"]').check();
      await opponent(policy).check();
      await page.locator('#start').click();
      for (let n = 0; n < 5; n++) {
        if (n === 1) {
          await page.reload();
          await observeSearch(); // Recovery has already committed the second clue.
        }
        assert.equal(await page.locator('.score-label').last().textContent(), label);
        assert.equal(await page.locator('.output').count(), 0);
        await page.locator('#guess').fill(answers[await page.locator('#view-title').textContent()]);
        await page.locator('#guess').press('Enter');
        if (n === 0) {
          assert.match(await page.locator('.output').textContent(), /Abstained:/);
          assert.equal(await page.getByText(/Opponent retrieved:/).count(), 0);
          assert.equal(await page.getByText(/Answer support:/).count(), 1);
          await page.locator('.inside-index summary').press('Enter');
          assert.match(await page.locator('.index-call').textContent(), /Passed/);
          await checkWidth(page);
        }
        await checkWidth(page);
        if (n < 4) await page.locator('#next').click();
      }
      assert.equal(await page.locator('#view-title').textContent(), 'You beat the Index.');
      assert.equal(await page.locator('.score b').last().textContent(), String(points));
    }
    await page.locator('#change').click();
    await page.locator('#history').click();
    await page.locator('#history-1').click();
    await page.locator('#again').click();
    assert.equal(await page.locator('.score-label').last().textContent(), 'Quick Index');
    assert.deepEqual(await page.evaluate(() => window.searchInputs.map(s => s.policy)),
      ['focused', 'focused', 'focused', 'quick'],
      'After recovery: one search each for clues 3 to 5 and one for replay');
    assert.equal(await page.locator('#guess').count(), 1);
    assert.equal(requests.length, 0, 'No external HTTP(S) requests in a built-in game');
    console.log(
      browserName +
        ' ' +
        width +
        'px: no external requests, keyboard, five clues, reload, scoring, review, download, history and replay passed.',
    );
  } finally {
    await browser.close();
  }
}
assert.deepEqual(errors, []);
