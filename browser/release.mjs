// Local only. Never copy dist wholesale or overwrite an existing candidate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const version = '1.0.0-rc.10';
const outputs = ['Treydmark Trivia.html', 'site/game.js', 'site/index.html', 'site/style.css'];
const release = fileURLToPath(new URL('../private/releases/' + version, import.meta.url));
const dist = fileURLToPath(new URL('./dist', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function inventory(dir, hasManifest = false) {
  const expected = hasManifest ? [...outputs, 'manifest.json'] : outputs;
  for (const folder of ['', 'site/']) {
    const rows = await readdir(join(dir, folder), { withFileTypes: true });
    for (const row of rows) {
      const name = folder + row.name;
      assert.ok(name === 'site' ? row.isDirectory() : row.isFile() && expected.includes(name),
        'Unexpected entry: ' + name);
    }
  }
  return Promise.all(outputs.map(async path => {
    const data = await readFile(join(dir, path));
    return { path, bytes: data.length, gzipBytes: gzipSync(data).length, sha256: sha(data) };
  }));
}

const command = process.argv[2];
if (!['create', 'verify', 'check'].includes(command)) throw Error('Use create, verify or check');
const tmp = await mkdtemp(join(tmpdir(), 'trivia-release-'));
try {
  const first = join(tmp, 'first'), second = join(tmp, 'second');
  await build(first);
  await build(second);
  const files = await inventory(first);
  assert.deepEqual(await inventory(second), files);
  assert.deepEqual(await inventory(dist), files);
  const manifest = JSON.stringify({ version, files }, null, 2) + '\n';
  if (command === 'create') {
    await mkdir(join(release, '..'), { recursive: true });
    await mkdir(release, { mode: 0o700 });
    await mkdir(join(release, 'site'));
    for (const name of outputs)
      await writeFile(join(release, name), await readFile(join(first, name)), { flag: 'wx' });
    await writeFile(join(release, 'manifest.json'), manifest, { flag: 'wx' });
  }
  if (command !== 'check') {
    assert.deepEqual(await inventory(release, true), files);
    assert.equal(await readFile(join(release, 'manifest.json'), 'utf8'), manifest);
  }
  console.log(manifest, 'manifest SHA-256:', sha(manifest));
} finally {
  await rm(tmp, { recursive: true, force: true });
}
