import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

import { studyPaths, frozenStudies, frozenScripts } from '../studies.mjs';

const study = process.argv[2] ?? '--clarity';
const anchors = Object.hasOwn(frozenStudies, study);
const context = anchors || ['--context', '--subject', '--variety'].includes(study);
const { reports: root } = studyPaths(study);
const read = (name) => readFileSync(new URL(name, root), 'utf8');
const pages = JSON.parse(read('manifest.json'));
const hash = createHash('sha256').update(read('manifest.json')).digest('hex');
const ledger = new Map(
  read('editorial.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',')),
);
const levels = ['Easy', 'Medium', 'Hard'];
if (context) levels.push('Hard-first');
if (anchors) levels.push('Medium-first');
const reports = ['baseline', 'candidate'].map((edition) => {
  const report = JSON.parse(read(edition + '-holdout.json'));
  assert.equal(report.manifest, hash);
  assert.equal(report.edition, edition);
  if (anchors) {
    assert.equal(hash, frozenStudies[study].manifest);
    assert.deepEqual(report.sourceHashes, frozenScripts(study, edition));
  }
  assert.deepEqual(
    report.games.map((row) => [row.title, row.level]),
    pages.flatMap((p) => levels.map((l) => [p.title, l])),
  );
  for (const game of report.games) {
    assert.ok(['played', 'refused'].includes(game.status));
    assert.equal(game.count, game.status === 'played' ? 5 : 0);
    assert.equal(game.count, game.prompts.length);
    for (const p of game.prompts)
      assert.match(ledger.get(p.id), context ? /^(?:-|C|AS?T?C?)$/ : /^(?:-|A|C|AC)$/);
  }
  return report.games;
});
if (frozenStudies[study]?.baseline) {
  const controls = (games) =>
    games.filter((g) => !g.level.startsWith('Hard')).map((g) => g.prompts.map((p) => p.id));
  assert.deepEqual(controls(reports[1]), controls(reports[0]));
}
assert.equal(ledger.size, new Set(reports.flat(2).flatMap((g) => g.prompts.map((p) => p.id))).size);

function summarize(games) {
  const prompts = games.flatMap((g) => g.prompts.map((p) => ({ ...p, title: g.title })));
  const repeat = (field) =>
    prompts.length - new Set(prompts.map((p) => p.title + ':' + p[field])).size;
  const total = (k) => games.reduce((sum, g) => sum + g[k], 0);
  const flags = (code) => prompts.filter((p) => ledger.get(p.id).includes(code)).length;
  return [
    games.length,
    total('firstGame'),
    prompts.length / 5,
    prompts.length,
    flags('A'),
    flags('C'),
    ...(context ? [flags('S'), flags('T')] : []),
    repeat('passage'),
    repeat(context ? 'blank' : 'id'),
    repeat('answer'),
    ...[
      'near',
      'dense',
      'weak',
      'long',
      'exposed',
      'canonicalMiss',
      'extraAccepted',
      'signAccepted',
      'compactMiss',
      'isoMiss',
    ].map(total),
    ...(frozenStudies[study]?.crossLevel ? [total('crossLevelNear')] : []),
  ];
}
console.log(
  'group edition attempts first played clues A C ' +
    (context ? 'S T ' : '') +
    'passages prompts answers near dense weak long exposed canonicalMiss extraAccepted signAccepted compactMiss isoMiss' +
    (frozenStudies[study]?.crossLevel ? ' crossLevelNear' : ''),
);
for (const [label, filter] of [
  ['all', (g) => !g.level.endsWith('-first')],
  ...(context ? [['short', (g) => g.short && !g.level.endsWith('-first')]] : []),
  [
    'small',
    (g, i) =>
      !g.level.endsWith('-first') && pages[Math.floor(i / levels.length)].subject === 'short-place',
  ],
  ...levels.map((level) => [level, (g) => g.level === level]),
]) {
  for (const matched of [false, true]) {
    for (const [j, games] of reports.entries()) {
      const selected = games.filter(
        (g, i) => filter(g, i) && (!matched || reports.every((r) => r[i].count === 5)),
      );
      console.log(
        label + (matched ? '-matched' : ''),
        j ? 'candidate' : 'baseline',
        ...summarize(selected),
      );
    }
  }
}

if (process.argv.includes('--confirm')) {
  const patched = JSON.parse(read('patched-holdout.json'));
  assert.equal(patched.manifest, hash);
  assert.equal(patched.edition, 'patched');
  assert.deepEqual(
    patched.games,
    reports[1].map((game) => ({ ...game, exposed: 0 })),
  );
  console.log('Regression only: identical selection and measurements except exposed → 0.');
}

// Score the detector on the original prompts, not on surviving or repaired text.
function detectionStats(base, next, order) {
  const stats = Object.fromEntries(['TP', 'FP', 'FN', 'TN'].map((key) =>
    [key, { count: 0, available: 0, swapped: 0 }]));
  for (const [i, game] of next.entries()) {
    if (game.level !== order) continue;
    assert.deepEqual(game.detection.map((p) => p.id), base[i].prompts.map((p) => p.id));
    for (const [j, slot] of game.detection.entries()) {
      if (slot.reason !== null)
        assert.match(slot.reason, /^(unnamed-pair|possessive|actor|credit|prior-event|unnamed-subject|unnamed-work)$/);
      assert.equal(typeof slot.available, 'boolean');
      assert.equal(slot.swapped, slot.id !== game.prompts[j].id);
      if (!slot.reason) assert.equal(slot.swapped, false);
      const missing = ledger.get(slot.id).includes('S');
      const row = slot.reason ? (missing ? stats.TP : stats.FP) : (missing ? stats.FN : stats.TN);
      row.count++;
      row.available += Number(slot.available);
      row.swapped += Number(slot.swapped);
    }
  }
  const hits = stats.TP.count;
  const ratio = (other) => hits + other ? (hits / (hits + other)).toFixed(3) : 'n/a';
  console.log(order, stats, 'precision', ratio(stats.FP.count), 'recall', ratio(stats.FN.count));
}

if (['--clauses', '--relations', '--subjects', '--identities', '--replacements', '--actors', '--detection', '--antecedents'].includes(study)) {
  const [base, next] = reports;
  const misses = [];
  for (const [i, game] of next.entries()) {
    if ((base[i].firstGame && !game.firstGame) || base[i].count > game.count)
      misses.push(game.title + ' lost ' + game.level);
    for (const metric of ['near', 'crossLevelNear', 'reuse', 'exposed', 'canonicalMiss',
      'extraAccepted', 'signAccepted', 'compactMiss', 'isoMiss']) {
      if (game[metric] !== 0) misses.push(game.title + ' ' + game.level + ' ' + metric);
    }
  }
  for (const order of ['Hard', 'Hard-first']) {
    const count = (rows, code) => rows
      .filter((g, i) => g.level === order && base[i].count && next[i].count)
      .flatMap((g) => g.prompts)
      .filter((p) => ledger.get(p.id).includes(code)).length;
    if (['--detection', '--antecedents'].includes(study)) detectionStats(base, next, order);
    if (['--replacements', '--actors', '--detection', '--antecedents'].includes(study)) {
      for (const [label, from, to] of [['removed', base, next], ['added', next, base]]) {
        const changes = from.map((g, i) => ({
          ...g,
          prompts: g.prompts.filter((p) => !to[i].prompts.some((q) => q.id === p.id)),
        }));
        const size = changes.filter((g, i) => g.level === order && base[i].count && next[i].count)
          .reduce((n, g) => n + g.prompts.length, 0);
        console.log(order, label, size, 'A', count(changes, 'A'), 'S', count(changes, 'S'));
      }
    }
    if (!next.some((g, i) => g.level === order && base[i].count && g.count))
      misses.push(order + ' no pairs');
    if (count(next, 'S') && count(next, 'S') >= count(base, 'S')) misses.push(order + ' context');
    if (count(next, 'A') > count(base, 'A')) misses.push(order + ' ambiguity');
  }
  for (const order of ['sequential', 'Hard-first', 'Medium-first']) {
    const seen = new Set();
    for (const g of next) {
      if ((g.level.endsWith('-first') ? g.level : 'sequential') !== order) continue;
      for (const p of g.prompts) for (const field of ['passage', 'answer', 'blank']) {
        const key = [g.title, field, p[field]].join(':');
        if (seen.has(key)) misses.push(g.title + ' repeated ' + field);
        seen.add(key);
      }
    }
  }
  console.log('Study gate:', misses.length ? 'HOLD: ' + misses.join(', ') : 'PASS');
}
