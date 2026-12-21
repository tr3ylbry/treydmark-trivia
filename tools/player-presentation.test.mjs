import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceLinks, sourceUrl, gameFocusTarget, newRequestId } from '../src/main/resources/web/presentation.mjs';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('current player and private workshop display Treydmark Trivia without renaming routes', () => {
  const html = readFileSync(new URL('../src/main/resources/web/index.html', import.meta.url), 'utf8');
  const admin = readFileSync(new URL('../src/main/resources/admin/index.html', import.meta.url), 'utf8');
  assert.match(html, /<title>Treydmark Trivia \| You vs\. the Index\.<\/title>/);
  assert.match(html, /class="wordmark" href="\/">Treydmark Trivia<span class="dot" aria-hidden="true">/);
  assert.match(html, /aria-label="Play Treydmark Trivia"/);
  assert.match(html, /<footer><span>Treydmark Trivia \/ A Retrieval Experiment<\/span>/);
  assert.doesNotMatch(html, /cluelab/i);
  assert.match(html, /href="\/favicon\.svg"/);
  assert.match(admin, /<title>Treydmark Trivia \| Private Topic Workshop<\/title>/);
});

test('renamed receipt downloads retain the old JSON format and only export finalized results', async () => {
  const app = readFileSync(new URL('../src/main/resources/web/app.js', import.meta.url), 'utf8');
  const source = app.slice(app.indexOf('function saveReceipt('), app.indexOf("el('save-clue')"));
  const downloads = [], blobs = [];
  const sandbox = {
    Blob, URL: { createObjectURL(blob) { blobs.push(blob); return 'blob:test'; }, revokeObjectURL() {} },
    document: { body: { append() {} }, createElement() { return { click() { downloads.push(this.download); }, remove() {} }; } },
    setTimeout(fn) { fn(); }, error(message) { assert.fail(message); }
  };
  runInNewContext(source, sandbox);
  for (const state of ['READY', 'THINKING', 'ACTIVE']) sandbox.saveReceipt({ id: 'private', state });
  sandbox.saveReceipt(null);
  assert.equal(downloads.length, 0);
  for (const [state, kind] of [['FINALIZED', 'clue'], ['COMPLETED', 'game']]) {
    const receipt = Object.freeze({ id: 'opaque-id', state, playerScore: 100, packVersion: '1.0.3' });
    sandbox.saveReceipt(receipt);
    assert.equal(downloads.at(-1), `treydmark-trivia-${kind}-opaque-id.json`);
    assert.deepEqual(JSON.parse(await blobs.at(-1).text()), { format: 'cluelab-review-receipt', schemaVersion: 1, receipt });
  }
});

test('display rename preserves browser compatibility keys and mutation headers', () => {
  const app = readFileSync(new URL('../src/main/resources/web/app.js', import.meta.url), 'utf8');
  for (const text of ["CustomEvent('cluelab-session'", "addEventListener('cluelab-session'", "getItem('cluelab-topic-intention')", "setItem('cluelab-topic-intention'", "'X-ClueLab-Request': '1'"]) assert.ok(app.includes(text), text);
  const admin = readFileSync(new URL('../src/main/resources/admin/builder.js', import.meta.url), 'utf8');
  for (const text of ["getItem('cluelab-workshop')", "setItem('cluelab-workshop'", "'X-ClueLab-CSRF'"]) assert.ok(admin.includes(text), text);
});

test('request identifiers retain the native secure UUID path', () => {
  let calls = 0;
  const random = { randomUUID() { calls++; assert.equal(this, random); return 'native-uuid'; }, getRandomValues() { throw Error('not needed'); } };
  assert.equal(newRequestId(random), 'native-uuid'); assert.equal(calls, 1);
});

test('HTTP-compatible secure random bytes produce an RFC 4122 version 4 UUID', () => {
  let calls = 0;
  const random = { getRandomValues(bytes) { calls++; assert.equal(this, random); assert.ok(bytes instanceof Uint8Array); assert.equal(bytes.length, 16); bytes.fill(0); return bytes; } };
  assert.equal(newRequestId(random), '00000000-0000-4000-8000-000000000000'); assert.equal(calls, 1);
});

test('fallback preserves random bits and sets only version and variant bits', () => {
  assert.equal(newRequestId({ getRandomValues(bytes) { bytes.fill(255); return bytes; } }), 'ffffffff-ffff-4fff-bfff-ffffffffffff');
});

test('missing secure randomness fails closed instead of using time or Math.random', () => {
  for (const random of [null, {}, { randomUUID: undefined }]) assert.throws(() => newRequestId(random), /Secure random identifiers.*HTTPS/);
});

