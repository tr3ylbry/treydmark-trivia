// Run locally against hash-pinned inputs; never bundle the questions.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { scripts } from '../../scripts.mjs';

const local = path => new URL(path, import.meta.url);
const read = path => readFileSync(local(path), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');
const privateFile = name => read('../../../private/index-v1/' + name);
const { Catalog, IndexSearch, Trivia } = vm.runInNewContext(
  scripts.slice(0, -1).map(name => read('../../src/' + name)).join('\n') +
    '\n;({ Catalog, IndexSearch, Trivia })', { URL, Intl });
const experiment = read('experimental-ranker.js');
const candidate = vm.runInNewContext(experiment + '\n;IndexSearch');
const manifest = JSON.parse(read('manifest.json'));
const solar = JSON.parse(privateFile('rows.json'));
assert.deepEqual(solar.map(({ id, prompt, answer, split }) =>
  ({ id, digest: sha(prompt), split, labelHash: sha(answer) })), manifest.rows);

const titles = new Map();
for (const [key, pack] of Object.entries(Catalog.sets)) {
  for (const [, title] of Catalog.scope(pack, 0, 3).corpus) {
    const name = Trivia.normalize(title);
    const topic = ['standard', 'warmup'].includes(key) ? 'solar' : key;
    if (!titles.has(name)) titles.set(name, topic);
    else if (titles.get(name) !== topic) titles.set(name, null);
  }
}
const seen = new Set(), probe = [], reasons = {};
for (const [source, hash] of Object.entries(manifest.files)) {
  const bytes = readFileSync(local('../../../private/index-v1/' + source));
  assert.equal(sha(bytes), hash);
  for (const [i, block] of bytes.toString().split(/^#Q\s+/m).slice(1).entries()) {
    const [prompt, label] = block.split(/\r?\n/).map(line => line.trim());
    if (!label?.startsWith('^')) continue;
    const answer = Trivia.normalize(label.slice(1));
    if (!titles.has(answer)) continue;
    const key = titles.get(answer), normalized = Trivia.normalize(prompt);
    const reason = !key ? 'ambiguous' : key === 'solar' ? 'solar' :
      !prompt.endsWith('?') || /\b(?:following|these|listed|below|which of)\b/i.test(prompt) ? 'format' :
      (' ' + normalized + ' ').includes(' ' + answer + ' ') ? 'giveaway' :
      seen.has(normalized) ? 'duplicate' : null;
    if (reason) {
      reasons[reason] = (reasons[reason] ?? 0) + 1;
      continue;
    }
    seen.add(normalized);
    probe.push({ id: source + ':' + (i + 1), prompt, labels: [answer], pack: Catalog.packs[key] });
  }
}
const pack = Catalog.packs['mix-v6'];
const authored = Array.from(pack.clues, ([, prompt, hint, , labels], position) =>
  ({ prompt, hint, labels, position, pack }));
const imported = split => solar.filter(q => q.split === split).map(q =>
  ({ prompt: q.prompt, labels: [q.answer], pack: Catalog.packs.warmup }));
const groups = { authored, solarDev: imported('dev'), solarRegression: imported('test'), probe };

function measure(rows, mode, corpusVersion, policy, engine) {
  assert.ok(rows.length);
  let correct = 0, pass = 0, covered = 0, hit5 = 0, reciprocal = 0;
  for (const { prompt, hint = '', labels, pack, position = 0 } of rows) {
    const { corpus } = Catalog.scope(pack, position, corpusVersion);
    const { ranked, pick } = engine.search(prompt, hint, corpus, mode, policy);
    const expected = ranked.find(({ d }) => Trivia.correct(d[1], labels));
    if (!pick.answer) pass++;
    else if (Trivia.correct(pick.answer, labels)) correct++;
    if (expected) covered++;
    if (!expected?.score) continue;
    const rank = ranked.filter(r => r.score >= expected.score).length;
    if (rank <= 5) {
      hit5++;
      reciprocal += 1 / rank;
    }
  }
  return { total: rows.length, covered, correct, wrong: rows.length - correct - pass,
    pass, hit5, mrr5: Number((reciprocal / rows.length).toFixed(4)) };
}

const report = {
  solarManifest: sha(read('manifest.json')), roster: sha(read('roster-v3.json')),
  corpus: sha(JSON.stringify(Object.values(Catalog.sets).slice(1).map(p => Catalog.scope(p, 0, 3).corpus))),
  ranker: sha(experiment), exclusions: reasons,
  probe: sha(JSON.stringify(probe.map(q => [q.id, sha(q.prompt), q.labels, q.pack.label]))),
  subjects: Object.fromEntries([...new Set(probe.map(q => q.pack.label))].map(label =>
    [label, probe.filter(q => q.pack.label === label).length])),
  comparisons: {},
};
for (const [name, scope, version] of [['original', 2, 2], ['expanded', 3, 2], ['candidate', 3, 3]]) {
  const comparison = report.comparisons[name] = {};
  for (const [group, rows] of Object.entries(groups)) {
    comparison[group] = Object.fromEntries(Object.keys(IndexSearch.modes)
      .map(mode => [mode, measure(rows, mode, scope, version, candidate)]));
  }
}
if (process.argv.includes('--freeze'))
  writeFileSync(local('comparison-v3.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
else assert.deepEqual(report, JSON.parse(read('comparison-v3.json')));
for (const [group, rows] of Object.entries(groups)) {
  for (const mode of Object.keys(IndexSearch.modes)) {
    const expected = report.comparisons[mode === 'full' ? 'candidate' : 'expanded'];
    assert.deepEqual(measure(rows, mode, 3, 3, IndexSearch), expected[group][mode]);
    for (const { prompt, hint = '', pack, position = 0 } of rows) {
      const { corpus } = Catalog.scope(pack, position, 3);
      const actual = IndexSearch.retrieve(prompt, hint, corpus, mode, 3);
      const reference = candidate.retrieve(prompt, hint, corpus, mode, mode === 'full' ? 3 : 2);
      assert.deepEqual({ ...actual }, { ...reference });
    }
  }
}
console.log('Verified', probe.length, 'external probe items and', solar.length, 'Solar questions.');
