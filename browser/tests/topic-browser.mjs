import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { article, searchResults } from './wiki-fixture.mjs';
const require = createRequire(import.meta.url);
const playwright = require(process.env.PLAYWRIGHT_DIR ?? 'playwright');
const local =
  process.env.TRIVIA_TEST_URL ?? new URL('../dist/Treydmark Trivia.html', import.meta.url).href;
const base = fileURLToPath(new URL('../', import.meta.url));
const api = 'https://en.wikipedia.org/w/api.php';
const live = process.argv.includes('--live');
const assertWidth = async (page) =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
for (const [engine, width, height] of live
  ? [['chromium', 1280, 900]]
  : process.env.TRIVIA_FIREFOX ? [['firefox', 1280, 900]] : [
      ['chromium', 1280, 900],
      ['webkit', 390, 844],
    ]) {
  const b = await playwright[engine].launch({ headless: true, executablePath: process.env.FIREFOX_PATH });
  try {
    const ctx = await b.newContext({ viewport: { width, height } });
    const p = await ctx.newPage();
    const jsErrors = [],
      requests = [];
    p.on('pageerror', (e) => jsErrors.push(e.message));
    p.on('request', (r) => {
      if (
        r.url().startsWith('http') &&
        ![local, new URL('game.js', local).href, new URL('style.css', local).href].includes(r.url())
      )
        requests.push(r.url());
    });
    let fail = false;
    let exhausted = false;
    if (!live)
      await ctx.route('https://en.wikipedia.org/w/api.php?**', async (route) => {
        const url = new URL(route.request().url()),
          data = url.searchParams;
        if (fail) {
          await route.abort();
          return;
        }
        const headers = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'api-user-agent',
          'access-control-allow-methods': 'GET, OPTIONS',
        };
        if (route.request().method() === 'OPTIONS') {
          await route.fulfill({ status: 204, headers });
          return;
        }
        let query;
        if (data.has('list')) {
          const value = data.get('srsearch');
          query = {
            search:
              value === 'orchard relay'
                ? searchResults
                : value === 'relay'
                  ? searchResults.slice(1)
                  : value === 'tiny stub'
                    ? [{ ns: 0, pageid: 49, title: 'Tiny Stub' }]
                    : [],
          };
        } else {
          const id = Number(data.get('pageids'));
          const c =
            id === 49
              ? { title: 'Tiny Stub', extract: 'Too short.' }
              : id === 20
                ? {
                    title: 'Relay (disambiguation)',
                    extract: 'Lists meanings.',
                    pageprops: { disambiguation: '' },
                  }
                : exhausted
                  ? { ...article, extract: exhausted }
                  : article;
          query = { pages: [{ ...c, pageid: id, revisions: [{ revid: 553 }] }] };
        }
        await route.fulfill({ status: 200, headers, json: { query } });
      });
    const openTopic = async () => {
      await p.goto(local);
      await p.locator('#topic').click();
      await p.locator('#topic-query').waitFor();
    };
    const search = async (q, level, confirm = false) => {
      await p.locator('#topic-query').fill(q);
      await p.getByRole('radio', {name:level,exact:true}).check();
      if (confirm) await p.locator('#wiki-confirm').check();
      await p.locator('#search-button').press('Enter');
    };
    await openTopic();
    await assertWidth(p);
    if (!live)
      await p.screenshot({
        path: join(
          process.env.TRIVIA_CAPTURE_DIR ?? join(base, 'previews', process.env.TRIVIA_TEST_URL ? 'site' : 'file'),
          engine + '-' + width + '-topic.png',
        ),
        fullPage: true,
      });
    if (live) {
      for (const [q, level] of [
        ['Apollo 11', 'Easy'],
        ['Saturn', 'Medium'],
        ['Jazz', 'Hard'],
      ]) {
        if (q !== 'Apollo 11') {
          await p.evaluate(() => localStorage.clear());
          await openTopic();
        }
        await search(q, level);
        // Exact first choices should start automatically; genuine ambiguity is allowed.
        await p
          .locator('#guess,#choose,#topic-error:not(:empty)')
          .first()
          .waitFor({ timeout: 17000 });
        if ((await p.locator('#choose').isVisible()) && !(await p.locator('#guess').count())) {
          const exact = p.getByRole('radio', { name: q, exact: true });
          if (await exact.count()) await exact.check();
          await p.locator('#choose').click();
        }
        if (!(await p.locator('#guess').isVisible())) {
          const err = await p
            .locator('#topic-error')
            .textContent()
            .catch(() => null);
          if (err) throw Error(q + ': ' + err);
        }
        await p.locator('#guess').waitFor({ timeout: 13000 });
        await assertWidth(p);
        await p.locator('#guess').fill('incorrect answer for verification');
        await p.locator('#guess').press('Enter');
        await p.getByText('Wikipedia source passage', { exact: true }).click();
        const link = p.locator('blockquote + p a').first();
        assert.match(
          await link.getAttribute('href'),
          /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?oldid=[1-9]\d*$/,
        );
        assert.equal(await p.locator('.scores .score-label').last().textContent(), 'Possible');
        await p.screenshot({
          path: join(
            process.env.TRIVIA_CAPTURE_DIR ?? join(base, 'previews', process.env.TRIVIA_TEST_URL ? 'site' : 'file'),
            'live-' + q.toLowerCase().replaceAll(' ', '-') + '-source.png',
          ),
          fullPage: true,
        });
        console.log(
          'Live @ ' +
            q +
            ' / ' +
            level +
            ': ' +
            (await p.locator('.output').textContent()) +
            ' · historical revision link verified',
        );
        for (let i = 1; i < 5; i++) {
          await p.locator('#next').click();
          await p.locator('#guess').fill('incorrect answer for verification');
          await p.locator('#guess').press('Enter');
        }
        assert.equal(await p.locator('#review > ul > li').count(), 5);
        await p.reload();
        assert.equal(await p.locator('#view-title').textContent(), 'Topic quiz complete.');
        console.log(q + ': five rounds and completed reload passed');
      }
    } else {
      await search('Orchard Relay', 'Hard');
      await p.locator('#guess').waitFor();
      assert.match(await p.locator('.kicker').last().textContent(), /Hard · Orchard Relay/);
      assert.equal(await p.locator('.score-label').last().textContent(), 'Possible');
      assert.match(await p.locator('#view-title').innerText(), /^Find a /);
      await p.locator('.hint summary').press('Enter');
      assert.match(await p.locator('.hint p').textContent(), /^Section:/);
      assert.equal(await p.getByText('Wikipedia source passage', { exact: true }).count(), 0);
      const before = await p.locator('.quiz').textContent();
      const beforeSection = await p.locator('.source-section').allTextContents();
      await p.locator('#home').click();
      await p.locator('[data-pack="daily-v6"]').click();
      await p.locator('#start').click();
      await p.locator('#replace .secondary').click();
      await p.locator('#topics').click();
      await p.locator('#resume').click();
      assert.equal(await p.locator('.quiz').textContent(), before);
      await p.reload();
      assert.equal(await p.locator('.quiz').textContent(), before);
      assert.deepEqual(await p.locator('.source-section').allTextContents(), beforeSection);
      await p.locator('#guess').fill('<script>bogus</script>');
      await p.locator('#guess').press('Enter');
      assert.equal(await p.locator('.output p').count(), 2);
      assert.equal(await p.locator('.inside-index').count(), 0);
      await p.getByText('Wikipedia source passage', { exact: true }).press('Enter');
      assert.equal(await p.locator('blockquote').count(), 1);
      assert.equal(
        await p.locator('blockquote + p a').first().getAttribute('href'),
        'https://en.wikipedia.org/w/index.php?oldid=553',
      );
      await assertWidth(p);
      await p.screenshot({
        path: join(
          process.env.TRIVIA_CAPTURE_DIR ?? join(base, 'previews', process.env.TRIVIA_TEST_URL ? 'site' : 'file'),
          engine + '-' + width + '-result.png',
        ),
        fullPage: true,
      });
      for (let n = 0; n < 4; n++) {
        await p.locator('#next').press('Enter');
        if (await p.locator('.source-section').count()) {
          await p.locator('.source-section').waitFor();
          assert.equal(await p.locator('details[open]').count(), 0);
        }
        // Recover the missing term from the synthetic test input, not the game key.
        const [start, end] = (await p.locator('.quiz').textContent()).split('_____');
        const source = article.extract
          .split('\n')
          .find((line) => line.startsWith(start) && line.endsWith(end));
        assert.ok(source);
        await p.locator('#guess').fill(source.slice(start.length, source.length - end.length));
        await p.locator('#guess').press('Enter');
      }
      assert.equal(await p.locator('#view-title').textContent(), 'Topic quiz complete.');
      await p.reload();
      assert.equal(await p.locator('#review > ul > li').count(), 5);
      await p.locator('#missed').check();
      assert.equal(await p.locator('#review > ul > li').count(), 1);
      await p.locator('#missed').uncheck();
      const downloading = p.waitForEvent('download');
      await p.locator('#download').click();
      const receipt = JSON.parse(await readFile(await (await downloading).path(), 'utf8'));
      assert.equal(receipt.source.url, 'https://en.wikipedia.org/w/index.php?oldid=553');
      assert.match(receipt.source.contributors, /action=history$/);
      assert.equal(receipt.source.license, 'https://creativecommons.org/licenses/by-sa/4.0/');
      assert.equal(receipt.rounds.length, 5);
      assert.equal(await p.locator('.inside-index').count(), 0);
      assert.ok(!('indexVersion' in receipt));
      const sections = receipt.rounds
        .filter((r) => r.section)
        .map((r) => 'Article section: ' + r.section);
      assert.ok(sections.length > 0);
      assert.deepEqual(await p.locator('#review .source-section').allTextContents(), sections);
      assert.deepEqual(receipt.totals, { player: 400 });
      await p.locator('#change').press('Enter');
      await p.locator('#topic-back').click();
      await p.locator('#history').click();
      await p.locator('#history-0').click();
      const savedCalls = requests.length;
      await p.locator('#again').click();
      await p.locator('#guess').waitFor();
      assert.equal(requests.length, savedCalls);
      await p.locator('#change-source').click();
      // Simulate a sparse revision containing only the five just-played sentences.
      exhausted = receipt.rounds.map((r) => r.clue.replace('_____', r.correctAnswer)).join('\n');
      assert.equal(exhausted.split('\n').filter(Boolean).length, 5);
      await search('Orchard Relay', 'Easy');
      await p.getByRole('alert').filter({ hasText: 'recent games' }).waitFor();
      exhausted = false;
      await search('Orchard Relay', 'Easy', true);
      await p.locator('#choose').waitFor();
      assert.equal(await p.locator('input[name=article]').count(), 3);
      await p.getByRole('radio', { name: 'Orchard Relay (film)', exact: true }).check();
      await p.locator('#choose').press('Enter');
      await p.locator('#guess').waitFor();
      await p.locator('#change-source').press('Enter');
      await search('Relay', 'Medium');
      await p.getByRole('radio', { name: 'Relay (disambiguation)' }).check();
      await p.locator('#choose').press('Enter');
      await p.getByRole('alert').filter({ hasText: 'multiple meanings' }).waitFor();
      await search('Tiny Stub', 'Medium');
      await p.locator('#choose').press('Enter');
      await p.getByRole('alert').filter({ hasText: 'five usable clues' }).waitFor();
      await search('No exact result', 'Medium');
      await p.getByRole('alert').filter({ hasText: 'No matching articles' }).waitFor();
      let finishSearch;
      const waiting = new Promise(resolve => { finishSearch = resolve; });
      const hold = async route => { await waiting; await route.abort(); };
      await ctx.route('**/api.php?**', hold);
      await search('Orchard Relay', 'Hard');
      await p.getByText('Contacting Wikipedia…').waitFor();
      await p.locator('#topic-back').click();
      finishSearch();
      await ctx.unroute('**/api.php?**',hold);
      await p.locator('#topic').click();
      fail = true;
      await search('Orchard Relay', 'Easy');
      await p.getByRole('alert').filter({ hasText: 'Couldn’t reach Wikipedia' }).waitFor();
      fail = false;
      assert.ok(await p.locator('#wiki-confirm').isChecked());
      await search('Orchard Relay', 'Easy');
      await p.getByRole('radio', { name: 'Orchard Relay (film)', exact: true }).check();
      await p.locator('#choose').click();
      await p.locator('#guess').waitFor();
      await p.locator('#change-source').click();
      fail = true;
      await search('Orchard Relay', 'Easy');
      await p.getByRole('alert').filter({ hasText: 'Couldn’t reach Wikipedia' }).waitFor();
      const beforeFallback = requests.length;
      await p.locator('#topic-back').press('Enter');
      await p.locator('[data-pack="standard-v2"]').press('Enter');
      await p.locator('#start').press('Enter');
      assert.equal(await p.locator('.score-label').last().textContent(), 'Quick Index');
      assert.equal(requests.length, beforeFallback);
      console.log(
        engine +
          ' ' +
          width +
          'px: automatic match, chooser, levels, history/reload, attribution, disambiguation, stub, empty search and outage fallback passed.',
      );
    }
    assert.ok(
      requests.every((r) => r.startsWith(api + '?')),
      'No request to non-Wikipedia endpoints',
    );
    assert.deepEqual(jsErrors, []);
  } finally {
    await b.close();
  }
}
