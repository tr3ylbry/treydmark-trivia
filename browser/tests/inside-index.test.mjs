import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { scripts } from '../scripts.mjs';

const code = scripts.filter(file => file !== 'player.js')
  .map(file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')).join('\n');
const { Catalog, Game, Guide, Progress, IndexSearch, Trivia } = vm.runInNewContext(
  code + '\n;({Catalog, Game, Guide, Progress, IndexSearch, Trivia})', { URL, Intl });
const { search, retrieve, explain } = IndexSearch;
const { packs } = Catalog;

test('new modes on all 40 current clues preserve real errors, passes and scope', () => {
  const pool = packs['mix-v2'];
  const totals = {};
  for (const mode of ['quick', 'focused', 'full']) {
    const counts = { correct: 0, wrong: 0, pass: 0 };
    for (const [i, [, prompt, hint, , aliases]] of pool.clues.entries()) {
      const { corpus } = Catalog.scope(pool, i);
      const inputs = [prompt, hint, corpus, mode, 2];
      const pick = Game.commit(false, ...inputs);
      const trace = explain(...inputs, pick);
      assert.equal(trace.count, corpus.length);
      assert.deepEqual(pick, retrieve(prompt, hint, [...corpus].reverse(), mode, 2));
      assert.deepEqual({ ...trace.pick }, { answer: pick.answer, evidence: pick.evidence });
      assert.equal(trace.reason, pick.reason);
      if (mode !== 'full') assert.deepEqual(pick, retrieve(prompt, 'different hint', corpus, mode, 2));
      for (const alt of trace.alternatives) {
        assert.notEqual(alt.mode, mode);
        assert.deepEqual({ ...alt }, { mode: alt.mode, ...retrieve(prompt, hint, corpus, alt.mode, 2) });
      }
      if (pick.answer) assert.equal(trace.ranked[0].d[0], pick.evidence);
      else assert.equal(pick.evidence, null);
      counts[!pick.answer ? 'pass' : Trivia.correct(pick.answer, aliases) ? 'correct' : 'wrong']++;
    }
    totals[mode] = counts;
  }
  assert.deepEqual(totals, {
    quick: { correct: 27, wrong: 1, pass: 12 },
    focused: { correct: 33, wrong: 0, pass: 7 },
    full: { correct: 40, wrong: 0, pass: 0 },
  });
});

test('bounded lookahead versus rare evidence; hints are Full only', () => {
  const docs = [['a', 'A', 'red green'], ['b', 'B', 'red green blue gold'],
    ['c', 'C', 'silver'], ['d', 'D', 'pink']];
  const prompt = 'absent red red green blue gold';
  const quick = search(prompt, 'silver', docs, 'quick', 2);
  assert.ok(quick.ranked[0].score >= IndexSearch.minimum);
  assert.equal(search(prompt, '', docs.slice(0, 3), 'quick', 2).reason, 'weak');
  assert.deepEqual([...quick.query], ['red', 'green']);
  assert.equal(quick.reason, 'close');
  assert.equal(quick.pick.answer, null);
  const focused = search(prompt, 'silver', docs, 'focused', 2);
  assert.deepEqual([...focused.query], ['blue', 'gold']);
  assert.equal(focused.pick.answer, 'B');
  assert.equal(focused.ranked.at(-1).score, 0);
  const full = search(prompt, 'silver', docs, 'full', 2);
  assert.deepEqual([...full.cue], ['silver']);
  assert.ok(full.ranked.find(r => r.d[1] === 'C').score > 0);
  assert.equal(search('blank void empty red green', '', docs, 'quick', 2).reason, 'weak');
  assert.throws(() => search(prompt, '', docs, 'focused', 99), /policy/);
});

test('real miss remains Flute, not the support; mismatched records never get a false trace', () => {
  const { clues, corpus } = packs['orchestra-v1'];
  const [, prompt, hint] = clues[0];
  const args = [prompt, hint, corpus, 'quick', 2];
  const pick = retrieve(...args);
  assert.equal(pick.answer, 'Flute');
  const trace = explain(...args, pick);
  assert.deepEqual([...trace.ranked[0].matches], ['concert', 'instrument']);
  assert.equal(trace.alternatives.find(x => x.mode === 'full').answer, 'Harp');
  for (const stale of [{ evidence: 'harp' }, { answer: 'Harp' }, { reason: 'close' }])
    assert.equal(explain(...args, { ...pick, ...stale }), null);
  assert.match(Guide.insideIndex(null), /unavailable/);
  assert.equal(Trivia.finalize('Harp', clues[0], pick).computer, 0);
});

test('matching scores and highlighted text remain safe, including zero evidence', () => {
  const docs = [['a', '<b>Result</b>', 'yellow <script> mountain'], ['b', 'B', 'blue'], ['c', 'C', 'pink']];
  for (const prompt of ['yellow mountain <img>', 'nothing']) {
    const args = [prompt, '', docs, 'quick', 2];
    const html = Guide.insideIndex(explain(...args, retrieve(...args)), prompt, '');
    assert.doesNotMatch(html, /<script>|<img>|<b>Result/);
    if (prompt === 'nothing') assert.match(html, /No note matched/);
    else assert.match(html, /&lt;script&gt;/);
  }
});

test('old and new open games and replays keep distinct decisions after storage round trip', () => {
  const { clues } = packs.warmup;
  const restore = state => Progress.open(packs, () => ({ getItem: () => JSON.stringify({ state }) })).state;
  const current = Game.match('warmup', 'quick', 5, []);
  const legacy = Game.create('warmup', 'quick');
  assert.equal(restore({ ...current, indexVersion: 4 }), null);
  assert.equal(restore({ ...current, indexMode: undefined }), null);
  const prior = { ...current, indexVersion: 2 };
  for (const state of [current, prior, legacy]) {
    const expected = state === prior ? 'The Moon' : null;
    for (const copy of [restore(state), Game.replay(restore(state))]) {
      const { corpus } = Catalog.scope(packs.warmup, 0, copy.indexVersion);
      assert.equal(corpus.length, state === current ? 33 : 13);
      const [, prompt, hint] = clues[0];
      const pick = Game.commit(false, prompt, hint, corpus, copy.indexMode, copy.indexVersion);
      assert.equal(pick.answer, expected);
      const trace = explain(prompt, hint, corpus, copy.indexMode, copy.indexVersion ?? 1, pick);
      assert.equal(trace.pick.answer, expected);
    }
  }
});

test('v3 scopes have a pinned, distinct Wikipedia roster and preserve every original note', () => {
  const corpora = new Set(), pages = new Set();
  for (const pack of Object.values(Catalog.sets)) {
    const original = Catalog.scope(pack, 0, 2).corpus;
    const { corpus } = Catalog.scope(pack, 0, 3);
    if (corpora.has(corpus)) continue;
    corpora.add(corpus);
    assert.equal(new Set(corpus.map(d => Trivia.normalize(d[1]))).size, corpus.length);
    original.forEach((row, i) => assert.equal(row, corpus[i]));
    for (const [id, title, text, link, page, article] of corpus.slice(original.length)) {
      assert.equal(id, 'wiki-' + page);
      assert.ok(title && article && text.length >= 55);
      assert.match(link, /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?oldid=[1-9]\d+$/);
      assert.ok(!pages.has(page));
      pages.add(page);
    }
  }
  assert.equal(corpora.size, 12);
  assert.equal(pages.size, 239);
  assert.equal([...corpora].reduce((sum, c) => sum + c.length, 0), 416);
  const mixed = packs['mix-v6'];
  for (const [i, clue] of mixed.clues.entries()) {
    const source = Catalog.scope(mixed, i, 3);
    assert.ok(corpora.has(source.corpus));
    assert.equal(source.corpus.find(d => d[0] === clue[5])[1], clue[3]);
  }
});

test('Full v3 resolves word variants and adjacent pairs, never titles or grading aliases', () => {
  const docs = [['a', 'First', 'colour theatre theatre'], ['b', 'Second', 'theater color']];
  const query = 'color theater';
  const result = search(query, '', docs, 'full', 3);
  assert.equal(result.pick.answer, 'First');
  assert.equal(result.ranked[0].score - result.ranked[1].score, 1);
  assert.deepEqual([...result.ranked[0].adjacent], ['color theater']);
  assert.equal(search('theater color', '', docs, 'full', 3).pick.answer, 'Second');
  assert.equal(search('First Second', '', docs, 'full', 3).reason, 'weak');
  assert.ok(!Trivia.correct('colour', ['color']));
  assert.match(Guide.insideIndex(explain(query, '', docs, 'full', 3, result.pick), query, ''),
    /Ordered pairs: color theater/);
});

test('v3 preserves restricted budgets and ignores hints even on expanded notes', () => {
  const mixed = packs['mix-v6'];
  for (const [i, [, prompt]] of mixed.clues.entries()) {
    const { corpus } = Catalog.scope(mixed, i, 3);
    for (const mode of ['quick', 'focused']) {
      assert.deepEqual(retrieve(prompt, '', corpus, mode, 2),
        retrieve(prompt, 'misleading alternate text', corpus, mode, 3));
    }
  }
});

test('RC.8 Music receipt still cites Tina Turner; new Quick pick cites the competing article', () => {
  const pack = packs['music-v2'];
  const first = pack.clues.findIndex(q => q[3] === 'Nirvana');
  for (const version of [2, 3]) {
    const entry = Game.create('music-v2', 'quick', [first, 0, 1]);
    entry.indexVersion = version;
    for (const pos of entry.order) {
      const q = pack.clues[pos], scope = Catalog.scope(pack, pos, version);
      const pick = Game.commit(false, q[1], q[2], scope.corpus, 'quick', version);
      Game.submit(entry, 'unknown', q, pick);
      if (Game.view(entry) !== 'summary') Game.advance(entry);
    }
    const saved = JSON.stringify({ state: entry, history: [entry] });
    const restored = Progress.open(packs, () => ({getItem: () => saved})).history[0];
    assert.equal(Game.replay(restored).indexVersion, version);
    const result = Game.results(restored, pack).rounds[0];
    assert.equal(result.support.title, 'Nirvana');
    assert.equal(result.retrieved.title, version === 2 ? 'Tina Turner' : 'Bruce Springsteen');
    assert.equal(result.computer, 0);
    if (version === 3) {
      assert.match(result.retrieved.contributors, /action=history/);
      assert.match(result.retrieved.license, /by-sa\/4.0/);
      assert.equal(result.support.contributors, undefined);
    }
  }
});

test('Labs navigation uses only the reviewed return destinations', () => {
  function header(href) {
    return vm.runInNewContext(code + '\n;Guide.header("lobby")', { URL, Intl, location: new URL(href) });
  }
  for (const url of ['file:///labs/trivia/game.html', 'https://example.org/game/', 'http://example.org/labs/trivia/'])
    assert.doesNotMatch(header(url), /labs-link/);
  assert.match(header('http://localhost:3000/labs/trivia/'), /href="\/labs#trivia-title"/);
  assert.ok(header('https://example.org/labs/trivia/?return=https://other.invalid').includes(
    'href="https://www.treydmarktech.com/labs#trivia-title"'));
});
