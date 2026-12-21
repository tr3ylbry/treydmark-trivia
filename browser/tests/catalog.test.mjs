import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { scripts } from '../scripts.mjs';

const code = scripts.filter(f => f !== 'player.js')
  .map(f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
const { Catalog, Trivia, Game, Progress, IndexSearch } = vm.runInNewContext(
  code + '\n;({ Catalog, Trivia, Game, Progress, IndexSearch })', { URL, Intl });
const { packs } = Catalog;
const modes = ['quick', 'focused', 'full'];
const topics = ['landmarks-v1', 'wildlife-v1', 'orchestra-v1'];
const date = '2026-12-31';
function restore(state, history = []) {
  const storage = { getItem: () => JSON.stringify({ state, history }) };
  return Progress.open({ ...packs }, () => storage);
}

test('three original packs: unique titles, unambiguous aliases, keyed support and distractors', () => {
  const domains = ['whc.unesco.org', 'animals.sandiegozoo.org', 'philharmonia.co.uk'];
  for (const [n, key] of topics.entries()) {
    const { clues, corpus, credit } = packs[key];
    assert.ok(credit);
    assert.equal(clues.length, 10);
    assert.equal(corpus.length, 12);
    assert.equal(new Set(corpus.map(d => d[0])).size, 12);
    assert.equal(new Set(corpus.map(d => d[1])).size, 12);
    assert.equal(new Set(clues.map(q => q[5])).size, 10);
    for (const [, title, note, link] of corpus) {
      assert.ok(title && note.length > 40);
      assert.equal(new URL(link).origin, 'https://' + domains[n]);
    }
    for (const [category, question, hint, canonical, aliases, id] of clues) {
      assert.ok(category && question.endsWith('?') && hint);
      assert.equal(corpus.find(d => d[0] === id)[1], canonical);
      assert.ok(Trivia.correct(canonical, aliases));
      for (const answer of aliases) {
        assert.ok(Trivia.normalize(answer));
        assert.equal(clues.filter(q => Trivia.correct(answer, q[4])).length, 1);
      }
    }
  }
  assert.equal(new Set(packs['mix-v1'].clues.map(q => q[1])).size, 40);
});

test('exact mode results: correct, abstained, incorrect (no artificial misses)', () => {
  const expected = [
    [[8,2,0], [10,0,0], [10,0,0]],
    [[3,7,0], [10,0,0], [10,0,0]],
    [[4,5,1], [7,3,0], [10,0,0]],
  ];
  for (const [n, key] of topics.entries()) {
    const { clues, corpus } = packs[key];
    for (const [i, mode] of modes.entries()) {
      const totals = [0, 0, 0];
      for (const [, question, hint, , aliases] of clues) {
        const pick = Game.commit(false, question, hint, corpus, mode);
        if (pick.answer) assert.equal(corpus.find(d => d[0] === pick.evidence)[1], pick.answer);
        totals[!pick.answer ? 1 : Trivia.correct(pick.answer, aliases) ? 0 : 2]++;
      }
      assert.deepEqual(totals, expected[n][i], key + ' ' + mode);
    }
  }
});

test('all legal combinations score once, recover every step and replay the original set', () => {
  for (const [key, pack] of Object.entries(packs)) {
    for (const mode of modes) for (const n of Trivia.lengths(pack)) {
      let state = Game.match(key, mode, n, [], date);
      assert.equal(new Set(state.order).size, n);
      for (const [i, position] of state.order.entries()) {
        const q = pack.clues[position];
        const source = Catalog.scope(pack, position);
        assert.ok(source.clues.includes(q));
        assert.equal(Game.view(state), 'question');
        const pick = Game.commit(false, q[1], q[2], source.corpus, mode);
        assert.deepEqual(pick, IndexSearch.retrieve(q[1], q[2], source.corpus, mode));
        assert.throws(() => Game.results(state, pack), /Finish/);
        Game.submit(state, i ? q[4].at(-1) : 'unknown', q, pick);
        assert.throws(() => Game.submit(state, 'replace', q, pick), /already/);
        state = restore(state).state;
        assert.equal(state.indexMode, mode);
        assert.equal(state.rounds.length, i + 1);
        if (i < n - 1) Game.advance(state);
      }
      assert.equal(Game.view(state), 'summary');
      assert.throws(() => Game.advance(state));
      const receipt = Game.results(state, pack);
      assert.equal(receipt.clueCount, n);
      assert.equal(receipt.totals.player, (n - 1) * 100);
      for (const r of receipt.rounds) {
        assert.equal(r.support.title, r.correctAnswer);
        assert.equal(r.retrieved?.title ?? null, r.opponent.answer);
        assert.ok(r.support.credit);
      }
      const replay = Game.replay(restore(null, [state]).history[0]);
      assert.equal(replay.indexMode, mode);
      assert.equal(replay.rounds.length, 0);
      assert.deepEqual([...replay.order].sort(), [...state.order].sort());
      if (pack.daily) {
        assert.equal(replay.date, date);
        assert.deepEqual([...replay.order], [...state.order]);
      }
    }
  }
});

test('fresh draws prioritize unused clues across packs, then least recent', () => {
  const pack = packs['mix-v1'];
  const history = [];
  for (let i = 0; i < 4; i++)
    history.unshift(Game.match('mix-v1', 'focused', 10, history));
  assert.equal(new Set(history.flatMap(g => g.order)).size, 40);
  assert.deepEqual([...Catalog.draw(pack, 10, history)].sort(), [...history[3].order].sort());
  const first = Game.match('wildlife-v1', 'quick', 5, []);
  const second = Game.match('wildlife-v1', 'full', 5, [first]);
  assert.equal(new Set([...first.order, ...second.order]).size, 10);
  const all = Game.match('wildlife-v1', 'full', 10, []);
  assert.ok(Catalog.draw(pack, 10, [all], () => 0.9999)
    .every(i => Catalog.scope(pack, i) !== packs['wildlife-v1']));
});

test('Daily Five spans four topics per UTC day and all forty clues over eight days', () => {
  const seen = new Set();
  for (let i = 0; i <= 8; i++) {
    const d = new Date(Date.UTC(2026, 11, 31 + i)).toISOString().slice(0, 10);
    const game = Game.match('daily-v1', 'focused', 5, [], d);
    const sources = game.order.map(j => Catalog.scope(packs[game.pack], j).corpus);
    assert.equal(new Set(sources).size, 4);
    if (i === 8) assert.deepEqual(game.order, Catalog.dailyOrder(date));
    else game.order.forEach(j => seen.add(j));
  }
  assert.equal(seen.size, 40);
  const days = [date, date, '2026-12-30', '2026-12-28'].map(date => ({ date }));
  assert.equal(Game.dailyStreak(days, '2027-01-01'), 2);
  assert.equal(Game.dailyStreak(days, '2027-01-02'), 0);
  assert.equal(Game.dailyStreak(days, date), 2);
});

test('unsupported choices and corrupted saves rejected without losing legacy Solar', () => {
  assert.throws(() => Game.match('warmup', 'quick', 10, []));
  assert.throws(() => Game.match('daily-v1', 'quick', 3, []));
  assert.throws(() => Game.match('other', 'quick', 5, []));
  assert.throws(() => Game.match('warmup', 'invalid', 3, []));
  const daily = Game.match('daily-v1', 'full', 5, [], date);
  for (const invalid of [{ date: '2026-02-30' }, { date: '2027-01-01' },
    { date: undefined }, { pack: 'mix-v1' }, { order: [0, 0, 0, 0, 0] }, { size: null }])
    assert.equal(restore({ ...daily, ...invalid }).state, null);
  const short = Game.match('orchestra-v1', 'quick', 3, []);
  for (const invalid of [{ size: undefined }, { order: [0, 1, 10] }, { pack: ['orchestra-v1'] }])
    assert.equal(restore({ ...short, ...invalid }).state, null);
  const legacy = Game.create('standard');
  assert.equal(restore(legacy).state.pack, 'standard');
  assert.equal(restore({ ...legacy, order: [0,1,2] }).state, null);
});

test('history weights questions, not matches, and excludes solo from Index records', () => {
  const entry = (pack, n, player, computer) =>
    ({ pack, rounds: Array.from({ length: n }, () => ({ player, computer })) });
  const stats = Game.stats([entry('solo', 5, 100, 0), entry('standard', 3, 0, 100),
    entry('wildlife-v1', 10, 100, 100), entry('mix-v1', 5, 100, 0)], { ...packs, solo: { custom: true } });
  assert.deepEqual({ ...stats }, { correct: 20, played: 23, wins: 1, ties: 1, losses: 1, perfect: 3 });
});

test('history milestones count distinct source topics, not Solar levels or solo wins', () => {
  const catalog = { ...packs, solo: { custom: true } };
  const game = key => ({ pack: key, order: [0], rounds: [{ player: 100, computer: 100 }] });
  const history = ['solo', 'warmup', 'standard', 'wildlife-v1', 'orchestra-v1'].map(game);
  const badges = () => [...Game.milestones(history, catalog, Game.stats(history, catalog))];
  assert.deepEqual(badges(), ['Perfect score']);
  history.push(game('landmarks-v1'));
  history.at(-1).rounds[0].computer = 0;
  assert.deepEqual(badges(), ['Beat the Index', 'Perfect score', 'Played all four topics']);
  history.length = 0;
  assert.deepEqual(badges(), []);
});

test('only new Solar Standard, mixed and Daily draws disambiguate Europa', () => {
  for (const [old, current] of [
    ['standard', 'standard-v2'], ['mix-v1', 'mix-v2'], ['daily-v1', 'daily-v2'],
  ]) {
    const oldPack = packs[old], newPack = packs[current];
    assert.equal(oldPack.clues.length, newPack.clues.length);
    const index = oldPack.clues.findIndex(q => q[5] === 'europa');
    const original = oldPack.clues[index], updated = newPack.clues[index];
    assert.ok(original[1].startsWith('This icy moon'));
    assert.match(updated[1], /smallest of its four Galilean moons/);
    assert.deepEqual([updated[0], original[1], ...updated.slice(2)], [...original]);
    assert.equal(Catalog.scope(oldPack, index).corpus, Catalog.scope(newPack, index).corpus);
    oldPack.clues.forEach((q, i) => {
      if (i !== index) assert.equal(newPack.clues[i], q);
    });
    const legacy = Game.match(old, 'full', 5, [], date);
    assert.equal(Game.replay(restore(legacy).state).pack, old);
  }
  const history = [{ pack: 'standard', order: [0] }];
  assert.equal(Catalog.draw(packs['standard-v2'], 5, history).at(-1), 0);
});
