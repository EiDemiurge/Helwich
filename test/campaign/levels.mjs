// The campaign without a browser: every level starts unwon, is won by its recorded line inside its own terms, and a
// chapter opens with exactly what its ladder says. The lines are made with the levels (tools/levels.mjs).
//   node test/campaign/levels.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sim } from '../../src/sim/load.mjs';
import { CHAPTERS, learntBy, loadLevels } from '../../src/campaign/load.mjs';

const LEVELS = loadLevels(), SOL = JSON.parse(readFileSync(new URL('./solutions.json', import.meta.url), 'utf8'));
assert.equal(LEVELS.length, SOL.length);
const order = LEVELS.map((l) => CHAPTERS.findIndex((c) => c.id === l.chapter));
assert.deepEqual(order, [...order].sort((a, b) => a - b), 'levels stand in their chapters\' order');
for (const [i, c] of CHAPTERS.entries()) {
  assert.ok(order.filter((x) => x === i).length >= 2, `${c.id}: a chapter asks for two wins at least`);
  assert.ok(c.adds.length <= 1, `${c.id}: one new thing a chapter`);
}
LEVELS.forEach((l, i) => {
  const name = `${l.chapter}, level ${i + 1}`;
  let s = Sim.make({ ...Sim.clone(l.state), only: learntBy(order[i]) });
  assert.ok(!Sim.won(s), `${name}: won before it starts`);
  if (l.show) assert.ok(Sim.legal(s).some((c) => c.type === l.show.type), `${name}: its demonstration is not allowed`);
  SOL[i].path.forEach((c, k) => {
    assert.ok(!Sim.won(s), `${name}: won before its line ends`);
    assert.equal(Sim.blocked(s, c), null, `${name}: step ${k + 1} is not allowed`);
    s = Sim.apply(s, c).state;
  });
  assert.ok(Sim.won(s), `${name}: its line does not win`);
});
// nobody gets stuck: while a level runs there is always something to do
let word = 7;
const int = (n) => { word ^= word << 13; word >>>= 0; word ^= word >>> 17; word ^= word << 5; word >>>= 0; return word % n; };
LEVELS.forEach((l, i) => {
  for (let k = 0; k < 20; k++) {
    let s = Sim.make({ ...Sim.clone(l.state), only: learntBy(order[i]) });
    while (s.phase !== 'over') {
      const c = Sim.legal(s);
      assert.ok(c.length, `${l.chapter}, level ${i + 1}: no command left on turn ${s.turn}`);
      s = Sim.apply(s, c[int(c.length)]).state;
    }
  }
});
console.log(`campaign: ok, ${LEVELS.length} levels in ${CHAPTERS.length} chapters`);
