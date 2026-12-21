import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { article, searchResults } from './wiki-fixture.mjs';
const source = readFileSync(new URL('../src/wiki.js', import.meta.url), 'utf8');
const generator = readFileSync(new URL('../src/questions.js', import.meta.url), 'utf8');
const { Wiki, Questions } = vm.runInNewContext(source + generator + '\n;({Wiki,Questions})', {
  URL,
  URLSearchParams,
  AbortController,
  Intl,
  setTimeout,
  clearTimeout,
});
test('only unique exact first matches are eligible for automatic resolution', () => {
  assert.equal(
    Wiki.pick('  Orchard Relay ', [
      { id: 18, title: 'Orchard Relay' },
      { id: 19, title: 'Orchard Relay (film)' },
    ]).id,
    18,
  );
  assert.equal(
    Wiki.pick('Mercury', [
      { id: 1, title: 'Mercury (planet)' },
      { id: 2, title: 'Mercury (element)' },
    ]),
    null,
  );
  assert.equal(Wiki.pick('space vehicles', [{ id: 1, title: 'Spacecraft' }]), null);
});
test('generated choices really differ, never duplicate answers or disclose them in clues; evidence reconstructs them', () => {
  const packs = Wiki.difficulties.map((l) => Questions.generate(article, l));
  for (const p of packs) {
    assert.equal(Questions.validPack(p), true);
    assert.equal(new Set(p.clues.map((q) => q[3])).size, 5);
    for (const [i, c] of p.clues.entries()) {
      assert.equal(c[1].replace('_____', c[3]), p.evidence[i][2]);
      assert.ok(!c[1].toLowerCase().includes(c[3].toLowerCase()));
      assert.match(p.evidence[i][3], /oldid=553/);
      assert.doesNotMatch(c[1], /Malicious Reference/);
    }
  }
  assert.ok(packs[0].clues.every((c) => c[2].includes('Starts with')));
  assert.ok(packs[2].clues.every((c) => c[2].startsWith('Section: ')));
  assert.notEqual(packs[0].clues.map((c) => c[3]).join(), packs[2].clues.map((c) => c[3]).join());
});
test('no generated quiz for lists of meanings, short stub, or unknown difficulty', () => {
  assert.equal(Questions.generate({ ...article, disambig: true }, 'Easy'), null);
  assert.equal(Questions.generate({ ...article, extract: 'Very short.' }, 'Easy'), null);
  assert.equal(Questions.generate(article, 'Legendary'), null);
});
test('request bounds, uses only Wikipedia and omits credentials or referrer', async () => {
  const fetcher = async (raw, req) => {
    const url = new URL(raw);
    assert.equal(url.origin, 'https://en.wikipedia.org');
    assert.equal(url.searchParams.get('origin'), '*');
    assert.equal(req.credentials, 'omit');
    assert.equal(req.cache, 'no-store');
    assert.equal(req.referrerPolicy, 'no-referrer');
    assert.equal(req.redirect, 'error');
    if (url.searchParams.has('list')) {
      assert.equal(url.searchParams.get('srsearch'), 'orchard relay');
      return {
        ok: true,
        json: async () => ({
          query: {
            search: [
              ...searchResults,
              { ns: 1, pageid: 22, title: 'talk' },
              { ns: 0, pageid: null, title: 'bogus' },
            ],
          },
        }),
      };
    }
    assert.equal(url.searchParams.get('pageids'), '18');
    return {
      ok: true,
      json: async () => ({
        query: {
          pages: [
            {
              pageid: 18,
              title: article.title,
              extract: article.extract,
              revisions: [{ revid: 553 }],
            },
          ],
        },
      }),
    };
  };
  assert.equal((await Wiki.search('ORCHARD Relay', { fetcher })).length, 3);
  assert.equal((await Wiki.article(18, { fetcher })).revision, 553);
  await assert.rejects(Wiki.search('x'.repeat(101), { fetcher }), { kind: 'invalid' });
  await assert.rejects(Wiki.article(-1, { fetcher }), { kind: 'invalid' });
});
test('refuses invalid and third-party URLs and handles timeout, denial and cancellation', async () => {
  assert.equal(
    Wiki.safeLink('https://en.wikipedia.org/?curid=18'),
    'https://en.wikipedia.org/?curid=18',
  );
  for (const href of [
    'javascript:alert(1)',
    'https://en.wikipedia.org.evil.test/?curid=18',
    'https://en.wikipedia.org/?curid=18&next=evil',
    'https://user@en.wikipedia.org/?curid=18',
    'http://en.wikipedia.org/?curid=18',
  ])
    assert.equal(Wiki.safeLink(href), '');
  const stalled = (_, { signal }) =>
    new Promise((_, reject) => {
      if (signal.aborted) reject(Error('abort'));
      else signal.addEventListener('abort', () => reject(Error('abort')), { once: true });
    });
  await assert.rejects(Wiki.search('test', { fetcher: stalled, timeout: 10 }), { kind: 'timeout' });
  await assert.rejects(Wiki.search('test', { fetcher: async () => ({ ok: false, status: 429 }) }), {
    kind: 'busy',
  });
  const c = new AbortController();
  c.abort();
  await assert.rejects(Wiki.search('test', { fetcher: stalled, signal: c.signal }), {
    kind: 'cancelled',
  });
});