test('game and topic request retries use the shared generator, not direct randomUUID calls', () => {
  const app = readFileSync(new URL('../src/main/resources/web/app.js', import.meta.url), 'utf8');
  assert.match(app, /requestId: newRequestId\(\)/); assert.match(app, /retryId:newRequestId\(\)/);
  assert.doesNotMatch(app, /crypto\.randomUUID\(/);
});

test('deliberate recovery selects the active clue, scored result, summary or recovery action', () => {
  for (const [state, target] of [['THINKING', 'clue'], ['READY', 'answer'], ['FINALIZED', 'outcome']]) {
    assert.equal(gameFocusTarget({ game: { state: 'ACTIVE' }, round: { state } }), target);
  }
  assert.equal(gameFocusTarget({ game: { state: 'COMPLETED' }, round: null }), 'game-outcome');
  assert.equal(gameFocusTarget({ round: { state: 'READY' }, recoveryRequired: true }), 'retry');
  assert.equal(gameFocusTarget({ recoveryRequired: true, expired: true }), 'new-session');
  assert.equal(gameFocusTarget({ game: null, round: null }), 'start');
});

test('source references reject executable, relative and credential-bearing URLs', () => {
  for (const url of [null, '', '/private/key', 'javascript:alert(1)', 'data:text/html,test', 'http://example.org/', 'https://user:secret@example.org/']) assert.equal(sourceUrl(url), null);
  assert.equal(sourceUrl('https://example.org/a?q=one#two'), 'https://example.org/a?q=one#two');
});

test('Wikipedia history and observed revision use the saved URL with correctly encoded titles', () => {
  const links = evidenceLinks({ title: 'An unrelated game title', articleUrl: 'https://en.wikipedia.org/wiki/Graduation_%28album%29', revisionId: '1384000473', attribution: 'CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/.' });
  const history = new URL(links.history), revision = new URL(links.revision);
  assert.equal(history.searchParams.get('title'), 'Graduation (album)');
  assert.equal(history.searchParams.get('action'), 'history');
  assert.equal(revision.searchParams.get('oldid'), '1384000473');
  assert.equal(revision.searchParams.get('title'), 'Graduation (album)');
  assert.equal(links.license, 'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(new URL(evidenceLinks({ articleUrl: 'https://en.wikipedia.org/wiki/L%27Anse_aux_Meadows' }).history).searchParams.get('title'), "L'Anse aux Meadows");
});

test('unknown and malformed revisions never acquire invented revision links', () => {
  for (const revisionId of [null, undefined, 'unknown', '-1', '0', '1&action=edit', 'https://example.org/']) assert.equal(evidenceLinks({ articleUrl: 'https://en.wikipedia.org/wiki/Jupiter', revisionId }).revision, null);
  assert.equal(evidenceLinks({ articleUrl: 'https://en.wikipedia.org/wiki/%ZZ' }).history, null);
});

test('institutional sources keep their saved reference; content associations are not silently repaired', () => {
  const articleUrl = 'https://www.britishmuseum.org/sites/default/files/2019-10/BM-report-and-accounts-2015-2016.pdf';
  assert.deepEqual(evidenceLinks({ title: 'Rosetta Stone', articleUrl, revisionId: '123', attribution: 'Rights review pending.' }), { article: articleUrl, history: null, revision: null, license: null });
  assert.equal(evidenceLinks({ title: 'Missing Reference' }).article, null);
});

test('old standalone receipts preserve explicit safe references and declared historical license', () => {
  const historyUrl = 'https://en.wikipedia.org/w/index.php?title=Body_mass_index&action=history';
  const links = evidenceLinks({ articleUrl: 'https://en.wikipedia.org/wiki/Body_mass_index', historyUrl, attribution: 'Historical coursework sample. CC BY-SA 3.0. Exact revision unavailable.' });
  assert.equal(links.history, historyUrl);
  assert.equal(links.revision, null);
  assert.equal(links.license, 'https://creativecommons.org/licenses/by-sa/3.0/');
  assert.notEqual(evidenceLinks({ articleUrl: links.article, historyUrl: 'javascript:bad' }).history, 'javascript:bad');
});

test('license navigation preserves IGO declarations without granting licenses to other sources', () => {
  assert.equal(evidenceLinks({ attribution: 'CC BY-SA IGO 3.0 (https://creativecommons.org/licenses/by-sa/3.0/igo/).' }).license, 'https://creativecommons.org/licenses/by-sa/3.0/igo/');
  assert.equal(evidenceLinks({ attribution: 'No blanket license; https://creativecommons.org.evil.test/licenses/by-sa/4.0/' }).license, null);
  assert.equal(evidenceLinks({ articleUrl: 'https://en.wikipedia.org.evil.test/wiki/Jupiter', revisionId: '123' }).history, null);
});
