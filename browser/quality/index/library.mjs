// Optional editorial intake only. No game data or questions sent.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
const roster = JSON.parse(await readFile(new URL('roster-v3.json', import.meta.url)));
const cache = new URL('../../../private/stage8g/leads/', import.meta.url);
const snapshot = new URL('../../src/library.js', import.meta.url);
const library = {};
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
await mkdir(cache, { recursive: true });
for (const [key, titles] of Object.entries(roster)) {
  const path = new URL(key + '.json', cache);
  if (process.argv.includes('--fetch')) {
    const params = new URLSearchParams({
      action: 'query', format: 'json', formatversion: 2, redirects: 1,
      prop: 'info|extracts|pageprops', ppprop: 'disambiguation', exintro: 1,
      explaintext: 1, exlimit: 20, titles: titles.join('|'),
    });
    const response = await fetch('https://en.wikipedia.org/w/api.php?' + params, {
      signal: AbortSignal.timeout(30000), redirect: 'error',
      headers: { 'User-Agent': 'TreydmarkTrivia/1.0 (https://github.com/tr3ylbry/treydmark-trivia)' },
    });
    assert.ok(response.ok, String(response.status));
    const data = await response.json();
    assert.ok(data.query?.pages && !data.error && !data.continue, JSON.stringify(data.warnings));
    await writeFile(path, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
    await wait(600);
  }
  const { query } = JSON.parse(await readFile(path));
  const rows = library[key] = [];
  for (const requested of titles) {
    const name = query.redirects?.find(r => r.from === requested)?.to ?? requested;
    const page = query.pages.find(p => p.title === name);
    if (!page?.extract || page.ns !== 0 || page.pageprops?.disambiguation != null ||
        rows.some(d => d[0] === page.pageid)) {
      console.log('Skipped', requested, name);
      continue;
    }
    assert.ok(page.lastrevid > 0 && page.pageid > 0);
    // Remove parenthetical pronunciations and protect abbreviations from
    // sentence segmentation (e.g. court cases and U.S. place names).
    const lead = page.extract.replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '')
      .replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').trim()
      .replace(/\b(?:[A-Z]|v|St|Dr|Mr|Mrs|Jr|Sr|Mt|c)\./g, s => s.slice(0, -1) + '\u2024');
    const parts = [...sentences.segment(lead)].map(s => s.segment.trim().replaceAll('\u2024', '.'));
    const text = parts.slice(0, parts.slice(0, 2).join(' ').length > 480 ? 1 : 2).join(' ');
    rows.push([page.pageid, page.lastrevid, page.title, text]);
  }
  console.log(key, rows.length);
}
const encode = row => JSON.stringify(row).replaceAll('<', '\\u003c');
const output = '// English Wikipedia contributors, CC BY-SA 4.0. Shortened lead text; see credits.\n' +
  '// Page ID, revision, canonical title, note. Offline library v3.\n' +
  'const Library = {\n' + Object.entries(library).map(([key, rows]) =>
    '  ' + key + ': [\n' + rows.map(row => '    ' + encode(row) + ',').join('\n') + '\n  ],').join('\n') + '\n};\n';
if (process.argv.includes('--freeze')) await writeFile(snapshot, output, { flag: 'wx' });
else if (!process.argv.includes('--fetch')) assert.equal(await readFile(snapshot, 'utf8'), output);
