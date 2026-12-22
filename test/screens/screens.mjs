// Screenshots of the built page, view by view, pixel for pixel.
//   node test/screens/screens.mjs [page] [reference]     defaults: dist/helwich.html, the tag's page in test-output/round-12/
// Time is virtual (vclock.js: timers, frames, performance.now and Date move only when a view says so) and Math.random is
// seeded, so two pages draw the same frame. The reference loads its fonts from Google, the build has them inlined.
// - Tutorial and scene views: against the round 12 original (tag `round-12`).
// - Night views (`self`): the night is drawn by the rules' dusk (Sim.newNight) on a fixed seed (HELWICH_SEED) under the
//   newest rules set, so round 12 can't draw it. The build is shot twice (the same pixels: deterministic) and its body
//   DOM must hash as in baseline.json; `UPDATE=1` writes the hashes anew after a deliberate change.
// A view passes when the two pages have the same body DOM and the same pixels. Chromium's rasteriser now and then
// anti-aliases a few glyph edges differently between two runs of the same page, so a view that differs in pixels
// only is shot again, up to 3 times. Shots: test-output/screens/<view>-{page,ref}.png
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'test-output/screens');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), PAGE = path.resolve(args[0] ?? path.join(ROOT, 'dist/helwich.html'));
let REF = args[1] && path.resolve(args[1]);
if (!REF) {
  const dir = path.join(ROOT, 'test-output/round-12'); REF = path.join(dir, 'helwich-demo-round12.html');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(REF, execFileSync('git', ['-C', ROOT, 'show', 'round-12:round12/helwich-demo-round12.html'], { maxBuffer: 1 << 26 }));
  for (const f of fs.readdirSync(path.join(ROOT, 'films'))) fs.copyFileSync(path.join(ROOT, 'films', f), path.join(dir, f));
}
fs.mkdirSync(OUT, { recursive: true });
const BASE = path.join(ROOT, 'test/screens/baseline.json'), HASH = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
const NIGHT_SEED = 20261219;
const SEED = `globalThis.HELWICH_SEED = ${NIGHT_SEED}; (() => { let x = 20261219; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; })();`;
const CLOCK = fs.readFileSync(path.join(ROOT, 'test/screens/vclock.js'), 'utf8');

const nextN = (n) => async (pg, run) => { for (let i = 0; i < n; i++) { await pg.click('#tnext'); await run(2600); } };
const scene = (id) => async (pg, run) => { await pg.evaluate((v) => { const s = document.getElementById('nsel'); s.value = v; s.onchange({ target: { value: v } }); }, id); await run(4000); };
const night = (more) => async (pg, run) => { await run(3000); await more(pg, run); };
const VIEWS = [
  { name: 'tutorial-start', go: (pg, run) => run(4000) },
  { name: 'tutorial-subtitles', go: async (pg, run) => { await run(3000); await pg.click('#tsub'); await run(1500); } },
  { name: 'tutorial-step3', go: nextN(3) },
  { name: 'tutorial-step8', go: nextN(8) },
  { name: 'tutorial-step20', go: nextN(20) },
  { name: 'tutorial-step40', go: nextN(40) },
  ...['lapis', 'golem', 'ring', 'mill', 'freeze'].map((id) => ({ name: 'scene-' + id, go: scene(id) })),
  { name: 'night', hash: '#night', self: 1, go: (pg, run) => run(4000) },
  { name: 'night-moves', hash: '#night', self: 1, go: night(async (pg, run) => { for (const c of [{ type: 'rotate', dir: 1 }, { type: 'move', to: 4 }, { type: 'pass' }]) { await pg.evaluate((c) => { if (!Sim.blocked(S, c)) act(c); }, c); await run(3500); } }) },
  { name: 'night-grimoire', hash: '#night', self: 1, go: night(async (pg, run) => { await pg.click('#i-book'); await run(1200); }) },
  { name: 'night-menu', hash: '#night', self: 1, go: night(async (pg, run) => { await pg.click('#i-menu'); await run(1200); }) },
  { name: 'night-hints-off', hash: '#night', self: 1, go: night(async (pg, run) => { await pg.click('#i-hint'); await run(1500); }) },
].filter((v) => !process.env.ONLY || process.env.ONLY.split(',').includes(v.name));

