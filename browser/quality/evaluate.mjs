// Offline only. Inspect generated text separately from the aggregate report.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { studyPaths, frozenStudies, frozenScripts } from './studies.mjs';

const read = (url) => readFileSync(url, 'utf8');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const [edition, split, study] = process.argv.slice(2);
const anchors = Object.hasOwn(frozenStudies, study);
const context = anchors || ['--context', '--subject', '--variety'].includes(study);
const confirm = study === '--confirm';
const clarity = context || confirm || study === '--clarity';
assert.ok(!study || (clarity && split === 'holdout'));
const { reports, privateRoot: root } = studyPaths(study);
assert.ok(
  (['baseline', 'candidate'].includes(edition) || (confirm && edition === 'patched')) &&
    ['dev', 'holdout'].includes(split),
);
const code = new URL(
  edition === 'patched'
    ? '../../browser/src/'
    : clarity
      ? edition + '/'
      : edition === 'baseline'
        ? 'baseline/'
        : '../../browser/src/',
  root,
);
const scripts = ['engine.js', 'wiki.js', 'questions.js'].map((f) => read(new URL(f, code)));
if (anchors) assert.deepEqual(scripts.map(hash), frozenScripts(study, edition));
const { Wiki, Trivia, Questions } = vm.runInNewContext(
  scripts.join('\n') + '\n;({Wiki,Trivia,Questions})',
  { URL, Intl },
);
const manifest = read(new URL('manifest.json', reports));
const pin = frozenStudies[study]?.manifest ?? {
  '--variety': '8bc2d3d5ee6653efd6e019f7fa2ec9651a9d0796ccfbff811f04c9598944dda8',
  '--subject': 'bb82f391f431ee4bf1da61f0bd9f562fc5bff8a5c98d5cd8d8ecac6888f56763',
  '--context': '3985d4a81808f688a486bb7c4554ca97b11e755dac001dc2d5e8f1df5bc8fb42',
  '--confirm': '3bb89459d6e4a8b57f09be7277318237a2dfac93b0e242105c71c9d96bd2f7b6',
  '--clarity': 'ed78be87e410b7914ebdd483d53a6d437190d4127d024b9cd46e8e3c0d229845',
  '--original': '9cb385733c97d4b56f67b4f5e6783862d9a5583bdb543fc230568a338ae7baa6',
}[study ?? '--original'];
assert.equal(hash(manifest), pin);
const games = [],
  samples = [];
