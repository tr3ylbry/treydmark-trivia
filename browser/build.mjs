import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { scripts } from './scripts.mjs';

const read = (file) => readFile(new URL('./src/' + file, import.meta.url), 'utf8');

// One source order for both builds. Classic script scope works from file://
// without a module loader, an origin or an installed dependency.
export async function build(directory) {
  const [template, css, ...parts] = await Promise.all(
    ['layout.html', 'style.css', ...scripts].map(read),
  );
  const js = parts.join('\n');
  const style = '<style>/*STYLE*/</style>';
  const script = '<script>/*SCRIPT*/</script>';
  if (template.split(style).length !== 2 || template.split(script).length !== 2)
    throw Error('Expected exactly one CSS and one script slot');
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw Error('Unexpected inline end tag');
  const standalone = template
    .replace(style, () => '<style>' + css + '</style>')
    .replace(script, () => '<script>' + js + '</script>');
  const site = template
    .replace(style, '<link rel="stylesheet" href="./style.css">')
    .replace(script, '<script src="./game.js"></script>');
  const web = join(directory, 'site');
  await mkdir(web, { recursive: true });
  await Promise.all([
    writeFile(join(directory, 'Treydmark Trivia.html'), standalone),
    writeFile(join(web, 'index.html'), site),
    writeFile(join(web, 'game.js'), js),
    writeFile(join(web, 'style.css'), css),
  ]);
}
if (import.meta.main) await build(fileURLToPath(new URL('./dist/', import.meta.url)));
