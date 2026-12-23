import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { scripts } from '../scripts.mjs';

const code = scripts.filter(f => f !== 'player.js')
  .map(f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
const { Catalog, Trivia, Game, Progress, IndexSearch, MatchGuide } = vm.runInNewContext(
  code + '\n;({ Catalog, Trivia, Game, Progress, IndexSearch, MatchGuide })', { URL, Intl });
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

test('legacy mode results: correct, abstained, incorrect (no artificial misses)', () => {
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
        const source = Catalog.scope(pack, position, state.indexVersion);
        assert.ok(source.clues.includes(q));
        assert.equal(Game.view(state), 'question');
        const pick = Game.commit(false, q[1], q[2], source.corpus, mode, state.indexVersion);
        assert.deepEqual(pick, IndexSearch.retrieve(q[1], q[2], source.corpus, mode, 3));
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
      assert.equal(receipt.indexVersion, 3);
      assert.equal(receipt.clueCount, n);
      assert.equal(receipt.totals.player, (n - 1) * 100);
      for (const r of receipt.rounds) {
        assert.equal(r.support.title, r.correctAnswer);
        assert.equal(r.retrieved?.title ?? null, r.opponent.answer);
        assert.ok(r.support.credit);
      }
      const replay = Game.replay(restore(null, [state]).history[0]);
      assert.equal(replay.indexMode, mode);
      assert.equal(replay.indexVersion, 3);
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
  assert.deepEqual(badges(), ['Beat the Index', 'Perfect score', 'Played four topics']);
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

const additions = [
  ['music-v1', 'rockhall.com', '29662a8f23fa6e18a5c66d2003578faf890e301288667efc98ada843329731c5'],
  ['television-v1', 'www.televisionacademy.com', '3831749d320bd0597d0e9246698a9fb8420c0c29056483e2405ac5c8c38f06c5'],
  ['world-v1', 'www.worldhistory.org', 'cb6e22dec23af37a1c1800b318dd89ce06442f3acc53402e65d6a4ff70ed2c3b'],
  ['history-v1', 'www.archives.gov', 'e1f8ef98fc26d3269d8be96f37456fe8b766b5ca14d70fbf0607d50094cd63fb'],
  ['geography-v1', 'kids.nationalgeographic.com', 'c346fe3daecba9315ec29efc56923588561da5c0c22ae586aeb9ea6ef69acb24'],
  ['pop-v1', 'www.oscars.org', '74325dd8e06736847742f4df5bc3bcf80b6d3748612e1a0c29387f4a858991a0'],
  ['elements-v1', 'periodic-table.rsc.org', '13681b73ded449f146c65de521d0f2d6acbcd86781996ba911c739784a83e00f'],
  ['missions-v1', 'science.nasa.gov', '3828a2f8565e565988f296e8688df3ade9d51159e3b71a5290055f4f387432e3'],
];

test('new topics: frozen independent notes, distinct keys and linked evidence', () => {
  for (const [key, domain, hash] of additions) {
    const { corpus, clues } = packs[key];
    assert.equal(createHash('sha256').update(JSON.stringify(corpus)).digest('hex'), hash);
    assert.equal(new Set(corpus.map(d => d[0])).size, 16);
    assert.equal(new Set(corpus.map(d => d[1])).size, 16);
    assert.equal(new Set(clues.map(q => q[5])).size, 10);
    for (const [, , note, link] of corpus) {
      assert.equal(new URL(link).origin, 'https://' + domain);
      assert.ok(note.length > 40);
    }
    for (const [category, prompt, hint, name, aliases, id] of clues) {
      assert.ok(prompt.endsWith('?') && hint && category);
      assert.ok(!Trivia.normalize([category, prompt, hint].join(' ')).includes(Trivia.normalize(name)));
      assert.equal(corpus.find(d => d[0] === id)[1], name);
      assert.ok(Trivia.correct(name, aliases));
      for (const alias of aliases)
        assert.equal(corpus.filter(d => Trivia.correct(d[1], [alias]) && d[0] !== id).length, 0);
      for (const alias of aliases)
        assert.equal(clues.filter(q => Trivia.correct(alias, q[4])).length, 1);
    }
  }
});

test('specific spacecraft, chemical symbols and alternate spellings', () => {
  const check = (name, answer) => Trivia.correct(answer, packs['mix-v3'].clues.find(q => q[3] === name)[4]);
  for (const alias of ['Voyager II', 'Voyager2', 'Voyager Two']) assert.ok(check('Voyager 2', alias));
  for (const bad of ['Voyager', 'Voyager I', 'Voyager 1']) assert.ok(!check('Voyager 2', bad));
  assert.ok(check('Aluminium', 'aluminum'));
  assert.ok(check('Copper', 'Cu'));
  assert.ok(!check('Copper', 'bronze'));
  assert.ok(!check('Silicon', 'silicone'));
  assert.ok(!check('Cassini', 'Huygens'));
});

test('new pools: correct/wrong/pass with all notes versus answer titles only', () => {
  function measure({ clues, corpus }) {
    const reduced = corpus.filter(d => clues.some(q => q[5] === d[0]));
    assert.equal(reduced.length, 10);
    return [corpus, reduced].map(notes => modes.map(mode => {
      const counts = [0, 0, 0];
      for (const [, prompt, hint, , aliases] of clues) {
        const inputs = [prompt, hint, notes, mode, 2];
        const pick = Game.commit(false, ...inputs);
        assert.deepEqual(pick, IndexSearch.retrieve(prompt, hint, [...notes].reverse(), mode, 2));
        const trace = IndexSearch.explain(...inputs, pick);
        assert.equal(trace.count, notes.length);
        assert.equal(pick.evidence, pick.answer ? trace.ranked[0].d[0] : null);
        counts[!pick.answer ? 2 : Trivia.correct(pick.answer, aliases) ? 0 : 1]++;
      }
      return counts;
    }));
  }
  assert.deepEqual(measure(packs['music-v1']), [
    [[7,2,1], [4,0,6], [10,0,0]], [[6,0,4], [6,0,4], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['television-v1']), [
    [[3,1,6], [8,0,2], [10,0,0]], [[4,0,6], [9,0,1], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['world-v1']), [
    [[9,1,0], [9,0,1], [10,0,0]], [[8,1,1], [8,0,2], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['history-v1']), [
    [[5,3,2], [7,0,3], [10,0,0]], [[3,0,7], [7,0,3], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['geography-v1']), [
    [[6,1,3], [9,0,1], [10,0,0]], [[6,1,3], [8,0,2], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['pop-v1']), [
    [[4,0,6], [8,0,2], [10,0,0]], [[6,0,4], [5,0,5], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['elements-v1']), [
    [[5,1,4], [7,0,3], [10,0,0]], [[5,0,5], [7,0,3], [10,0,0]],
  ]);
  assert.deepEqual(measure(packs['missions-v1']), [
    [[3,4,3], [6,0,4], [10,0,0]], [[4,2,4], [8,0,2], [10,0,0]],
  ]);
});

test('Daily v3: five topics each day, 60 clues in 12 days, legacy cycles still recover', () => {
  for (const key of ['daily-v1', 'daily-v2', 'daily-v3']) {
    const pack = packs[key], current = key === 'daily-v3';
    const seen = new Set();
    for (let day = -1; day < (current ? 11 : 7); day++) {
      const stamp = new Date(day * 86400000).toISOString().slice(0, 10);
      const game = Game.match(key, 'quick', 5, [], stamp);
      assert.deepEqual([...restore(game).state.order], [...game.order]);
      assert.equal(new Set(game.order.map(i => Catalog.scope(pack, i).corpus)).size, current ? 5 : 4);
      for (const i of game.order) seen.add(pack.clues[i]);
      if (day === -1) assert.equal(game.order[0], current ? 55 : 35);
    }
    assert.equal(seen.size, current ? 60 : 40);
  }
  const old = Game.match('daily-v2', 'focused', 5, [], '1969-12-31');
  assert.equal(restore({ ...old, pack: 'daily-v3' }).state, null);
});

test('mixed v3 honors recency across all six topics and older draws', () => {
  const mixed = packs['mix-v3'];
  assert.equal(new Set(mixed.clues.map(q => q[1])).size, 60);
  for (const key of ['mix-v2', 'elements-v1', 'missions-v1']) {
    const played = Game.match(key, 'quick', 10, []);
    const recent = new Set(played.order.map(i => packs[key].clues[i]));
    const next = Game.match('mix-v3', 'focused', 10, [played]);
    assert.ok(next.order.every(i => !recent.has(mixed.clues[i])));
  }
  const all = Game.match('daily-v3', 'full', 5, [], '1970-01-01');
  const last = Game.match('missions-v1', 'quick', 3, []);
  assert.deepEqual([...Game.milestones([all, last], packs, {})], ['Played six topics']);
});

test('numbered history answers, local names and specific film titles', () => {
  function accepts(key, name, guess) {
    return Trivia.correct(guess, packs[key].clues.find(q => q[3] === name)[4]);
  }
  for (const answer of ['XIX', '19', 'Nineteenth Amendment'])
    assert.ok(accepts('history-v1', '19th Amendment', answer));
  for (const guess of ['15th Amendment', 'Voting Rights Act'])
    assert.ok(!accepts('history-v1', '19th Amendment', guess));
  assert.ok(accepts('geography-v1', 'New Zealand', 'Aotearoa'));
  assert.ok(accepts('geography-v1', 'Peru', 'Perú'));
  assert.ok(!accepts('geography-v1', 'Canada', 'Ottawa'));
  const title = 'The Lord of the Rings: The Return of the King';
  for (const guess of ['The Return of the King', 'ROTK', 'LOTR: Return of the King'])
    assert.ok(accepts('pop-v1', title, guess));
  for (const guess of ['The Lord of the Rings', 'LOTR', 'The Two Towers'])
    assert.ok(!accepts('pop-v1', title, guess));
  assert.ok(!accepts('pop-v1', 'The Godfather', 'The Godfather Part II'));
});

test('Daily v4: five distinct topics, 18-day cycle and version-specific save validation', () => {
  const pack = packs['daily-v4'];
  const seen = new Set();
  const day = i => Game.match('daily-v4', 'focused', 5, [], new Date(i * 86400000).toISOString().slice(0, 10));
  for (let i = -1; i < 17; i++) {
    const game = day(i);
    assert.deepEqual([...restore(game).state.order], [...day(i + 18).order]);
    assert.equal(new Set(game.order.map(n => Catalog.scope(pack, n).corpus)).size, 5);
    for (const n of game.order) seen.add(pack.clues[n]);
  }
  assert.equal(seen.size, 90);
  assert.equal(restore({ ...day(-1), pack: 'daily-v3' }).state, null);
  const old = Game.match('daily-v3', 'quick', 5, [], '1969-12-31');
  assert.equal(restore({ ...old, pack: 'daily-v4' }).state, null);
  assert.equal(restore(old).state.order[0], 55);
});

test('mixed v4: shared recency, nine owners, awards and complete v2 policy results', () => {
  const pack = packs['mix-v4'];
  assert.equal(new Set(pack.clues.map(q => q[1])).size, 90);
  const prior = new Set(packs['mix-v3'].clues);
  assert.equal(pack.clues.filter(q => prior.has(q)).length, 60);
  const earlier = Game.match('mix-v3', 'quick', 10, []);
  const latest = Game.match('pop-v1', 'quick', 10, []);
  const draw = Game.match('mix-v4', 'full', 10, [latest, earlier]);
  const recent = new Set(earlier.order.map(i => packs['mix-v3'].clues[i]));
  for (const i of draw.order) {
    assert.notEqual(Catalog.scope(pack, i), packs['pop-v1']);
    assert.ok(!recent.has(pack.clues[i]));
  }
  const history = [Game.create('mix-v4', 'quick', Array.from({ length: 10 }, (_, i) => i))];
  assert.deepEqual([...Game.milestones(history, packs, {})], ['Played nine topics']);
  const records = modes.map(mode => {
    const scores = [0, 0, 0];
    for (const [i, [, prompt, hint, , aliases]] of pack.clues.entries()) {
      const set = Catalog.scope(pack, i);
      assert.ok(set.clues.includes(pack.clues[i]));
      const { answer } = Game.commit(false, prompt, hint, set.corpus, mode, 2);
      scores[!answer ? 2 : Trivia.correct(answer, aliases) ? 0 : 1]++;
    }
    return scores;
  });
  assert.deepEqual(records, [[50,10,30], [70,0,20], [90,0,0]]);
});

test('artists, shows and rulers accept local variants without giving away an alias', () => {
  for (const key of ['music-v1', 'television-v1', 'world-v1']) {
    for (const [category, prompt, hint, , aliases] of packs[key].clues) {
      for (const alias of aliases) {
        for (const part of [category, prompt, hint])
          assert.ok(!(' ' + Trivia.normalize(part) + ' ').includes(' ' + Trivia.normalize(alias) + ' '), alias);
      }
    }
  }
  const accepts = (title, guess) => Trivia.correct(guess, packs['mix-v5'].clues.find(q => q[3] === title)[4]);
  assert.ok(accepts('The Beatles', 'Fab Four'));
  assert.ok(!accepts('Queen', 'Freddie Mercury'));
  assert.ok(accepts('Parks and Recreation', 'Parks & Rec'));
  assert.ok(!accepts('Parks and Recreation', 'Leslie Knope'));
  assert.ok(accepts('Genghis Khan', 'Temüjin'));
  assert.ok(!accepts('Genghis Khan', 'Kublai Khan'));
  assert.ok(!accepts('Kublai Khan', 'Khan'));
});

test('v5 daily covers 120 distinct clues in 24 days without changing v4 recovery', () => {
  const pack = packs['daily-v5'];
  const seen = new Set();
  const day = i => Game.match('daily-v5', 'quick', 5, [], new Date(i * 86400000).toISOString().slice(0, 10));
  for (let i = -1; i < 23; i++) {
    const match = day(i);
    assert.deepEqual([...restore(match).state.order], [...day(i + 24).order]);
    assert.equal(new Set(match.order.map(n => Catalog.scope(pack, n).corpus)).size, 5);
    for (const n of match.order) seen.add(pack.clues[n]);
  }
  assert.equal(seen.size, 120);
  const prev = Game.match('daily-v4', 'focused', 5, [], '1969-12-31');
  assert.equal(restore(prev).state.order[0], 85);
  assert.equal(restore({ ...prev, pack: 'daily-v5' }).state, null);
  assert.equal(restore({ ...day(-1), pack: 'daily-v4' }).state, null);
});

test('mixed v5 retains all prior clues, respects recency and reports the twelve-topic milestone', () => {
  const mixed = packs['mix-v5'];
  assert.equal(new Set(mixed.clues.map(q => q[1])).size, 120);
  for (const q of packs['mix-v4'].clues) assert.ok(mixed.clues.includes(q));
  const history = [Game.match('music-v1', 'quick', 10, []), Game.match('mix-v4', 'full', 10, [])];
  const used = new Set(history.flatMap(g => [...g.order].map(i => packs[g.pack].clues[i])));
  const draw = Game.match('mix-v5', 'quick', 10, history);
  assert.ok(draw.order.every(i => !used.has(mixed.clues[i])));
  const first = Game.create('mix-v5', 'focused', Array.from({ length: 10 }, (_, n) => n));
  assert.deepEqual([...Game.milestones([first], packs, {})], ['Played nine topics']);
  const second = Game.create('mix-v5', 'focused', [10, 11, 12]);
  assert.deepEqual([...Game.milestones([first, second], packs, {})], ['Played all twelve topics']);
});

const deeper = ['elements', 'missions', 'history', 'geography', 'pop', 'music', 'television', 'world'];

test('expanded topics append five supported, non-leaking answers without rewriting v1', () => {
  for (const topic of deeper) {
    const prior = packs[topic + '-v1'];
    const next = packs[topic + '-v2'];
    assert.equal(prior.clues.length, 10);
    assert.equal(next.corpus, prior.corpus);
    assert.equal(next.clues.length, 15);
    assert.equal(new Set(next.clues.map(q => q[5])).size, 15);
    prior.clues.forEach((q, i) => assert.equal(next.clues[i], q));
    for (const [category, prompt, hint, title, aliases, id] of next.clues.slice(10)) {
      const note = next.corpus.find(d => d[0] === id);
      assert.equal(note[1], title);
      assert.ok(note[3].startsWith('https://') && category && hint && prompt.endsWith('?'));
      assert.ok(Trivia.correct(title, aliases));
      for (const alias of aliases) {
        assert.equal(next.clues.filter(q => Trivia.correct(alias, q[4])).length, 1);
        for (const part of [category, prompt, hint])
          assert.ok(!(' ' + Trivia.normalize(part) + ' ').includes(' ' + Trivia.normalize(alias) + ' '), alias);
      }
    }
  }
});

test('fresh counts agree with three nonoverlapping draws, old games and cross-pool history', () => {
  for (const topic of deeper) {
    const key = topic + '-v2', pack = packs[key], history = [], seen = new Set();
    for (const mode of modes) {
      assert.equal(Catalog.freshCount(pack, history), 15 - seen.size);
      const game = Game.match(key, mode, 5, history);
      game.order.forEach(n => seen.add(n));
      history.unshift(game);
    }
    assert.equal(seen.size, 15);
    assert.equal(Catalog.freshCount(pack, history), 0);
    const old = Game.match(topic + '-v1', 'quick', 10, []);
    assert.equal(Catalog.freshCount(pack, [old]), 5);
    assert.ok(Game.match(key, 'full', 5, [old]).order.every(n => n >= 10));
  }
  const daily = Game.match('daily-v6', 'quick', 5, [], date);
  assert.equal(Catalog.freshCount(packs['mix-v6'], [daily]), 155);
  assert.equal(Catalog.freshCount(packs['standard-v2'], [Game.create('standard')]), 0);
});

test('daily v6 covers 160 clues in 32 five-subject days and leaves v5 intact', () => {
  const pack = packs['daily-v6'];
  const day = n => Game.match('daily-v6', 'quick', 5, [], new Date(n * 86400000).toISOString().slice(0, 10));
  const prompts = new Set();
  for (let i = 0; i < 32; i++) {
    const game = day(i);
    assert.equal(new Set(game.order.map(n => Catalog.scope(pack, n).corpus)).size, 5);
    for (const n of game.order) prompts.add(pack.clues[n][1]);
    assert.deepEqual([...restore(game).state.order], [...game.order]);
  }
  assert.equal(prompts.size, 160);
  assert.deepEqual(day(0).order, day(32).order);
  const legacy = Game.match('daily-v5', 'full', 5, [], '1970-01-25');
  assert.deepEqual([...restore(legacy).state.order], [0,1,2,3,4]);
  assert.equal(restore({ ...legacy, pack: 'daily-v6' }).state, null);
});

test('expanded Index v2 totals retain real misses and abstentions', () => {
  const pack = packs['mix-v6'];
  const records = modes.map(mode => {
    const scores = [0, 0, 0];
    for (const [i, [, prompt, hint, , aliases]] of pack.clues.entries()) {
      const { answer } = Game.commit(false, prompt, hint, Catalog.scope(pack, i).corpus, mode, 2);
      scores[!answer ? 2 : Trivia.correct(answer, aliases) ? 0 : 1]++;
    }
    return scores;
  });
  assert.deepEqual(records, [[92,19,49], [122,1,37], [160,0,0]]);
});

test('match guide uses whole-pool Index v2 results for every selectable pack', () => {
  const keys = ['warmup', 'standard-v2', ...topics, ...deeper.map(t => t + '-v2'), 'mix-v6', 'daily-v6'];
  for (const key of keys) {
    const pack = packs[key], info = MatchGuide.profile(key, []);
    assert.equal(info.size, pack.clues.length);
    for (const mode of modes) {
      const hits = pack.clues.filter(([, question, hint, , aliases], position) => {
        const pick = Game.commit(false, question, hint, Catalog.scope(pack, position, 3).corpus, mode, 3);
        return pick.answer && Trivia.correct(pick.answer, aliases);
      });
      assert.equal(info.correct[mode], hits.length, key + ' ' + mode);
    }
    assert.ok(info.correct[info.suggested] < info.size);
    assert.equal(info.correct[info.suggested], Math.min(...Object.values(info.correct)));
  }
  assert.equal(MatchGuide.profile('landmarks-v1', []).suggested, 'focused');
  assert.equal(MatchGuide.profile('music-v1', []), null);
  assert.equal(MatchGuide.profile('wiki-22-Medium', []), null);
});

test('suggestions use only latest per-position player points, never guess text or other packs', () => {
  const key = 'music-v2';
  const finish = (order, right) => ({
    pack: key, order, rounds: order.map((_, i) => ({
      player: i < right ? 100 : 0,
      get guess() { throw Error('private'); },
      get opponent() { throw Error('not a search input'); },
    })),
  });
  const first = finish([0,1,2,3,4], 5);
  const replay = finish([4,3,2,1,0], 1);
  assert.equal(MatchGuide.profile(key, [first]).suggested, 'focused');
  const updated = MatchGuide.profile(key, [replay, first, { ...first, pack: 'television-v2' }]);
  assert.equal(updated.played, 5);
  assert.equal(updated.right, 1);
  assert.equal(updated.suggested, 'quick');
  assert.equal(MatchGuide.profile(key, [finish([0,1,2], 3)]).suggested, 'quick');
  // 3/6 is equidistant from 7/15 and 8/15. Prefer the lower score.
  const tie = [finish([0,1,2], 2), finish([3,4,5], 1)];
  assert.equal(MatchGuide.profile(key, tie).suggested, 'quick');
  assert.equal(MatchGuide.profile('warmup', [{ ...first, pack: 'warmup' }]).suggested, 'focused');
});

test('next draw shortens to a legal fresh size, keeps replay intact and excludes solo and daily', () => {
  const first = Game.match('music-v2', 'quick', 10, []);
  const next = MatchGuide.next(first, [first]);
  assert.equal(next.remaining, 5);
  assert.equal(next.length, 5);
  const second = Game.match(first.pack, 'focused', next.length, [first]);
  assert.ok(second.order.every(i => !first.order.includes(i)));
  assert.equal(MatchGuide.next(second, [second, first]).length, 0);
  const resumed = Game.replay(first);
  assert.equal(resumed.indexMode, 'quick');
  assert.deepEqual([...resumed.order].sort(), [...first.order].sort());
  assert.equal(MatchGuide.next({ pack: 'daily-v6' }, []), null);
  assert.equal(MatchGuide.next({ pack: 'wiki-22-Easy' }, []), null);
  const partial = Game.create('orchestra-v1', 'focused', [0,1,2,3,4]);
  const latest = Game.create('orchestra-v1', 'quick', [4,5,6]);
  assert.equal(MatchGuide.next(partial, [partial, latest]).length, 3);
});

test('Nevermind: identical public inputs produce wrong, close and correct picks', () => {
  const pack = packs['music-v2'];
  const [, prompt, hint] = pack.clues.find(q => q[3] === 'Nirvana');
  const [quick, focused, full] = modes.map(mode => IndexSearch.search(prompt, hint, pack.corpus, mode, 2));
  assert.deepEqual([...quick.query], ['band','released']);
  assert.equal(quick.pick.answer, 'Tina Turner');
  assert.equal(focused.reason, 'close');
  assert.equal(focused.ranked[0].score, focused.ranked[1].score);
  assert.equal(full.pick.answer, 'Nirvana');
  assert.ok(full.ranked[0].matches.includes('nevermind'));
  assert.ok(full.ranked[0].hints.includes('cobain'));
});
