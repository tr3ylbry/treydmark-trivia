import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const { Trivia, Content, IndexSearch } = vm.runInNewContext(
  source('content') + source('engine') + source('retrieval') + '\n;({Trivia,Content,IndexSearch})',
);
test('exact folded aliases do not accept partial names or added words', () => {
  assert.equal(Trivia.correct('  What is the Móon? ', ['Moon', 'Luna']), true);
  assert.equal(Trivia.correct('LUNA', ['Moon', 'Luna']), true);
  assert.equal(Trivia.correct('Moon Jupiter', ['Moon', 'Luna']), false);
  assert.equal(Trivia.correct('Europ', ['Europa']), false);
});
test('shuffling never repeats a clue', () => {
  for (let i = 0; i < 200; i++)
    assert.equal(Array.from(Trivia.order()).sort().join(','), '0,1,2,3,4');
});
test('both packs validate; computer only uses independently mapped documents', () => {
  for (const p of Object.values(Content.packs)) {
    assert.equal(p.clues.length, 5);
    for (const [, question, hint, answer, aliases, id] of p.clues) {
      assert.ok(Trivia.correct(answer, aliases));
      assert.ok(Content.corpus.some((d) => d[0] === id));
      const pick = IndexSearch.retrieve(question, hint, Content.corpus);
      assert.deepEqual(pick, IndexSearch.retrieve(question, hint, [...Content.corpus].reverse()));
      assert.equal(pick.answer, answer);
    }
  }
});
test('index abstains without evidence or with a tied ranking', () => {
  assert.equal(
    IndexSearch.retrieve('xqz punctuation digression', 'zqp', Content.corpus).answer,
    null,
  );
  assert.equal(
    IndexSearch.retrieve('specific thing section', '', [
      ['a', 'A', 'specific thing section'],
      ['b', 'B', 'specific thing section'],
    ]).answer,
    null,
  );
});
test('blank invalid; score is either 0 or 100, and receipts require five results', () => {
  const q = Content.packs.warmup.clues[0];
  const opponent = { answer: 'The Moon', evidence: 'moon' };
  assert.throws(() => Trivia.finalize('   ', q, opponent), /Enter an answer/);
  assert.throws(() => Trivia.finalize('x'.repeat(121), q, opponent), /120/);
  assert.equal(Trivia.finalize('Luna', q, opponent).player, 100);
  assert.equal(Trivia.finalize('Solar noise', q, opponent).player, 0);
  const rounds = Array.from({ length: 5 }, () => Trivia.finalize('Luna', q, opponent));
  assert.throws(() => Trivia.archive({ rounds: rounds.slice(1) }), /Finish/);
  assert.equal(Trivia.archive({ pack: 'warmup', rounds }).totals.computer, 500);
});
test('saved games reject impossible round, corrupted scores and foreign pack', () => {
  const good = { pack: 'warmup', order: [0, 1, 2, 3, 4], index: 0, rounds: [] };
  assert.equal(Trivia.validGame(good, Content.packs), true);
  assert.equal(Trivia.validGame({ ...good, pack: 'extraneous' }, Content.packs), false);
  assert.equal(Trivia.validGame({ ...good, index: 3 }, Content.packs), false);
  assert.equal(Trivia.validGame({ ...good, order: [0, 0, 2, 3, 4] }, Content.packs), false);
  assert.equal(
    Trivia.validGame(
      { ...good, rounds: [{ guess: 'x', player: 900, computer: 0 }] },
      Content.packs,
    ),
    false,
  );
});

test('each Index budget produces repeatable decisions, including honest passes', () => {
  const expected = { quick: [1, 3], focused: [4, 4], full: [5, 5] };
  for (const [mode, scores] of Object.entries(expected)) {
    for (const [i, pack] of Object.values(Content.packs).entries()) {
      let total = 0;
      for (const q of pack.clues) {
        const pick = IndexSearch.retrieve(q[1], q[2], Content.corpus, mode);
        assert.deepEqual(pick, IndexSearch.retrieve(q[1], q[2], [...Content.corpus].reverse(), mode));
        const first = Trivia.finalize('unrelated', q, pick);
        const second = Trivia.finalize(q[3], q, pick);
        assert.equal(first.computer, second.computer);
        assert.equal(second.player, 100);
        if (!pick.answer) {
          assert.equal(pick.evidence, null);
          assert.equal(first.computer, 0);
          assert.equal(pick.reason, 'weak');
        } else {
          assert.equal(Content.corpus.find(d => d[0] === pick.evidence)[1], pick.answer);
        }
        total += first.computer;
      }
      assert.equal(total, scores[i] * 100);
    }
  }
});

test('limits apply to unique searchable terms, not raw positions or hint interactions', () => {
  const corpus = [['a','North','yellow mountain'], ['b','South','amber cloud'], ['c','East','winter rain']];
  const first = 'The yellow yellow mountain';
  const later = first + ' amber cloud';
  assert.equal(IndexSearch.retrieve(later, 'amber cloud', corpus, 'quick').answer, 'North');
  assert.equal(IndexSearch.retrieve(later, 'yellow mountain', corpus, 'focused').reason, 'close');
  assert.equal(IndexSearch.retrieve(later, 'amber cloud', corpus, 'full').answer, 'South');
  assert.equal(IndexSearch.retrieve('yellow', '', corpus, 'full').reason, 'weak');
  assert.throws(() => IndexSearch.retrieve(first, '', corpus, 'constructor'), /mode/);
});
