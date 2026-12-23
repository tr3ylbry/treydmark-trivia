import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const local = (f) => new URL(f, import.meta.url);
const read = (f) => readFileSync(local(f), 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex');
const files = ['content', 'engine', 'retrieval'].map(name => read('../../src/' + name + '.js'));
const { Content, Trivia, IndexSearch } = vm.runInNewContext(
  files.join('\n') + ';({ Content, Trivia, IndexSearch })',
);
const manifest = read('manifest.json');
assert.equal(hash(manifest), 'cd3416b9d44c5c396cbf07adf2e5a5c737981379c2b48bc4eb9a7dae7180ef32');
const external = JSON.parse(read('../../../private/index-v1/rows.json'));
assert.deepEqual(external.map(({ id, prompt, answer, split }) =>
  ({ id, digest: hash(prompt), split, labelHash: hash(answer) })), JSON.parse(manifest).rows);

const original = {
  warmup: 'a7be06953ebec05a3189be76242efec5022c5a9e91b62f61345826ae2391ff01',
  standard: 'f08e23bd4574f784726819c5ed0cce0a0b18e6835a3cbfbb3236ebad14ddfd41',
  dev: 'd1d4e3dbb2800e2ab1da446e9f0de516c45284f0f42fd2a35773ef48eb7d824b',
  test: '36fc96d65e11a0c42dae205fb0d8d963ee02e93cddaa768b9facb786d1c04d77',
};
const groups = {};
for (const [key, pack] of Object.entries(Content.packs))
  groups[key] = Array.from(pack.clues, ([, prompt, hint, , labels], i) =>
    ({ id: key + ':' + i, prompt, hint, labels }));
for (const split of ['dev', 'test'])
  groups[split] = external.filter(q => q.split === split)
    .map(({ id, prompt, answer }) => ({ id, prompt, hint: '', labels: [answer] }));

function measure(rows, mode, policy) {
  assert.ok(rows.length);
  // Finish retrieval before consulting any labels.
  const picks = rows.map(({ prompt, hint }) => IndexSearch.search(prompt, hint, Content.corpus, mode, policy));
  const outcomes = picks.map(({ ranked, pick, reason }, i) => {
    const { id, labels } = rows[i];
    const match = ranked.find(({ d }) => Trivia.correct(d[1], labels));
    const rank = match?.score > 0 ? ranked.filter(r => r.score >= match.score).length : null;
    return { id, covered: !!match, rank, reason, evidence: pick.evidence,
      correct: pick.answer !== null && Trivia.correct(pick.answer, labels) };
  });
  const count = (fn) => outcomes.filter(fn).length;
  const hits = outcomes.filter(o => o.rank && o.rank <= 5);
  return {
    picks: hash(JSON.stringify(picks.map(p => p.pick.answer))),
    total: rows.length, covered: count(o => o.covered), correct: count(o => o.correct),
    wrong: count(o => o.reason === 'picked' && !o.correct),
    weak: count(o => o.reason === 'weak'), close: count(o => o.reason === 'close'),
    hit5: hits.length, mrr5: Number((hits.reduce((n,o) => n + 1/o.rank, 0) / rows.length).toFixed(4)),
    outcomes,
  };
}
const groupsByMode = {};
for (const [name, rows] of Object.entries(groups)) {
  const results = {};
  for (const mode of ['full', 'focused', 'quick']) {
    const result = measure(rows, mode, 1);
    if (mode === 'full') assert.equal(result.picks, original[name]);
    results[mode] = result;
    const { outcomes, picks, ...summary } = result;
    console.log(name, mode, JSON.stringify(summary));
  }
  groupsByMode[name] = results;
}
const report = { manifest: hash(manifest), sources: files.map(hash), groupsByMode };
if (process.argv.includes('--freeze'))
  writeFileSync(local('results.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
else {
  const originalReport = JSON.parse(read('results.json'));
  const [content, engine, retrieval] = originalReport.sources;
  // Variable match lengths changed engine.js, not grading. Require the exact
  // replacement build and compare every outcome to the untouched v1 report.
  assert.equal(engine, 'd7c8ac76079715e12b8be14beb92307afec34480e4fee4bfb11f8cddd8f98d3c');
  const expanded = 'b90e5f9fc7776bc1b3e45ab13d363a5e7ae6f1d72ae95f6796a63b9d2f7bf28a';
  assert.equal(retrieval, '800fc068ce323bc07782a09eba2968fe5a2783817d0876ba9056660885f3a330');
  const compatibleRanker = '95d9c75596aea1a71c052920bf0f171b4088a80fae0c2fe742bae7fc54670f14';
  assert.deepEqual(report, { ...originalReport, sources: [content, expanded, compatibleRanker] });
  for (const split of ['dev', 'test']) {
    for (const mode of ['quick', 'focused', 'full']) {
      const result = measure(groups[split], mode, 2);
      if (mode === 'full') assert.deepEqual(result, groupsByMode[split].full);
      const { outcomes, picks, ...summary } = result;
      console.log('v2', split, mode, JSON.stringify(summary));
    }
  }
}
