import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const playwright = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR ?? 'playwright');
const url = process.env.TRIVIA_TEST_URL ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const matches = ['landmarks-v1', 'wildlife-v1', 'orchestra-v1'].flatMap((key, i) =>
  ['quick', 'focused', 'full'].map((mode, j) => [key, mode, [3, 5, 10][(i+j)%3]]));
// Cover all fifteen positions in two games. Right / wrong / pass.
const expansion = {
  'elements-v2': { quick: [8,2,5], focused: [12,0,3], full: [15,0,0] },
  'missions-v2': { quick: [3,4,8], focused: [9,0,6], full: [15,0,0] },
  'history-v2': { quick: [6,3,6], focused: [9,0,6], full: [15,0,0] },
  'geography-v2': { quick: [6,2,7], focused: [13,0,2], full: [15,0,0] },
  'pop-v2': { quick: [7,4,4], focused: [9,0,6], full: [15,0,0] },
  'music-v2': { quick: [7,2,6], focused: [8,0,7], full: [15,0,0] },
  'television-v2': { quick: [5,4,6], focused: [12,0,3], full: [15,0,0] },
  'world-v2': { quick: [9,1,5], focused: [12,0,3], full: [15,0,0] },
};
for (const mode of ['quick', 'focused', 'full'])
  // Keep one finish for each expanded topic in the last eight slots.
  // The deterministic mixed draw then includes the other four topics.
  for (const length of [10, 5])
    for (const key of Object.keys(expansion)) matches.push([key, mode, length]);