const browser = await chromium.launch();
async function shoot(file, v) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript(SEED); await pg.addInitScript(CLOCK);
  // films would end in real time: they "play" without running, so only the page's own (virtual) 9.5 s timer ends them
  await pg.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
  await pg.goto(pathToFileURL(file).href + (v.hash ?? ''), { waitUntil: 'load' });
  await pg.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))); await document.fonts.ready; });
  // the full-screen button came after round 12: out of the picture, so the rest still compares
  await pg.evaluate(() => document.getElementById('i-full')?.remove());
  const run = (ms) => pg.evaluate((ms) => __advance(ms), ms);
  await run(500); await v.go(pg, run);
  if (await pg.evaluate(() => !document.getElementById('film').hidden)) { await pg.evaluate(() => document.getElementById('film').click()); await run(600); }
  // SVG text laid out before a web font arrived can keep the fallback's metrics: lay the page out once more
  await pg.evaluate(async () => { await document.fonts.ready; const r = document.documentElement, was = r.getAttribute('style'); r.style.display = 'none'; void r.offsetHeight; if (was === null) r.removeAttribute('style'); else r.setAttribute('style', was); void r.offsetHeight; });
  await pg.waitForTimeout(600);
  const dom = await pg.evaluate(() => { const b = document.body.cloneNode(true); b.querySelectorAll('script,style,link').forEach((n) => n.remove()); return b.outerHTML; });
  const png = await pg.screenshot({ animations: 'disabled', caret: 'hide' });
  await ctx.close(); return { png, errs, dom };
}
const cmp = await browser.newPage();
async function diff(a, b) {
  if (a.equals(b)) return null;
  return cmp.evaluate(async ([x, y]) => {
    const px = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const p = await px(x), q = await px(y); let n = 0, max = 0;
    for (let k = 0; k < p.length; k += 4) { const d = Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])); if (d) { n++; max = Math.max(max, d); } }
    return n ? { n, max } : null;
  }, [a.toString('base64'), b.toString('base64')]);
}
const t0 = Date.now(), bad = [], retried = [];
for (const v of VIEWS) {
  let why = null;
  for (let tries = 1; tries <= 3; tries++) {
    const [a, b] = await Promise.all([shoot(PAGE, v), shoot(v.self ? PAGE : REF, v)]);
    fs.writeFileSync(path.join(OUT, v.name + '-page.png'), a.png); fs.writeFileSync(path.join(OUT, v.name + '-ref.png'), b.png);
    const d = await diff(a.png, b.png), h = v.self && createHash('sha256').update(a.dom).digest('hex').slice(0, 16);
    if (v.self && process.env.UPDATE) HASH[v.name] = h;
    why = a.errs.length ? 'page errors: ' + a.errs.slice(0, 2).join(' | ') : a.dom !== b.dom ? 'DOM differs' + (v.self ? ' between two runs' : '')
      : v.self && HASH[v.name] !== h ? `DOM hash ${h}, baseline ${HASH[v.name] ?? 'none'} (UPDATE=1 after a deliberate change)` : d ? `${d.n} px differ (max ${d.max}/255)` : null;
    if (!why) { if (tries > 1) retried.push(v.name); break; }
    if (a.dom !== b.dom && process.env.VERBOSE) { let k = 0; while (a.dom[k] === b.dom[k]) k++; console.log('  DOM:', JSON.stringify(a.dom.slice(k - 200, k + 100)), 'vs', JSON.stringify(b.dom.slice(k - 20, k + 100))); }
    if (a.errs.length || a.dom !== b.dom || why.startsWith('DOM hash')) break;
  }
  if (why) bad.push(`${v.name}: ${why}`);
  if (process.env.VERBOSE) console.log(v.name.padEnd(20), why ?? 'equal');
}
await browser.close();
if (process.env.UPDATE) fs.writeFileSync(BASE, JSON.stringify(HASH, null, 1) + '\n');
console.log(`screens: ${VIEWS.length - bad.length}/${VIEWS.length} views equal (${VIEWS.filter((v) => !v.self).length} to round-12, ${VIEWS.filter((v) => v.self).length} night views on seed ${NIGHT_SEED} to baseline)${retried.length ? ` (shot again: ${retried.join(', ')})` : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s` + (bad.length ? '\n  ' + bad.join('\n  ') + `\n  shots in ${path.relative(ROOT, OUT)}` : ''));
process.exit(bad.length ? 1 : 0);
