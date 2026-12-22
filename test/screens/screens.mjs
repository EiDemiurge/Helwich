// Screenshots of the built page, view by view.
//   node test/screens/screens.mjs [page]     default dist/helwich.html; ONLY=night,map for some views
// Time is virtual (vclock.js: timers, frames, performance.now and Date move only when a view says so), Math.random and
// the night's seed (HELWICH_SEED) are fixed, so a view is the same every time: each is shot twice and must have the same
// body DOM and the same pixels, and the DOM must hash as in baseline.json; `UPDATE=1` writes the hashes anew after a
// deliberate change. Chromium's rasteriser now and then anti-aliases a few glyph edges differently between two runs, so
// a view that differs in pixels only is shot again, up to 3 times. Shots: test-output/screens/<view>.png
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'test-output/screens');
const PAGE = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist/helwich.html'));
fs.mkdirSync(OUT, { recursive: true });
const BASE = path.join(ROOT, 'test/screens/baseline.json'), HASH = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
const NIGHT_SEED = 20261219;
const SEED = `globalThis.HELWICH_SEED = ${NIGHT_SEED}; (() => { let x = 20261219; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; })();`;
const CLOCK = fs.readFileSync(path.join(ROOT, 'test/screens/vclock.js'), 'utf8');

const night = (more) => async (pg, run) => { await run(3000); await more(pg, run); };
/** the page of a player who has won n levels: its card, or the board behind it */
const begun = async (pg, run) => { await run(3000); if (await pg.$('#card.on')) await pg.click('#card .go'); await run(4000); };
const VIEWS = [
  { name: 'chapter', won: 0, go: (pg, run) => run(4000) },
  { name: 'spill', won: 0, go: begun },
  { name: 'freeze', won: 13, go: begun },
  { name: 'match', won: 19, go: begun },
  { name: 'daimons', won: 33, go: begun },
  { name: 'freeze-tall', won: 13, size: { width: 430, height: 900 }, go: begun },
  { name: 'levels', won: 14, go: async (pg, run) => { await begun(pg, run); await pg.click('#lmap'); await run(1200); } },
  { name: 'night', hash: '#night', go: (pg, run) => run(4000) },
  { name: 'night-moves', hash: '#night', go: night(async (pg, run) => { for (const c of [{ type: 'rotate', dir: 1 }, { type: 'move', to: 4 }, { type: 'pass' }]) { await pg.evaluate((c) => { if (!Sim.blocked(S, c)) act(c); }, c); await run(3500); } }) },
  { name: 'night-grimoire', hash: '#night', go: night(async (pg, run) => { await pg.click('#i-book'); await run(1200); }) },
  { name: 'night-menu', hash: '#night', go: night(async (pg, run) => { await pg.click('#i-menu'); await run(1200); }) },
  { name: 'night-hints-off', hash: '#night', go: night(async (pg, run) => { await pg.click('#i-hint'); await run(1500); }) },
].filter((v) => !process.env.ONLY || process.env.ONLY.split(',').includes(v.name));

const browser = await chromium.launch();
async function shoot(file, v) {
  const ctx = await browser.newContext({ viewport: v.size ?? { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript(SEED); await pg.addInitScript(CLOCK);
  await pg.addInitScript((n) => localStorage.setItem('helwich-won', n), v.won ?? 0);
  // films would end in real time: they "play" without running, so only the page's own (virtual) 9.5 s timer ends them
  await pg.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
  await pg.goto(pathToFileURL(file).href + (v.hash ?? ''), { waitUntil: 'load' });
  await pg.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))); await document.fonts.ready; });
  const run = (ms) => pg.evaluate((ms) => __advance(ms), ms);
  await run(500); await v.go(pg, run);
  if (await pg.evaluate(() => !document.getElementById('film').hidden)) { await pg.evaluate(() => document.getElementById('film').click()); await run(600); }
  // SVG text laid out before a web font arrived can keep the fallback's metrics: lay the page out once more
  await pg.evaluate(async () => { await document.fonts.ready; const r = document.documentElement, was = r.getAttribute('style'); r.style.display = 'none'; void r.offsetHeight; if (was === null) r.removeAttribute('style'); else r.setAttribute('style', was); void r.offsetHeight; });
  await pg.waitForTimeout(600);
  // class names sorted: the refit (a real frame) and the level's start may come in either order
  const dom = await pg.evaluate(() => { const b = document.body.cloneNode(true); b.querySelectorAll('script,style,link').forEach((n) => n.remove()); b.querySelectorAll('[class]').forEach((n) => n.setAttribute('class', [...n.classList].sort().join(' '))); return b.outerHTML; });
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
    const [a, b] = await Promise.all([shoot(PAGE, v), shoot(PAGE, v)]);
    fs.writeFileSync(path.join(OUT, v.name + '.png'), a.png);
    const d = await diff(a.png, b.png), h = createHash('sha256').update(a.dom).digest('hex').slice(0, 16);
    if (process.env.UPDATE) HASH[v.name] = h;
    why = a.errs.length ? 'page errors: ' + a.errs.slice(0, 2).join(' | ') : a.dom !== b.dom ? 'DOM differs between two runs'
      : HASH[v.name] !== h ? `DOM hash ${h}, baseline ${HASH[v.name] ?? 'none'} (UPDATE=1 after a deliberate change)` : d ? `${d.n} px differ (max ${d.max}/255)` : null;
    if (!why) { if (tries > 1) retried.push(v.name); break; }
    if (a.dom !== b.dom && process.env.VERBOSE) { let k = 0; while (a.dom[k] === b.dom[k]) k++; console.log('  DOM:', JSON.stringify(a.dom.slice(k - 200, k + 100)), 'vs', JSON.stringify(b.dom.slice(k - 20, k + 100))); }
    if (a.errs.length || a.dom !== b.dom || why.startsWith('DOM hash')) break;
  }
  if (why) bad.push(`${v.name}: ${why}`);
  if (process.env.VERBOSE) console.log(v.name.padEnd(20), why ?? 'equal');
}
await browser.close();
if (process.env.UPDATE) fs.writeFileSync(BASE, JSON.stringify(HASH, null, 1) + '\n');
console.log(`screens: ${VIEWS.length - bad.length}/${VIEWS.length} views as in the baseline, twice the same${retried.length ? ` (shot again: ${retried.join(', ')})` : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s` + (bad.length ? '\n  ' + bad.join('\n  ') + `\n  shots in ${path.relative(ROOT, OUT)}` : ''));
process.exit(bad.length ? 1 : 0);
