import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root = new URL('../../../private/index-v1/', import.meta.url);
const local = (f) => new URL(f, import.meta.url);
const revision = 'dcc1cdf36c2985ed5c849d1f2265c5041ffcdfb9';
const sources = ['science-technology','for-kids','general','geography','world','newest','rated'];
const targets = new Set('sun mercury venus earth moon mars jupiter saturn uranus neptune pluto europa titan ceres io ganymede callisto triton phobos deimos charon eris'.split(' '));
const normalize = (s) => s.toLowerCase().trim().replace(/^the /, '').replace(/[^a-z0-9]+/g, ' ').trim();
const hash = (s) => createHash('sha256').update(s).digest('hex');
const files = {}, questions = new Map();
await mkdir(root, {recursive:true});
for (const source of sources) {
  const path = new URL(source, root);
  if (process.argv.includes('--fetch')) {
    const response = await fetch('https://raw.githubusercontent.com/uberspot/OpenTriviaQA/' +
      revision + '/categories/' + source, {redirect:'error', signal:AbortSignal.timeout(20000)});
    assert.ok(response.ok, source + ': ' + response.status);
    await writeFile(path, new Uint8Array(await response.arrayBuffer()), {flag:'wx', mode:0o600});
  }
  const bytes = await readFile(path);
  files[source] = hash(bytes);
  const blocks = bytes.toString().split(/^#Q\s+/m).slice(1);
  assert.ok(blocks.length);
  for (const [i, block] of blocks.entries()) {
    const [prompt, label] = block.split(/\r?\n/).map(s => s.trim());
    if (!prompt || !label?.startsWith('^')) continue;
    const answer = normalize(label.slice(1));
    if (!targets.has(answer) || questions.has(normalize(prompt))) continue;
    const id = source + ':' + (i+1);
    questions.set(normalize(prompt), {id, prompt, answer, digest:hash(prompt)});
  }
}
if (process.argv.includes('--list')) {
  for (const q of questions.values()) console.log(q.id, q.answer, q.prompt);
} else {
  const exclusions = JSON.parse(await readFile(local('exclusions.json')));
  const all = [...questions.values()];
  for (const key of Object.keys(exclusions)) assert.ok(all.some(q => q.id === key));
  const rows = all.filter(q => !Object.hasOwn(exclusions,q.id));
  rows.sort((a,b) => a.digest.localeCompare(b.digest));
  for (const answer of targets) {
    const group = rows.filter(q => q.answer === answer);
    group.forEach((q,i) => q.split = group.length > 1 && i%3 === 0 ? 'dev' : 'test');
  }
  const manifest = {revision, files, rows: rows.map(({id,digest,split,answer}) =>
    ({id,digest,split,labelHash:hash(answer)}))};
  if (process.argv.includes('--freeze'))
    await writeFile(local('manifest.json'), JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  else assert.deepEqual(manifest, JSON.parse(await readFile(local('manifest.json'))));
  await writeFile(new URL('rows.json', root), JSON.stringify(rows), {mode:0o600});
  console.log(rows.length, 'total;', rows.filter(q => q.split === 'dev').length, 'dev');
}