const meanWords = (s) => s.trim().split(/\s+/).length;
function similar(a, b) {
  const x = new Set(Wiki.words(a)),
    y = new Set(Wiki.words(b));
  return [...x].filter((t) => y.has(t)).length / new Set([...x, ...y]).size >= 0.75;
}
function inspect(q, s, title, record) {
  const [, prompt, hint, answer, aliases] = q;
  const key = Wiki.matching(answer);
  const terms = Wiki.words(title).filter(
    (w) => w.length >= 3 && !['the', 'and', 'for'].includes(w),
  );
  const flags = {
    ambiguous:
      /^(?:he|she|they|his|her|their|it|its|this|that|these|those)\b/i.test(s) ||
      /\b(?:and|or)\b/i.test(answer),
    exposed: [title, prompt, hint, q[7] || ''].some((t) =>
      (' ' + Wiki.matching(t) + ' ').includes(' ' + key + ' '),
    ),
    dense:
      meanWords(s) > 32 || s.length > 190 || /[();]/.test(s) || (s.match(/,/g) || []).length >= 4,
    long: answer.length > 24 || meanWords(answer) > 4,
    weak: !terms.some((t) => Wiki.words(prompt).includes(t)),
  };
  for (const [k, v] of Object.entries(flags)) record[k] += Number(v);
  record.chars += answer.length;
  record.max = Math.max(record.max, answer.length);
  const accept = (guess) => Trivia.correct(guess, aliases);
  record.canonicalMiss += Number(!accept(answer));
  record.extraAccepted += Number(accept(answer + ' or something else'));
  if (/^\d[\d,.]*$/.test(answer)) {
    record.signed++;
    record.signAccepted += Number(accept('-' + answer));
  }
  if (/^\d{1,3}(,\d{3})+$/.test(answer)) {
    record.grouped++;
    record.compactMiss += Number(!accept(answer.replaceAll(',', '')));
  }
  if (/^(?:\d{1,2} [A-Z][a-z]+|[A-Z][a-z]+ \d{1,2},) \d{4}$/.test(answer)) {
    const time = Date.parse(answer + ' UTC');
    if (Number.isFinite(time)) {
      record.dates++;
      record.isoMiss += Number(!accept(new Date(time).toISOString().slice(0, 10)));
    }
  }
  return Object.keys(flags).filter((k) => flags[k]);
}
for (const entry of JSON.parse(manifest).filter((e) => e.split === split)) {
  const text = read(new URL('articles/' + entry.file, root));
  assert.equal(hash(text), entry.sha256);
  const { article } = JSON.parse(text);
  const seen = new Set();
  const completed = [];
  const keys = new Map();
  function answerId(value) {
    const key = Trivia.normalize(value);
    if (!keys.has(key)) keys.set(key, keys.size);
    return keys.get(key);
  }
  const levels = ['Easy', 'Medium', 'Hard'];
  if (context) levels.push('Hard-first');
  if (anchors) levels.push('Medium-first');
  for (const level of levels) {
    const row = {
      title: article.title,
      level,
      status: 'refused',
      count: 0,
      ambiguous: 0,
      exposed: 0,
      dense: 0,
      long: 0,
      weak: 0,
      chars: 0,
      max: 0,
      near: 0,
      reuse: 0,
      canonicalMiss: 0,
      extraAccepted: 0,
      signed: 0,
      signAccepted: 0,
      grouped: 0,
      compactMiss: 0,
      dates: 0,
      isoMiss: 0,
    };
    games.push(row);
    const firstOnly = level.endsWith('-first');
    const audit = ['--detection', '--antecedents'].includes(study) && edition === 'candidate' && level.startsWith('Hard');
    const history = firstOnly ? [] : completed;
    const trace = [];
    const record = ({ heading, section, question, reason, available, swapped }) => {
      const visible = [heading, section || '', question].join('|');
      trace.push({ id: hash(entry.id + ':' + visible).slice(0, 16), reason, available, swapped });
    };
    const pack = Questions.generate(article, level.split('-')[0], history, audit ? record : undefined);
    if (audit) {
      assert.deepEqual(pack, Questions.generate(article, 'Hard', history));
      assert.equal(trace.length, pack ? 5 : 0);
      row.detection = trace;
    }
    if (frozenStudies[study]?.crossLevel) row.crossLevelNear = 0;
    if (context) row.short = !article.disambig && article.extract.length < 10000;
    if (clarity) {
      row.firstGame = Questions.validPack(firstOnly ? pack : Questions.generate(article, level));
      row.prompts = [];
    }
    if (!pack) continue;
    if (!Questions.validPack(pack)) {
      row.status = 'invalid';
      continue;
    }
    row.status = 'played';
    if (!firstOnly) completed.push(pack);
    assert.equal(pack.source.id, entry.id);
    assert.equal(pack.source.revision, entry.revision);
    assert.equal(pack.clues.length, 5);
    assert.equal(new Set(pack.clues.map((q) => Trivia.normalize(q[3]))).size, 5);
    const within = new Set();
    for (const [i, q] of pack.clues.entries()) {
      const sentence = pack.evidence[i][2];
      const parts = q[1].split('_____');
      assert.equal(parts.length, 2);
      assert.equal(parts.join(q[3]), sentence);
      assert.ok(
        article.extract
          .replace(/\[\d+(?:,\s*\d+)*\]/g, '')
          .replace(/\s+/g, ' ')
          .includes(sentence),
      );
      assert.equal(
        pack.evidence[i][3],
        entry.revision ? Wiki.revisionUrl(entry.revision) : Wiki.pageUrl(entry.id),
      );
      if (within.has(sentence)) row.status = 'duplicate';
      within.add(sentence);
      row.count++;
      for (let j = 0; j < i; j++)
        if (
          similar(sentence, pack.evidence[j][2]) ||
          Wiki.matching(q[1]) === Wiki.matching(pack.clues[j][1])
        )
          row.near++;
      const visible = context ? [q[0], q[7] || '', q[1]].join('|') : q[1];
      if (context && q[7]) {
        assert.equal(q[6], q[7]);
        assert.ok(
          article.extract
            .split('\n')
            .some((line) => line.match(/^(={2,6})\s*(.*?)\s*\1$/)?.[2].slice(0, 75) === q[7]),
        );
      }
      if (clarity) {
        row.prompts.push({
          id: hash(entry.id + ':' + visible).slice(0, 16),
          ...(context && { blank: hash(Wiki.matching(q[1])).slice(0, 16) }),
          passage: hash(Wiki.matching(sentence)).slice(0, 16),
          answer: answerId(q[3]),
        });
      }
      const flags = inspect(q, sentence, entry.title, row);
      samples.push({
        ...(clarity && { id: row.prompts[i].id }),
        title: entry.title,
        level,
        n: i + 1,
        ...(context && { heading: q[0], section: q[7] || '' }),
        prompt: q[1],
        hint: q[2],
        answer: q[3],
        flags,
      });
    }
    if (firstOnly) continue;
    for (const s of within) {
      if (frozenStudies[study]?.crossLevel) {
        for (const earlier of seen)
          if (!within.has(earlier) && similar(s, earlier)) row.crossLevelNear++;
      }
      if (seen.has(s)) row.reuse++;
      seen.add(s);
    }
  }
}
assert.equal(games.length, anchors ? (frozenStudies[study].pages ?? 16) * 5 : context ? 64 : clarity ? 48 : 33);
const report = {
  edition,
  split,
  manifest: pin,
  sourceHashes: scripts.map(hash),
  node: process.version,
  icu: process.versions.icu,
  games,
};
const prefix = edition + '-' + split;
writeFileSync(new URL(prefix + '-prompts.json', root), JSON.stringify(samples, null, 2) + '\n', {
  mode: 0o600,
});
writeFileSync(new URL(prefix + '.json', root), JSON.stringify(report, null, 2) + '\n');
console.log(prefix, hash(JSON.stringify(report)));
