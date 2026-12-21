import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const playwright = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR ?? 'playwright');
const url = process.env.TRIVIA_TEST_URL ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const matches = ['landmarks-v1', 'wildlife-v1', 'orchestra-v1'].flatMap((key, i) =>
  ['quick', 'focused', 'full'].map((mode, j) => [key, mode, [3, 5, 10][(i+j)%3]]));
matches.push(['mix-v2', 'focused', 10], ['daily-v2', 'quick', 5]);

for (const [engine, width] of [['chromium', 1280], ['webkit', 320]]) {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({ viewport: { width, height: 820 }, acceptDownloads: true });
    let page;
    const errors = [];
    context.on('weberror', error => errors.push(error.error().message));
    context.on('request', r => {
      if (/^https?:/.test(r.url()) && ![url, new URL('style.css', url).href, new URL('game.js', url).href].includes(r.url()))
        errors.push(r.url());
    });
    const fits = async () =>
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await context.addInitScript(() => { Math.random = () => 0.999999; });
    page = await context.newPage();
    await page.goto(url);
    const el = selector => page.locator(selector);
    for (const [key, mode, length] of matches) {
      // Exercise cross-tab recovery and avoid eleven consecutive downloads in
      // one tab. Keep the same storage and check every receipt.
      if (key === 'mix-v2') {
        await page.close();
        page = await context.newPage();
        await page.goto(url);
        assert.equal(await el('#history').count(), 1);
      }
      await el('[data-pack="' + key + '"]').click();
      const size = el('input[name="length"][value="' + length + '"]');
      assert.equal(await size.isDisabled(), key === 'daily-v2');
      if (key !== 'daily-v2') await size.check();
      assert.ok(await size.isChecked());
      await el('input[name="opponent"][value="' + mode + '"]').check();
      if (mode === 'full') assert.match(await el('#index-help').textContent(), /perfect score ties/);
      await fits();
      await el('#start').press('Enter');
      const questions = [];
      for (let i = 0; i < length; i++) {
        assert.ok((await el('#stage .kicker').textContent()).startsWith('Clue ' + (i+1) + ' of ' + length));
        assert.equal(await el('.output').count(), 0);
        const prompt = await el('.quiz').textContent();
        questions.push(prompt);
        const [answer, credit] = await page.evaluate(({ key, prompt }) => {
          const pack = Catalog.packs[key];
          const position = pack.clues.findIndex(q => q[1] === prompt);
          return [pack.clues[position][4].at(-1), Catalog.scope(pack, position).credit];
        }, { key, prompt });
        if (!i) await el('details summary').press('Enter');
        await el('#guess').fill(i ? answer : 'unknown');
        await el('#guess').press('Enter');
        if (!i) {
          const result = await el('.output').textContent();
          await page.reload();
          assert.equal(await el('.output').textContent(), result);
          const support = el('details').filter({ hasText: 'Answer support:' });
          await support.locator('summary').press('Enter');
          assert.ok((await support.locator('a').textContent()).includes(credit));
          await fits();
        }
        if (i < length - 1) await el('#next').press('Enter');
      }
      assert.equal(new Set(questions).size, length);
      assert.equal(await el('#review > ul > li').count(), length);
      await el('#missed').check();
      assert.equal(await el('#review > ul > li').count(), 1);
      await fits();
      const pending = page.waitForEvent('download');
      await el('#download').press('Enter');
      assert.deepEqual(errors, []);
      const receipt = JSON.parse(await readFile(await (await pending).path(), 'utf8'));
      assert.equal(receipt.pack, key);
      assert.equal(receipt.indexMode, mode);
      assert.equal(receipt.totals.player, (length - 1) * 100);
      assert.deepEqual(receipt.rounds.map(r => r.clue), questions);
      assert.deepEqual(await el('.score b').allTextContents(), [String(receipt.totals.player), String(receipt.totals.computer)]);
      if (mode === 'full') assert.equal(receipt.totals.computer, length * 100);
      if (key === 'orchestra-v1' && mode === 'quick') {
        assert.equal(receipt.rounds[0].retrieved.title, 'Flute');
        assert.equal(receipt.rounds[0].support.title, 'Harp');
        assert.equal(receipt.totals.computer, 400);
      }
      if (key === 'daily-v2') {
        await page.reload();
        assert.ok((await el('#stage .kicker').textContent()).includes(receipt.date));
        await el('#change').press('Enter');
        await el('#history').press('Enter');
        assert.equal(await el('.review li').count(), 10);
        assert.match(await el('#stage').textContent(), /Daily Five streak in this history: 1/);
        assert.match(await el('#stage').textContent(), /Played all four topics/);
        await el('#history-0').click();
        await el('#again').press('Enter');
        assert.equal(await el('.quiz').textContent(), questions[0]);
        assert.deepEqual(await el('.score b').allTextContents(), ['0', '0']);
      } else await el('#change').press('Enter');
    }
    assert.deepEqual(errors, []);
    console.log(engine, width, 'curated: 11 matches, 69 clues, three modes, reloads, downloads and daily replay passed');
  } finally {
    await browser.close();
  }
}
