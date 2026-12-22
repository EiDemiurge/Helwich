// The campaign in the built page: a new player wins every level in order by its recorded line, and only that opens the
// next. Also a lost level, Try again, and coming back later.
//   node test/campaign/play.mjs [page]      default dist/helwich.html
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const file = pathToFileURL(path.resolve(process.argv[2] ?? 'dist/helwich.html')).href, t0 = Date.now();
const SOL = JSON.parse(readFileSync(new URL('./solutions.json', import.meta.url), 'utf8')), errs = [];
const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' }), pg = await ctx.newPage();
pg.setDefaultTimeout(8000);
pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const open = async () => { await pg.goto(file); await pg.waitForFunction(() => globalThis.CAMPAIGN?.at != null && V); await pg.evaluate(() => { FAST = true; }); };
const at = () => pg.evaluate(() => CAMPAIGN.at), go = () => pg.click('#card .go');
const heading = () => pg.textContent('#card h3');
/** one command through the panel's own act(), answering the question in the ice */
const play = (cmd) => pg.evaluate(async (c) => {
  if (c.type === 'cycle' || c.type === 'burn') rot = c.rot;
  const p = act(c);
  if (c.type === 'freeze' && c.choice !== 'empty') {
    while (!document.getElementById('choice').className) await new Promise((r) => setTimeout(r, 2));
    document.getElementById(c.choice === 'keep' ? 'keep' : 'sac').click();
  }
  await p;
}, cmd);

await open();
assert.equal(await at(), 0);
await go();
// lost: turns run out, the same level comes back
await pg.evaluate(() => { S.dawn = S.turn; });
for (let r = 0; r < 6 && !(await pg.$('#card.on')); r++) await play({ type: 'cycle', rot: (SOL[0].path[0].rot + 3) % 6 });
assert.equal(await heading(), 'Not yet');
await go();
assert.equal(await at(), 0);

for (let i = 0; i < SOL.length; i++) {
  assert.equal(await at(), i);
  assert.equal(await pg.evaluate(() => S.turn), 1);
  assert.ok(await pg.evaluate(() => Object.keys(B).every((id) => B[id].hidden === !Sim.learnt(S, CMD[id]?.().type ?? id))), 'only learnt commands are shown');
  for (const c of SOL[i].path) await play(c);
  await pg.waitForSelector('#card.on');
  if (i === SOL.length - 1) break;
  const last = (await pg.textContent('#card .go')) === 'Next chapter';
  if (i === 4) { await open(); assert.equal(await at(), 5, 'a win is remembered'); continue; }
  await go();
  if (last) { assert.match(await pg.textContent('#card small'), /^Chapter/); await go(); }
}
assert.equal(await heading(), 'The dark holds off');
await go();
assert.equal(await pg.evaluate(() => scene.id), 'night');
assert.deepEqual(errs, []);
await browser.close();
console.log(`campaign: ${SOL.length} levels won in the page, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
