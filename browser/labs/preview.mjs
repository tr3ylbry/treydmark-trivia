// Private, loopback-only Labs review. Nothing is copied into the studio's public folder.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { cp, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { labs, battlefield, historical } = JSON.parse(await readFile(join(root, 'private/stage7/paths.json')));
const release = join(root, 'private/releases/1.0.0-rc.1');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = await readFile(join(release, 'manifest.json'));
const hash = digest(manifest);
assert.equal(hash, 'a08aeee37d4492b0cd5e64a211d523083a2d84487b56210a18ebf746abc180bd');
const files = new Map();
for (const { path, sha256 } of JSON.parse(manifest).files) {
  if (!path.startsWith('site/')) continue;
  const bytes = await readFile(join(release, path));
  assert.equal(digest(bytes), sha256, path);
  files.set('/trivia/' + path.slice(5), { bytes, type: 'application/octet-stream' });
}
for (const [dir, name, sha] of [
  [battlefield, 'battlefield.webp', '3f13662fb15ff69c86c23a66206b0454e9799d4f6b7e9f3bc5cfd4a26eea609e'],
  [battlefield, 'battlefield-share.jpg', 'd67bd5b778fd38ac348ae8bd822ee0203326f1fdf8780c076b1f00ba5f215305'],
  [historical, 'trivia-recovered.webp', '75fee42eb12ece18c7c4890ae2ed4e2898c227f288fffde7b48f3c4d10900bb9'],
  [historical, 'trivia-share.jpg', '0a4999e0f86dc0950b135d8d84ff57c0773f10ed29b0d9bdd9537514ca3be625'],
  [join(root, 'private/stage7'), 'field-guide-mobile.png', '80008dd9f27850541534742e76a748c39d36c371f86c7cd7d186232e1ffb35ae'],
  [join(root, 'private/stage7'), 'field-guide.png', '7fef3ecf64dce2ad540744deb5a1a6f0f75e6cd8b3c30df55201852e4e1312b3'],
]) {
  const bytes = await readFile(join(dir, name));
  assert.equal(digest(bytes), sha, name);
  files.set('/media/' + name, { bytes, type: 'image/' + (name.endsWith('.jpg') ? 'jpeg' : name.split('.')[1]) });
}

const host = '127.0.0.1';
const port = Number(process.env.TRIVIA_LABS_PORT ?? 3277);
assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535, 'Invalid TRIVIA_LABS_PORT');
const origin = 'http://' + host + ':' + port;
const check = process.argv.includes('--check');
let enabled = true;
let corrupt = false;
const companion = createServer((req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.headers.host !== host + ':' + companion.address().port || req.method !== 'GET')
    return res.writeHead(404).end();
  if (req.url === '/status.json') {
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      mediaReady: true, triviaMediaReady: true, triviaManifest: enabled ? hash : 'not-current',
    }));
  }
  const entry = files.get(req.url);
  if (!entry) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': entry.type }).end(corrupt ? 'wrong bytes' : entry.bytes);
});
companion.listen(0, host);
await once(companion, 'listening');
const cwd = await mkdtemp(join(tmpdir(), 'trivia-labs-'));
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
  NEXT_TELEMETRY_DISABLED: '1', CLUELAB_ASSISTANCE_ENABLED: 'false',
  TREYDMARK_LABS_LOCAL_PORT: String(companion.address().port),
  NEXT_FONT_GOOGLE_MOCKED_RESPONSES: join(cwd, 'fonts.cjs'),
};
let child;
let stopping = false;
let closing;
function stop() {
  stopping = true;
  child?.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
function run(command, ...args) {
  if (stopping) throw Error('Review interrupted');
  child = spawn(join(cwd, 'node_modules/.bin', command), args, { cwd, env, stdio: 'inherit' });
  const processStarted = child;
  return once(child, 'exit').then(([code, signal]) => {
    child = undefined;
    if (closing === processStarted && (code === 143 || signal === 'SIGTERM')) return;
    if (code !== 0 && !stopping) throw Error(command + ' exited: ' + code);
  });
}
async function serve(mode, action) {
  const ready = mode === 'dev' ? '/labs' : '/';
  const running = run('next', mode, ...(mode === 'dev' ? ['--webpack'] : []),
    '--hostname', host, '--port', String(port));
  try {
    for (let i = 0; i < 120; i++) {
      await Promise.race([running, wait(250)]);
      if (stopping) return;
      if (!child) throw Error("Preview exited before it was ready");
      const response = await fetch(origin + ready, { signal: AbortSignal.timeout(30000) }).catch(() => null);
      if (!response) continue;
      await response.body.cancel();
      assert.equal(response.status, 200);
      console.log('Labs:', origin + '/labs');
      if (check) await Promise.race([action(running), running.then(() => { throw Error('Server exited during verification'); })]);
      else await action(running);
      return;
    }
    throw Error('Preview not ready');
  } finally {
    closing = child;
    child?.kill('SIGTERM');
    await running;
  }
}

try {
  for (const name of ['src', 'public', 'package.json', 'package-lock.json', 'postcss.config.mjs',
    'tsconfig.json', 'eslint.config.mjs']) {
    await cp(join(labs, name), join(cwd, name), { recursive: true });
  }
  await cp(join(labs, 'next.config.ts'), join(cwd, 'studio.config.ts'));
  await cp(new URL('next.config.ts', import.meta.url), join(cwd, 'next.config.ts'));
  await symlink(join(labs, 'node_modules'), join(cwd, 'node_modules'), 'dir');
  await cp(new URL('fonts.cjs', import.meta.url), join(cwd, 'fonts.cjs'));
  if (check) {
    const { verify, boundary } = await import('./verify.mjs');
    await run('eslint', 'src/app/labs');
    await run('next', 'build', '--webpack');
    await run('tsc', '--noEmit');
    await serve('start', () => boundary(origin, true));
    await serve('dev', async () => {
      await verify(origin, files);
      corrupt = true;
      assert.equal((await fetch(origin + '/labs/trivia/v1.0.0-rc.1/game.js')).status, 503);
      corrupt = false;
      enabled = false;
      await boundary(origin, false);
    });
  } else {
    await serve('dev', running => running);
  }
} finally {
  companion.close();
  companion.closeAllConnections();
  await rm(cwd, { recursive: true, force: true });
}
