// The campaign in the built page: a new player wins every level in order by its recorded line, by keyboard, and only that opens the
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
/** one command by the keyboard alone, as its keycaps say, and wait for the board to rest */
const ARROW = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], KEY = { cycle: 'w', burn: 'b', pass: 's', open: 'o', purge: 'p', freeze: 'c' };
const rest = () => pg.waitForFunction(() => !busy || document.querySelector('#card.on'));
const play = async (c) => {
  const [rot, zone, best] = await pg.evaluate(() => [globalThis.eval('rot'), S.zone, JSON.stringify(bestPurge())]);
  if (c.type === 'purge' && JSON.stringify(c.cols) !== best) { await pg.evaluate((x) => act(x), c); return rest(); } // P takes the dearest
  if (c.rot !== undefined) for (let k = (c.rot - rot + 6) % 6; k; k--) await pg.keyboard.press('e');
  await pg.keyboard.press(c.type === 'move' ? ARROW[c.to === 4 ? (zone + 2) % 4 : c.to] : c.type === 'rotate' ? (c.dir > 0 ? 'd' : 'a') : c.type === 'pick' ? String(c.i + 1) : KEY[c.type]);
  if (c.type === 'freeze' && c.choice !== 'empty') { await pg.waitForSelector('#choice.on'); await pg.keyboard.press(c.choice === 'keep' ? '2' : '1'); }
  await rest();
};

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
  // the goal's drawing is one Seal of many: it must not look like a colour the player has to use
  const goal = await pg.evaluate(() => (S.goal?.seal ?? S.goal?.kept) && { art: document.querySelector('#lgoal svg').innerHTML, text: document.getElementById('lgoal').textContent });
  if (goal) { assert.ok(!goal.art.includes('url('), `level ${i + 1}: its goal is drawn in a stone's colour`); assert.match(goal.text, /any (two )?colour/); }
  for (const c of SOL[i].path) await play(c);
  assert.ok(await pg.evaluate(() => Sim.won(S)), `level ${i + 1} (${SOL[i].path.map((c) => c.type)}): not won by keyboard`);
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
// one word for one thing: the names of older versions stay out of what the player reads
await pg.click('#i-book');
const read = await pg.evaluate(() => [document.getElementById('book').innerText, ...CHAPTERS.map((c) => c.text)].join(' '));
assert.equal(/lapis|dissolv|\bheart\b|\bdeck\b/i.exec(read)?.[0], undefined, 'an old word');
await pg.keyboard.press('Escape');
assert.deepEqual(errs, []);
await browser.close();
console.log(`campaign: ${SOL.length} levels won in the page, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
