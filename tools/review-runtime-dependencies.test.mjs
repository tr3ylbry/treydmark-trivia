import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResolved, queriesFor, checkOsv } from './review-runtime-dependencies.mjs';
const fixture = 'g:artifact:jar:1.0:compile:/cache/artifact.jar\u001b[36m -- module sample\u001b[m\ng:artifact:jar:models:1.0:runtime:/cache/models.jar';
test('runtime scan preserves classifier and removes terminal color', () => {
  const rows = parseResolved(fixture); assert.equal(rows.length, 2); assert.equal(rows[1].classifier, 'models'); assert.equal(rows[0].version, '1.0');
});
test('empty or unresolved inputs cannot become a zero-finding success', () => {
  assert.throws(() => parseResolved('No dependencies')); assert.throws(() => parseResolved('g:a:jar:1:compile')); assert.throws(() => parseResolved(fixture + '\n' + fixture));
});
test('classifiers share only their actual upstream package query', () => {
  assert.deepEqual(queriesFor(parseResolved(fixture)), [{ package: { ecosystem: 'Maven', name: 'g:artifact' }, version: '1.0' }]);
});
test('complete zero matches are distinct from a missing response', () => {
  const queries = queriesFor(parseResolved(fixture)); assert.deepEqual(checkOsv({ results: [{}] }, queries)[0].vulnerabilityIds, []);
  assert.throws(() => checkOsv({ results: [] }, queries));
});
test('pagination, API errors and malformed matches fail closed', () => {
  const queries = queriesFor(parseResolved(fixture));
  for (const result of [[], 'bad', null, { next_page_token: 'next' }, { error: 'denied' }, { vulns: 'bad' }, { vulns: [{ id: '../bad' }] }]) assert.throws(() => checkOsv({ results: [result] }, queries));
});
test('advisory identities remain attached to the queried version', () => {
  const queries = queriesFor(parseResolved(fixture)); const result = checkOsv({ results: [{ vulns: [{ id: 'GHSA-test-1234' }] }] }, queries)[0];
  assert.equal(result.version, '1.0'); assert.deepEqual(result.vulnerabilityIds, ['GHSA-test-1234']);
});