matches.push(['mix-v6', 'focused', 10], ['daily-v6', 'quick', 5]);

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
    const played = new Map();
    for (const [matchIndex, [key, mode, length]] of matches.entries()) {
      // Exercise cross-tab recovery and avoid too many consecutive downloads in
      // one tab. Keep the same storage and check every receipt.
      if (matchIndex && matchIndex % 8 === 0) {
        await page.close();
        page = await context.newPage();
        await page.goto(url);
        assert.equal(await el('#history').count(), 1);
      }
      await el('[data-pack="' + key + '"]').click();
      const size = el('input[name="length"][value="' + length + '"]');
      assert.equal(await size.isDisabled(), key === 'daily-v6');
      if (key !== 'daily-v6') await size.check();
      assert.ok(await size.isChecked());
      await el('input[name="opponent"][value="' + mode + '"]').check();
      if (mode === 'full') assert.match(await el('#index-help').textContent(), /perfect score ties/);
      await fits();
      await el('#start').press('Enter');
      const questions = [];
      for (let i = 0; i < length; i++) {
        assert.ok((await el('#stage .kicker').textContent()).startsWith('Clue ' + (i+1) + ' of ' + length));
        assert.equal(await el('.output').count(), 0);
        assert.equal(await el('.inside-index').count(), 0);
        const prompt = await el('.quiz').textContent();
        questions.push(prompt);
        const [answer, credit] = await page.evaluate(({ key, prompt }) => {
          const pack = Catalog.packs[key];
          const position = pack.clues.findIndex(q => q[1] === prompt);
          return [pack.clues[position][4].at(-1), Catalog.scope(pack, position).credit];
        }, { key, prompt });
        if (!i) await el('.hint summary').press('Enter');
        await el('#guess').fill(i ? answer : 'unknown');
        await el('#guess').press('Enter');
        if (!i) {
          const result = await el('.output').textContent();
          const trace = el('.inside-index');
          await trace.locator('summary').press('Enter');
          const explanation = await trace.innerText();
          assert.match(explanation, /Inside the Index/);
          assert.ok(explanation.toLowerCase().includes(mode + ' index'));
          assert.equal(await trace.locator('.index-compare div').count(), 2);
          assert.equal(await trace.locator('blockquote').evaluate(node => {
            const copy = node.cloneNode(true);
            copy.querySelectorAll('.sr').forEach(label => label.remove());
            return copy.textContent;
          }), prompt);
          assert.ok(await trace.locator('.index-rank').count() <= 3);
          if (mode === 'quick' && key === 'orchestra-v1') {
            assert.match(explanation, /Passed.*apart/);
            assert.match(explanation, /Full Harp/);
            assert.deepEqual(await trace.locator('blockquote mark').allTextContents(), ['Keyword: concert', 'Keyword: instrument']);
          }
          await fits();
          await page.reload();
          assert.equal(await el('.output').textContent(), result);
          await trace.locator('summary').press('Enter');
          assert.equal(await trace.innerText(), explanation);
          const support = el('details').filter({ hasText: 'Answer support:' });
          await support.locator('summary').press('Enter');
          assert.ok((await support.locator('a').textContent()).includes(credit));
          await fits();
        }
        if (i < length - 1) await el('#next').press('Enter');
      }
      assert.equal(new Set(questions).size, length);
      assert.equal(await el('#review > ul > li').count(), length);
      assert.equal(await el('#review .inside-index').count(), length);
      await el('#missed').check();
      assert.equal(await el('#review > ul > li').count(), 1);
      await fits();
      const pending = page.waitForEvent('download');
      await el('#download').press('Enter');
      assert.deepEqual(errors, []);
      const receipt = JSON.parse(await readFile(await (await pending).path(), 'utf8'));
      assert.equal(receipt.pack, key);
      assert.equal(receipt.indexMode, mode);
      assert.equal(receipt.indexVersion, 3);
      assert.equal(receipt.totals.player, (length - 1) * 100);
      if (expansion[key]) {
        const counts = [0, 0, 0];
        for (const round of receipt.rounds) {
          const { answer } = round.opponent;
          assert.equal(round.retrieved?.title ?? null, answer);
          assert.equal(round.support.title, round.correctAnswer);
          if (round.opponent.evidence?.startsWith('wiki-')) {
            assert.match(round.retrieved.url, /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?oldid=\d+$/);
            assert.match(round.retrieved.credit, /Wikipedia contributors/);
            assert.match(round.retrieved.license, /by-sa\/4.0/);
            assert.notEqual(round.support.url, round.retrieved.url);
          }
          assert.equal(round.computer, answer === round.correctAnswer ? 100 : 0);
          counts[!answer ? 2 : round.computer ? 0 : 1]++;
        }
        if (length === 10) {
          played.set(key, { counts, questions });
          // Later passes still retain the previous five-clue finish for this pack.
          if (mode === 'quick') assert.match(await el('#fresh').innerText(), /5 clues/);
          else {
            assert.equal(await el('#fresh').count(), 0);
            assert.match(await el('.next-match').innerText(), /0 fresh clues/);
          }
        } else {
          const first = played.get(key);
          assert.equal(new Set([...first.questions, ...questions]).size, 15);
          assert.deepEqual(counts.map((value, i) => value + first.counts[i]), expansion[key][mode]);
        }
        assert.equal(receipt.totals.computer, counts[0] * 100);
      }
      assert.deepEqual(receipt.rounds.map(r => r.clue), questions);
      assert.deepEqual(await el('.score b').allTextContents(), [String(receipt.totals.player), String(receipt.totals.computer)]);
      if (mode === 'full') assert.equal(receipt.totals.computer, length * 100);
      if (key === 'elements-v2' && mode === 'quick' && length === 10) {
        assert.equal(receipt.rounds[2].retrieved.title, 'Hydrogen');
        assert.equal(receipt.rounds[2].support.title, 'Nitrogen');
      }
      if (key === 'orchestra-v1' && mode === 'quick') {
        assert.equal(receipt.rounds[0].retrieved, null);
        assert.equal(receipt.rounds[0].opponent.reason, 'close');
        assert.equal(receipt.rounds[0].support.title, 'Harp');
        assert.equal(receipt.totals.computer, 600);
      }
      if (key === 'daily-v6') {
        await page.reload();
        assert.ok((await el('#stage .kicker').textContent()).includes(receipt.date));
        await el('#change').press('Enter');
        await el('#history').press('Enter');
        assert.equal(await el('.review li').count(), 10);
        assert.match(await el('#stage').textContent(), /Daily Five streak in this history: 1/);
        assert.match(await el('#stage').textContent(), /Played all twelve topics/);
        await el('#history-0').click();
        await el('#again').press('Enter');
        assert.equal(await el('.quiz').textContent(), questions[0]);
        assert.deepEqual(await el('.score b').allTextContents(), ['0', '0']);
      } else await el('#change').press('Enter');
    }
    assert.deepEqual(errors, []);
    console.log(engine, width, 'curated: 59 matches, 429 clues, three modes, reloads, downloads and daily replay passed');
  } finally {
    await browser.close();
  }
}
