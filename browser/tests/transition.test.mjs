import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { build } from '../build.mjs';
import { scripts } from '../scripts.mjs';
import { article } from './wiki-fixture.mjs';

function load() {
  const code = scripts
    .filter((f) => f !== 'player.js')
    .map((f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'))
    .join('\n');
  return vm.runInNewContext(code + '\n;({Game,Content,Progress,Questions})', { URL, Intl });
}

test('standalone and nested static build are deterministic and use identical script and style bytes', async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'trivia-build-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  await build(tmp);
  const read = async () =>
    Promise.all(
      ['Treydmark Trivia.html', 'site/index.html', 'site/game.js', 'site/style.css'].map((name) =>
        readFile(join(tmp, name), 'utf8'),
      ),
    );
  const output = await read();
  await build(tmp);
  assert.deepEqual(await read(), output);
  assert.deepEqual((await readdir(join(tmp, 'site'))).sort(), [
    'game.js',
    'index.html',
    'style.css',
  ]);
  const [html, site, js, css] = output;
  assert.ok(
    html.includes('<script>' + js + '</script>') && html.includes('<style>' + css + '</style>'),
  );
  assert.doesNotMatch(html, /<(?:script|link)\b[^>]*(?:src|href)=/i);
  assert.match(site, /src="\.\/game.js"/);
  assert.match(site, /href="\.\/style.css"/);
});

test('custom games save and restore the preview schema, ten receipts and revision-specific credit', () => {
  const { Questions, Game, Progress } = load();
  const key = 'wiki-18-medium',
    pack = Questions.generate(article, 'Medium');
  const packs = { [key]: pack };
  const data = new Map();
  const storage = () => ({
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  });
  const state = Game.create(key);
  const store = Progress.open(packs, storage);
  for (let n = 0; n < 5; n++) {
    const q = pack.clues[state.order[n]];
    const opponent = Game.commit(true, q[1], q[2], []);
    assert.equal(opponent.answer, null);
    assert.throws(() => Game.advance(state));
    Game.submit(state, q[3], q, opponent);
    assert.throws(() => Game.submit(state, 'changed', q, opponent));
    if (n !== 4) Game.advance(state);
  }
  store.save(state, [state]);
  const saved = JSON.parse(data.get('treydmark-trivia-player-led-preview-v1'));
  saved.history = Array(12).fill(state);
  const restored = {};
  const result = Progress.open(restored, () => ({ getItem: () => JSON.stringify(saved) }));
  assert.equal(Game.view(result.state), 'summary');
  assert.equal(result.history.length, 10);
  result.state.rounds[0].extra = 'unrelated';
  result.state.rounds[0].opponent.extra = 'unrelated';
  const receipt = Game.results(result.state, restored[key]);
  assert.doesNotMatch(JSON.stringify(receipt), /unrelated/);
  assert.match(receipt.source.attribution, /Wikipedia contributors.*CC BY-SA 4.0/);
  assert.equal(receipt.source.url, 'https://en.wikipedia.org/w/index.php?oldid=553');
  assert.ok(receipt.rounds.some(r => r.section));
  for (const [i, round] of receipt.rounds.entries())
    assert.equal(round.section, pack.clues[state.order[i]][7]);
  const legacy = structuredClone(pack);
  for (const q of legacy.clues) q.length = 7;
  assert.ok(Questions.validPack(legacy));
  assert.ok(Game.results(state, legacy).rounds.every(r => !('section' in r)));
  legacy.clues[0][7] = 'unverified context';
  assert.equal(Questions.validPack(legacy), false);
  assert.equal(receipt.totals.player, 500);
  assert.equal(receipt.totals.computer, undefined);
  assert.equal(receipt.format, 'treydmark-trivia-browser-results@1');
});

test('denied or full storage does not prevent in-memory scoring', () => {
  const { Game, Content, Progress } = load();
  const denied = Progress.open(Content.packs, () => {
    throw Error('disabled');
  });
  assert.equal(denied.available, false);
  const full = Progress.open(Content.packs, () => ({
    getItem: () => null,
    setItem: () => {
      throw Error('full');
    },
  }));
  const state = Game.create('warmup');
  const q = Content.packs.warmup.clues[state.order[0]];
  Game.submit(state, q[3], q, Game.commit(false, q[1], q[2], Content.corpus));
  full.save(state, []);
  assert.equal(full.available, false);
  assert.equal(state.rounds[0].player, 100);
  assert.equal(state.rounds[0].computer, 100);
});

test('Solar mode persists through recovery, history and export, including legacy saves', () => {
  const { Game, Content, Progress } = load();
  const pack = Content.packs.standard;
  const restore = (game) => Progress.open(Content.packs, () => ({
    getItem: () => JSON.stringify({ state: game, history: [game] }),
  }));
  for (const mode of [undefined, 'quick', 'focused', 'full']) {
    let state = Game.create('standard', mode);
    for (let i = 0; i < 5; i++) {
      const q = pack.clues[state.order[i]];
      const commit = () => Game.commit(false, q[1], q[2], Content.corpus, state.indexMode);
      const initial = commit();
      state = restore(state).state;
      assert.deepEqual(commit(), initial);
      Game.submit(state, q[3], q, initial);
      if (i < 4) Game.advance(state);
    }
    const receipt = Game.results(restore(state).history[0], pack);
    assert.equal(receipt.indexMode, mode ?? 'full');
    assert.equal(receipt.totals.computer, mode === 'quick' ? 300 : mode === 'focused' ? 400 : 500);
    assert.equal(restore({ ...state, indexMode: 'bogus' }).state, null);
  }
  assert.throws(() => Game.create('standard', 'bogus'), /mode/);
});

test('the game sends only the public question, hint, passages and search policy to retrieval', () => {
  const calls = [];
  const IndexSearch = { retrieve(...args) { calls.push(args); return { answer: null, evidence: null }; } };
  const Game = vm.runInNewContext(readFileSync(new URL('../src/game.js', import.meta.url), 'utf8') +
    ';Game', { IndexSearch });
  Game.commit(false, 'prompt', 'public hint', [], 'quick', 2);
  Game.commit(true, 'solo', '', []);
  assert.deepEqual(calls, [['prompt', 'public hint', [], 'quick', 2]]);
});

test('malformed JSON can be erased without deleting other data; denial never reports success', () => {
  const { Progress } = load();
  const data = new Map([['treydmark-trivia-player-led-preview-v1', '{'], ['other', 'keep']]);
  const store = Progress.open({}, () => ({
    getItem: k => data.get(k), removeItem: k => data.delete(k),
  }));
  assert.equal(store.available, false);
  assert.equal(store.state, null);
  assert.equal(store.clear(), true);
  assert.deepEqual([...data], [['other', 'keep']]);
  assert.equal(Progress.open({}, () => { throw Error('denied'); }).clear(), false);
});

test('restored quizzes bind answers and links to the saved article, revision and level', () => {
  const { Progress, Questions } = load();
  for (const mutate of [
    p => p.source.id++, p => p.source.revision++, p => p.level = 'Hard',
    p => p.clues[0][4] = ['other'], p => p.evidence[0][3] += '#fragment',
  ]) {
    const pack = Questions.generate(article, 'Medium');
    mutate(pack);
    const packs = {};
    Progress.open(packs, () => ({
      getItem: () => JSON.stringify({ custom: { 'wiki-18-medium': pack } }),
    }));
    assert.deepEqual(packs, {});
  }
});
