// Explicit network step, never imported by tests or the player.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

import { studyPaths } from './studies.mjs';

const { reports, privateRoot } = studyPaths(process.argv[2]);
const topics = JSON.parse(await readFile(new URL('topics.json', reports)));
const root = new URL('articles/', privateRoot);
await mkdir(root, { recursive: true });
const manifest = [];
for (const [index, [subject, dev, holdout]] of topics.entries()) {
  for (const [split, requested] of Object.entries(
    process.argv[2] && process.argv[2] !== '--original' ? { holdout: dev } : { dev, holdout },
  )) {
    const file = new URL(split + '-' + index + '.json', root);
    let snapshot;
    try {
      snapshot = JSON.parse(await readFile(file));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await sleep(1100);
      const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        redirects: '1',
        titles: requested,
        prop: 'extracts|pageprops|revisions',
        explaintext: '1',
        exsectionformat: 'wiki',
        exlimit: '1',
        ppprop: 'disambiguation',
        rvprop: 'ids',
      });
      const response = await fetch('https://en.wikipedia.org/w/api.php?' + params, {
        headers: {
          'User-Agent':
            'TreydmarkTrivia/0.3 (local quality evaluation; https://github.com/tr3ylbry/treydmark-trivia)',
        },
        signal: AbortSignal.timeout(20000),
        redirect: 'error',
      });
      if (!response.ok) throw Error(requested + ': ' + response.status);
      const data = await response.json();
      const page = data.query?.pages?.[0];
      if (!page?.pageid || typeof page.extract !== 'string')
        throw Error(requested + ': missing page or extract');
      const article = {
        id: page.pageid,
        title: page.title,
        revision: page.revisions?.[0]?.revid ?? null,
        extract: page.extract.slice(0, 90000),
        disambig: Object.hasOwn(page.pageprops ?? {}, 'disambiguation'),
      };
      snapshot = { requested, article, captured: new Date().toISOString() };
      await writeFile(file, JSON.stringify(snapshot), { flag: 'wx', mode: 0o600 });
    }
    const {
      article: { extract, ...metadata },
      captured,
    } = snapshot;
    if (snapshot.requested !== requested || manifest.some((r) => r.id === metadata.id))
      throw Error('Wrong or repeated article: ' + requested);
    manifest.push({
      subject,
      split,
      requested,
      ...metadata,
      captured,
      file: file.pathname.split('/').pop(),
      sha256: createHash('sha256')
        .update(await readFile(file))
        .digest('hex'),
      contributors: 'https://en.wikipedia.org/w/index.php?curid=' + metadata.id + '&action=history',
    });
    console.log(split, requested, metadata.id, metadata.revision);
  }
}
await writeFile(new URL('../manifest.json', root), JSON.stringify(manifest, null, 2) + '\n', {
  flag: 'wx',
});
