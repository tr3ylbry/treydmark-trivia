import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('review-only proxy overwrites peer identity and leaves backend private', async () => {
  const text = await read('ops/nginx/cluelab.conf.example');
  for (const line of ['proxy_pass http://127.0.0.1:8815;', 'proxy_set_header Host 127.0.0.1:8815;',
    'proxy_set_header Forwarded "";', 'proxy_set_header X-Forwarded-Proto https;',
    'proxy_set_header X-Forwarded-Host cluelab.example.invalid;', 'proxy_set_header X-Forwarded-For $remote_addr;',
    'proxy_request_buffering off;', 'proxy_next_upstream off;', 'client_max_body_size 4k;']) assert.ok(text.includes(line), line);
  assert.ok(!text.includes('$proxy_add_x_forwarded_for'));
  assert.ok(!text.includes('root /'));
  const settings = JSON.parse(await read('ops/player-operations.production.example.json'));
  assert.equal(settings.publicOrigin, 'https://cluelab.example.invalid');
  assert.deepEqual(settings.trustedProxyAddresses, ['127.0.0.1']);
});

test('supervisor pins safe runtime, private storage and C2 transport settings', async () => {
  const text = await read('ops/systemd/cluelab.service.example');
  const config = JSON.parse(await read('data/test-fixtures/solar/before/game.json'));
  for (const line of ['Environment=CLUELAB_ASSISTANCE_ENABLED=false', 'User=cluelab', 'UMask=0077',
    'StateDirectoryMode=0700', 'Restart=on-failure', 'MemoryMax=3G', 'NoNewPrivileges=true',
    '-Duser.home=/var/lib/cluelab', 'main.GameServer release/game.json']) assert.ok(text.includes(line), line);
  assert.ok(!text.includes('/current'));
  assert.ok(!text.includes('WorkshopServer'));
  assert.equal(config.port, 8815);
  const source = await read('src/main/PlayerLimits.java');
  for (const match of text.matchAll(/-D((?:sun\.net\.httpserver|jdk\.httpserver)\.[^= ]+)=([^ ]+)/g)) {
    assert.ok(source.includes('"' + match[1] + '"'), 'Unknown transport property ' + match[1]);
  }
});

test('monitor remains private and logs are bounded without answer/address telemetry', async () => {
  const health = await read('ops/systemd/cluelab-health.service.example');
  assert.ok(health.includes('main.PlayerAdmin status release/game.json'));
  assert.ok(health.includes('ReadWritePaths=/var/lib/cluelab'));
  assert.ok(health.includes('OnFailure=cluelab-alert@%n.service'));
  const log = await read('ops/logrotate/cluelab.example');
  for (const term of ['maxsize 10M', 'rotate 7', 'create 0640']) assert.ok(log.includes(term));
  const proxy = await read('ops/nginx/cluelab.conf.example');
  const format = proxy.match(/log_format cluelab_minimal ([^;]+);/)[1];
  assert.ok(!/remote_addr|request_uri|request_body|http_cookie/.test(format));
});
