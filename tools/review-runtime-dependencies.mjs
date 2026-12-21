// Reads public Maven coordinates/local jars. Networking is opt-in and only queries OSV.
import { createReadStream } from 'node:fs';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join, basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseResolved(text) {
  const rows = [];
  for (const raw of text.replace(/\x1b\[[0-9;]*m/g, '').split('\n')) {
    const line = raw.trim().split(/\s+--\s+/)[0];
    if (!line.includes(':jar:')) continue;
    const parts = line.split(':');
    if (![6, 7].includes(parts.length) || !parts.at(-1).startsWith('/')
        || !['compile', 'runtime'].includes(parts.at(-2))) throw Error('Expected absolute runtime Maven artifact: ' + line);
    const [group, artifact, type] = parts;
    const version = parts.at(-3), classifier = parts.length === 7 ? parts[3] : '';
    if (![group, artifact, version, classifier || 'none'].every(v => /^[a-zA-Z0-9_.-]+$/.test(v)) || type !== 'jar') throw Error('Malformed Maven coordinate');
    rows.push({ group, artifact, version, classifier, scope: parts.at(-2), file: parts.at(-1) });
  }
  if (!rows.length || rows.length > 128) throw Error('Expected 1-128 resolved runtime jars, not an empty/partial scan');
  if (new Set(rows.map(r => `${r.group}:${r.artifact}:${r.classifier}`)).size !== rows.length) throw Error('Duplicate runtime artifact');
  return rows;
}
export function queriesFor(rows) {
  return [...new Map(rows.map(r => [`${r.group}:${r.artifact}@${r.version}`,
    { package: { ecosystem: 'Maven', name: `${r.group}:${r.artifact}` }, version: r.version }])).values()];
}
export function checkOsv(body, queries) {
  if (!Array.isArray(body.results) || body.results.length !== queries.length) throw Error('Incomplete OSV response');
  return body.results.map((result, i) => {
    if (!result || typeof result !== 'object' || Array.isArray(result) || result.next_page_token || result.error || (result.vulns !== undefined && !Array.isArray(result.vulns))) throw Error('OSV response failed or needs pagination; assessment is incomplete');
    const ids = (result.vulns || []).map(v => {
      if (!v || typeof v.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(v.id)) throw Error('Invalid OSV identifier');
      return v.id;
    });
    return { ...queries[i], vulnerabilityIds: ids };
  });
}
async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
function xml(block, key) { return block.match(new RegExp(`<${key}>([\\s\\S]*?)</${key}>`))?.[1]?.trim(); }
async function licenses(pom, depth = 0) {
  if (depth > 5) return { declarations: [], limitation: 'POM parent depth exceeded' };
  let text;
  try { text = await readFile(pom, 'utf8'); } catch { return { declarations: [], limitation: 'POM unavailable' }; }
  const block = xml(text, 'licenses');
  if (block) return { declarations: [...block.matchAll(/<license>([\s\S]*?)<\/license>/g)].map(m => ({ name: xml(m[1], 'name'), url: xml(m[1], 'url') })), inherited: depth > 0 };
  const parent = xml(text, 'parent');
  if (parent) {
    const g = xml(parent, 'groupId'), a = xml(parent, 'artifactId'), v = xml(parent, 'version');
    if ([g, a, v].every(x => x && /^[a-zA-Z0-9_.-]+$/.test(x))) {
      const marker = '/repository/', index = pom.lastIndexOf(marker);
      if (index >= 0) return licenses(join(pom.slice(0, index + marker.length), g.replaceAll('.', '/'), a, v, `${a}-${v}.pom`), depth + 1);
    }
  }
  return { declarations: [], limitation: 'No resolved POM license declaration; review upstream terms' };
}
async function jsonFetch(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error('Advisory request HTTP ' + response.status);
  let bytes = 0; const chunks = [];
  for await (const chunk of response.body) { bytes += chunk.length; if (bytes > 4 * 1024 * 1024) throw Error('Advisory response too large'); chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function review(input, output, notices, query = false) {
  const rows = parseResolved(await readFile(input, 'utf8')), artifacts = [];
  await mkdir(notices, { recursive: true });
  for (const row of rows) {
    const { file, ...coordinate } = row;
    const embedded = execFileSync('unzip', ['-Z1', file], { maxBuffer: 16 * 1024 * 1024 }).toString().split('\n')
      .filter(entry => /(^|\/)(LICENSE[^/]*|NOTICE[^/]*|COPYING[^/]*)$/i.test(entry));
    const retained = [];
    for (const entry of embedded) {
      const bytes = execFileSync('unzip', ['-p', file, entry], { maxBuffer: 128 * 1024 });
      const name = `${row.group}_${row.artifact}_${row.version}_${row.classifier || 'code'}_${createHash('sha256').update(entry).digest('hex').slice(0, 10)}_${basename(entry).replaceAll(/[^A-Za-z0-9_.-]/g, '_')}`;
      const target = join(notices, name);
      try { await writeFile(target, bytes, { flag: 'wx' }); }
      catch (error) { if (error.code !== 'EEXIST' || !bytes.equals(await readFile(target))) throw error; }
      retained.push({ entry, file: name, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    artifacts.push({ ...coordinate, bytes: (await stat(file)).size, sha256: await hashFile(file),
      pomLicense: await licenses(join(dirname(file), `${row.artifact}-${row.version}.pom`)), embeddedNotices: retained });
  }
  const queries = queriesFor(rows);
  let advisory = { status: 'not-queried', queries };
  if (query) {
    const body = await jsonFetch('https://api.osv.dev/v1/querybatch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ queries }) });
    const results = checkOsv(body, queries), ids = [...new Set(results.flatMap(r => r.vulnerabilityIds))];
    if (ids.length > 50) throw Error('Too many advisory findings for this bounded review');
    const details = [];
    for (const id of ids) details.push(await jsonFetch('https://api.osv.dev/v1/vulns/' + id));
    advisory = { status: 'queried', checkedAt: new Date().toISOString(), endpoint: 'https://api.osv.dev/v1/querybatch', results, details };
  }
  const report = { schemaVersion: 1, generatedAt: new Date().toISOString(), runtimeJarCount: artifacts.length, uniquePackageVersions: queries.length,
    coverage: 'Resolved runtime jars only; classifier shares Maven coordinates. POM declarations/embedded notices are evidence, not legal clearance. Build plugins, test dependencies, JDK/OS, shaded dependencies and undisclosed vulnerabilities are not exhaustively assessed.', artifacts, advisory };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, output, notices, option] = process.argv.slice(2);
  if (!input || !output || !notices || (option && option !== '--query-osv')) throw Error('Usage: review-runtime-dependencies.mjs <Maven-list-with-paths> <new-report.json> <notices-dir> [--query-osv]');
  const r = await review(input, output, notices, option === '--query-osv');
  console.log(JSON.stringify({ runtimeJars: r.runtimeJarCount, packageVersions: r.uniquePackageVersions, advisoryStatus: r.advisory.status,
    findings: r.advisory.results?.filter(x => x.vulnerabilityIds.length).length ?? null }));
}
