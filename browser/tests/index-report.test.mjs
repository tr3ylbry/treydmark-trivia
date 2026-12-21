import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL('../quality/index/' + file, import.meta.url), 'utf8');
const hash = (value) => createHash('sha256').update(value).digest('hex');

test('Solar v1 panel has disjoint prompts and accounts for every miss and pass offline', () => {
  const manifest = read('manifest.json');
  const { rows } = JSON.parse(manifest);
  const report = JSON.parse(read('results.json'));
  assert.equal(hash(manifest), report.manifest);
  assert.equal(rows.length, 54);
  assert.equal(new Set(rows.map(q => q.id)).size, rows.length);
  assert.equal(new Set(rows.map(q => q.digest)).size, rows.length);
  for (const [name, results] of Object.entries(report.groupsByMode)) {
    const ids = ['dev', 'test'].includes(name)
      ? rows.filter(q => q.split === name).map(q => q.id)
      : Array.from({ length: 5 }, (_, i) => name + ':' + i);
    assert.deepEqual(Object.keys(results), ['full', 'focused', 'quick']);
    for (const result of Object.values(results)) {
      const { outcomes } = result;
      assert.deepEqual(outcomes.map(o => o.id), ids);
      assert.equal(result.total, ids.length);
      assert.equal(result.total, result.correct + result.wrong + result.weak + result.close);
      assert.equal(result.covered, outcomes.filter(o => o.covered).length);
      assert.equal(result.correct, outcomes.filter(o => o.correct).length);
      for (const reason of ['weak', 'close'])
        assert.equal(result[reason], outcomes.filter(o => o.reason === reason).length);
      for (const o of outcomes) {
        assert.ok(['weak', 'close', 'picked'].includes(o.reason));
        assert.equal(o.reason === 'picked', !!o.evidence);
        if (o.correct) assert.ok(o.evidence && o.covered && o.rank === 1);
        if (!o.covered) assert.equal(o.rank, null);
        if (o.rank !== null) assert.ok(Number.isInteger(o.rank) && o.rank >= 1 && o.rank <= 13);
      }
      const top = outcomes.filter(o => o.rank && o.rank <= 5);
      assert.equal(result.hit5, top.length);
      assert.equal(result.mrr5, Number((top.reduce((n,o) => n + 1/o.rank, 0) / ids.length).toFixed(4)));
    }
  }
  assert.deepEqual(Object.keys(report.groupsByMode), ['warmup','standard','dev','test']);
});

test('no external challenge or research input is part of the shipped script list', async () => {
  const { scripts } = await import('../scripts.mjs');
  const js = scripts.map(file => read('../../src/' + file)).join('\n');
  assert.doesNotMatch(js, /OpenTriviaQA|science-technology:|index-v1|stage2i-final|quality\/index/);
});
