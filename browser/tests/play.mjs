import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

async function run(url) {
  const env = { ...process.env };
  delete env.TRIVIA_TEST_URL;
  if (url) env.TRIVIA_TEST_URL = url;
  const live = process.argv.includes('--live');
  let suites = ['browser.mjs', 'curated-browser.mjs', 'topic-browser.mjs', 'field-guide-browser.mjs'];
  if (process.argv.includes('--readiness')) suites = ['readiness.mjs'];
  if (live || process.argv.includes('--topic')) suites = ['topic-browser.mjs'];
  for (const suite of suites) {
    const test = spawn(process.execPath, [fileURLToPath(new URL(suite, import.meta.url)), ...(live ? ['--live'] : [])], {
      env,
      stdio: 'inherit',
    });
    const [code] = await once(test, 'exit');
    if (code !== 0) throw Error(suite + ' failed on ' + (url ? 'site' : 'standalone'));
  }
}

console.log('Standalone file');
await run();

// Model a Labs subdirectory, never serve the checkout or any private files.
const prefix = '/labs/trivia/v1.0.0-rc.10/';
const files = new Map();
for (const [name, mime] of [
  ['index.html', 'text/html'],
  ['game.js', 'text/javascript'],
  ['style.css', 'text/css'],
]) {
  files.set(prefix + name, {
    mime,
    body: await readFile(new URL('../dist/site/' + name, import.meta.url)),
  });
}
const server = createServer((req, res) => {
  const file = files.get(req.url);
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 
    'Content-Type': file.mime + '; charset=utf-8',
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src https://en.wikipedia.org; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  }).end(file.body);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  console.log('Nested static site');
  await run('http://127.0.0.1:' + server.address().port + prefix + 'index.html');
} finally {
  server.close();
  server.closeAllConnections();
}
