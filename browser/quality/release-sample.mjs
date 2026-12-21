// Opt-in, sequential public lookups only. No local player data or sign-in.
import { chromium } from 'playwright';
import { setTimeout as wait } from 'node:timers/promises';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(new URL('../dist/Treydmark Trivia.html', import.meta.url).href);
  const fresh = [
    ['Kite', 'Easy'], ['Sundial', 'Medium'], ['Calypso music', 'Hard'],
    ['Marrakesh', 'Easy'], ['Mary Anning', 'Medium'], ['Origami', 'Hard'],
  ];
  for (const [title, level] of process.argv.includes('--confirm') ? fresh : [
    ['Batik', 'Easy'], ['Hokusai', 'Medium'], ['Bossa nova', 'Hard'],
    ['Tidal power', 'Easy'], ['Timbuktu', 'Medium'], ['Mae Jemison', 'Hard'],
    ['Mercury (disambiguation)', 'Medium'],
  ]) {
    const result = await page.evaluate(async ({ title, level }) => {
      try {
        const entries = await Wiki.search(title);
        const entry = entries.find(e => e.title === title) ??
          entries.find(e => title.endsWith('(disambiguation)') && e.title.endsWith('(disambiguation)'));
        if (!entry) return { choices: entries.map(e => e.title) };
        const article = await Wiki.article(entry.id);
        if (!article) return { missing: true };
        const pack = Questions.generate(article, level);
        return {
          selected: article.title, revision: article.revision, disambig: article.disambig,
          valid: Questions.validPack(pack),
          questions: pack?.clues.map((q, i) => [
            q[7] ?? '', q[1], q[3], pack.evidence[i][2].includes(q[3]),
          ]),
        };
      } catch (error) {
        return { error: error.message };
      }
    }, { title, level });
    console.log(JSON.stringify({ title, level, ...result }));
    if (result.error) process.exitCode = 1;
    if (result.error === 'busy') break;
    await wait(1300);
  }
} finally {
  await browser.close();
}
