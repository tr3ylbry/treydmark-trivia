// One optional research capture. No player input, private subjects or prompt text.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { studyPaths } from '../studies.mjs';

const { reports } = studyPaths('--antecedents');
const json = async (name) => JSON.parse(await readFile(new URL(name, reports)));
const targets = await json('manifest.json');
const { games } = await json('candidate-holdout.json');
const root = new URL('../../../private/index-v1/', import.meta.url);
await mkdir(root, { recursive: true });
const manifest = [];
for (const target of targets) {
  if (!games.some(g => g.title === target.title && !g.level.endsWith('-first') && g.count)) continue;
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    format: 'json', formatversion: '2', action: 'query', generator: 'search',
    gsrnamespace: '0', gsrlimit: '6', gsrsearch: target.title.match(/[\p{L}\p{N}]+/gu).join(' '),
    prop: 'extracts|pageprops|revisions', rvprop: 'ids', ppprop: 'disambiguation',
    exintro: '1', exlimit: 'max', explaintext: '1',
  });
  const file = new URL('related-' + target.id + '.json', root);
  let raw;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await wait(2900);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'TreydmarkTrivia/0.3 (offline research; https://github.com/tr3ylbry/treydmark-trivia)' },
      redirect: 'error', signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error(target.title + ': ' + response.status);
    const data = await response.json();
    if (data.error && !data.error.info?.includes('too busy')) throw Error(data.error.info);
    const failure = data.error?.code ?? (!data.query?.pages ? 'no-results' : null);
    const pages = (data.query?.pages ?? [])
      .filter(p => p.ns === 0 && p.pageid && p.extract && !Object.hasOwn(p.pageprops ?? {}, 'disambiguation') &&
        !targets.some(t => t.id === p.pageid || t.title === p.title))
      .sort((a,b) => a.index - b.index).slice(0, 5)
      .map(p => ({ id: p.pageid, title: p.title, revision: p.revisions?.[0]?.revid ?? null,
        contributors: 'https://en.wikipedia.org/w/index.php?curid=' + p.pageid + '&action=history',
        extract: p.extract.slice(0,15000) }));
    raw = JSON.stringify({ title: target.title, captured: new Date().toISOString(), failure, pages });
    await writeFile(file, raw, {flag:'wx', mode:0o600});
  }
  const { title, captured, failure, pages } = JSON.parse(raw);
  if (title !== target.title) throw Error('Unexpected cached title');
  manifest.push({ id: target.id, title, captured, failure,
    sha256: createHash('sha256').update(raw).digest('hex'),
    pages: pages.map(({extract, ...page}) => page) });
  console.log(title, pages.length, failure ?? '');
}
const output = new URL('related.json', import.meta.url);
const report = JSON.stringify(manifest,null,2) + '\n';
if (process.argv.includes('--freeze')) await writeFile(output, report, {flag:'wx'});
else if (report !== await readFile(output, 'utf8')) throw Error('Capture differs from frozen panel');
