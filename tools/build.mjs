// Builds dist/helwich.html: src/index.html with every `/* @include path */` (paths from src/) replaced by that file,
// every `/* @art NAME */ null` replaced by the drawings listed in art/art.json, and the fonts' url()s inlined as data
// URIs. One self-contained file that opens with a double-click; the films are copied next to it.
//   node tools/build.mjs            write dist/
//   import { build } ...            the page as a string (tools/serve.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src'), MIME = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const read = (p) => fs.readFileSync(p, 'utf8');

/** art.json: { NAME: { wrap?: [before, after], files: { key: file | { key: file } } } }. A file minus its wrap is the
 *  exact drawing the page inlines (the wrap makes the round 12 SVGs open on their own). */
function artLiteral(name) {
  const m = JSON.parse(read(path.join(ROOT, 'art/art.json')))[name];
  if (!m) throw new Error(`art/art.json has no ${name}`);
  const load = (f) => {
    if (typeof f !== 'string') return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, load(v)]));
    const t = read(path.join(ROOT, 'art', f)), [a, b] = m.wrap ?? ['', ''];
    if (!t.startsWith(a) || !t.endsWith(b)) throw new Error(`art/${f} lost the ${name} wrap`);
    return t.slice(a.length, t.length - b.length);
  };
  return JSON.stringify(load(m.files));
}

function include(rel) {
  const file = path.join(SRC, rel), ext = path.extname(file);
  let t = read(file);
  if (ext === '.md') return t.replace(/\n$/, ''); // the file's final newline is not part of the text
  if (ext === '.css') t = t.replace(/url\((?!data:|#|https?:)([^)]+)\)/g, (_, u) => `url(data:${MIME[path.extname(u)]};base64,${fs.readFileSync(path.join(path.dirname(file), u)).toString('base64')})`);
  if (ext === '.js') {
    t = t.replace(/\/\* @art (\w+) \*\/ null/g, (_, n) => artLiteral(n));
    if (/<\/script/i.test(t)) throw new Error(`${rel} holds "</script": it would end the page's script early`);
  }
  return t;
}

export function build() {
  return read(path.join(SRC, 'index.html')).replace(/\/\* @include (\S+) \*\//g, (_, rel) => include(rel));
}

export const FILMS = [1, 2, 3, 4].map((i) => `film${i}.mp4`);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(ROOT, 'dist'), html = build();
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'helwich.html'), html);
  fs.writeFileSync(path.join(out, 'index.html'), html); // the web page (GitHub Pages, itch.io)
  for (const f of FILMS) fs.copyFileSync(path.join(ROOT, 'films', f), path.join(out, f));
  console.log(`dist/helwich.html ${(html.length / 1048576).toFixed(2)} MB, films ${FILMS.join(' ')}`);
}
