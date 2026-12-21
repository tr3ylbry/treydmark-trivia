// Research only. Never import the Wikipedia snapshots or this probe in the player.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { studyPaths } from '../studies.mjs';

const read = (url) => readFileSync(url, 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex');
const json = (root, path) => JSON.parse(read(new URL(path, root)));
const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const stop = new Set(words('the a an is it this these was were are in of on to for with from as at by and that had has during its or which their they his her'));
const terms = (s) => new Set(words(s).filter(t => !stop.has(t)));
const overlap = (keys, tokens) => keys.reduce((n, k) => n + Number(tokens.has(k)), 0);

const evaluation = studyPaths('--antecedents');
const targets = json(evaluation.reports, 'manifest.json');
const ids = new Set(targets.map(t => t.id));
const panels = ['original','clarity','confirm','context','subject','variety','anchors',
  'balance','history','referents','objects','specificity','clauses','relations','subjects',
  'identities','replacements','actors'];
const related = process.argv.includes('--related');
const sources = [];
const sentences = [];
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
function index(article, topicId) {
  assert.ok(!targets.some(t => t.id === article.id || t.title === article.title));
  let n = 0;
  for (const { segment } of segmenter.segment(article.extract.slice(0, 15000))) {
    const text = segment.trim();
    if (text.length < 45 || text.length > 360 || text.startsWith('==')) continue;
    sentences.push({ id: article.id, topicId, text, tokens: new Set(words(text)) });
    if (++n === 70) break;
  }
}
if (related) {
  const relatedPages = json(import.meta.url, 'related.json');
  for (const entry of relatedPages) {
    const raw = read(new URL('../../../private/index-v1/related-' + entry.id + '.json', import.meta.url));
    assert.equal(hash(raw), entry.sha256);
    const { pages, title } = JSON.parse(raw);
    assert.ok(targets.some(t => t.id === entry.id && t.title === title));
    assert.deepEqual(pages.map(({ extract, ...page }) => page), entry.pages);
    sources.push(entry.sha256);
    for (const page of pages) index(page, entry.id);
  }
} else {
  for (const panel of panels) {
    const { reports, privateRoot } = studyPaths('--' + panel);
    for (const page of json(reports, 'manifest.json')) {
      assert.ok(!ids.has(page.id));
      ids.add(page.id);
      if (page.disambig) continue;
      const raw = read(new URL('articles/' + page.file, privateRoot));
      assert.equal(hash(raw), page.sha256);
      const { article } = JSON.parse(raw);
      assert.equal(article.id, page.id);
      sources.push(page.sha256);
      index(article);
    }
  }
  assert.equal(ids.size, 342 + targets.length);
}

function search(title, section, prompt, heading) {
  const topicId = targets.find(t => t.title === title).id;
  const topic = [...terms(title)];
  const visible = [...new Set(words(prompt))];
  const keys = [...terms(section + ' ' + prompt)].filter(t => !topic.includes(t));
  let top, best = 0, ties = 0;
  for (const sentence of sentences) {
    if (related && sentence.topicId !== topicId) continue;
    const shared = overlap(keys, sentence.tokens);
    if (shared < 3 || overlap(visible, sentence.tokens) >= visible.length * 0.7) continue;
    const score = shared + 2 * overlap(topic, sentence.tokens);
    if (score === best) ties++;
    if (score > best) {
      top = sentence;
      best = score;
      ties = 1;
    }
  }
  if (ties !== 1) return {};
  const years = [...top.tokens].filter(t => /^[12]\d{3}$/.test(t) && !visible.includes(t));
  const guess = heading === 'Find a four-digit year' && years.length === 1 ? years[0] : null;
  return { top, guess };
}

const prompts = json(evaluation.privateRoot, 'candidate-holdout-prompts.json')
  .filter(p => !p.level.endsWith('-first'));
const frozen = json(evaluation.reports, 'candidate-holdout.json').games
  .filter(g => !g.level.endsWith('-first')).flatMap(g => g.prompts.map(p => p.id));
assert.deepEqual(prompts.map(p => p.id), frozen);
let retrieved = 0, present = 0, years = 0, guesses = 0, correct = 0;
const outcomes = [];
for (const { title, section, prompt, heading, answer, id } of prompts) {
  const target = targets.find(t => t.title === title);
  assert.equal(hash(target.id + ':' + [heading, section || '', prompt].join('|')).slice(0,16), id);
  const { top, guess } = search(title, section || '', prompt, heading);
  // Only scoring sees the key. Literal occurrence is not factual support.
  years += Number(heading === 'Find a four-digit year');
  if (top) {
    retrieved++;
    const needle = ' ' + words(answer).join(' ') + ' ';
    present += Number((' ' + words(top.text).join(' ') + ' ').includes(needle));
  }
  if (guess) {
    guesses++;
    correct += Number(guess === answer);
  }
  outcomes.push([id, top?.id, top && hash(top.text), guess, guess === answer]);
}
const report = {
  sourceHash: hash(JSON.stringify(sources)), pages: related ? new Set(sentences.map(s => s.id)).size : sources.length, sentences: sentences.length,
  questions: prompts.length, years, retrieved, present, guesses, correct,
  outcomesHash: hash(JSON.stringify(outcomes)),
};
const output = related ? 'custom-related.json' : 'custom.json';
console.log(report);
if (process.argv.includes('--freeze'))
  writeFileSync(new URL(output, import.meta.url), JSON.stringify(report, null, 2)+'\n', {flag:'wx'});
else assert.deepEqual(report, json(import.meta.url, output));
