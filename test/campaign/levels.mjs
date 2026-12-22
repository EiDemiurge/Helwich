// The campaign without a browser: every level starts unwon, is won by its recorded line inside its own terms, and a
// chapter opens with exactly what its ladder says. The lines are made with the levels (tools/levels.mjs).
//   node test/campaign/levels.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sim } from '../../src/sim/load.mjs';
import { sure, unseen } from '../../src/campaign/fair.mjs';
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
  const asleep = s.walkers.filter((w) => !w.daimon).length;
  if (s.walkers.length) assert.equal(s.resets, asleep, `${name}: the panel counts ${s.resets} Sleepers, there are ${asleep}`);
  let light = null;
  SOL[i].path.forEach((c, k) => {
    assert.ok(!Sim.won(s), `${name}: won before its line ends`);
    assert.equal(Sim.blocked(s, c), null, `${name}: step ${k + 1} is not allowed`);
    const r = Sim.apply(s, c);
    light = r.events.find((e) => e.t === 'LIGHT');
    s = r.state;
  });
  if (!s.goal) assert.equal(light.now, 3, `${name}: a full bar is announced as ${light.now} thirds`);
  assert.ok(Sim.won(s), `${name}: its line does not win`);
});
// a win can be planned: before the Fluid boils (Match) every stone it plays is on screen at the start, and none hangs on
// which stone a Push happens to bring up
const worth = (s) => Math.max(0, ...Sim.zoneSeals(s, 4).map((c) => c.slots.length + (s.goal ? 0 : Sim.radiance(s, c, s.table).radiance))) + s.light - (s.goal ? 0 : 3 * Math.max(0, s.warmth)) + s.machine * 0.1 + (s.zone === 4 ? 1 : 0);
/** a winning line from s, or null: a beam of 400 is enough for these */
const line = (s) => {
  let layer = [{ s, p: [] }];
  for (let d = 0; d < 14 && layer.length; d++) {
    const next = new Map();
    for (const n of layer) for (const c of Sim.legal(n.s)) {
      const t = Sim.apply(n.s, c).state, p = [...n.p, c];
      if (Sim.won(t)) return p;
      if (t.phase !== 'over') next.set(JSON.stringify(t), { s: t, p, v: worth(t) });
    }
    layer = [...next.values()].sort((a, b) => b.v - a.v).slice(0, 400);
  }
  return null;
};
LEVELS.forEach((l, i) => {
  if (l.chapter === 'night') return;
  const s = Sim.make({ ...Sim.clone(l.state), only: learntBy(order[i]) }), name = `${l.chapter}, level ${i + 1}`;
  if (!Sim.learnt(s, 'match')) assert.deepEqual(unseen(s, SOL[i].path), [], `${name}: needs a stone that is not on screen`);
  assert.ok(sure(s, SOL[i].path, line), `${name}: hangs on the luck of a Push`);
});
// what the goals promise (campaign.js): a Seal counts in any colours and any way round, Heat counts once it is reached
const PLACE = { chain: [0, 1, 2], triad: [0, 2, 4], corona: [0, 1, 2, 3, 4, 5], hexalpha: [0, 1, 2, 3, 4, 5] };
for (const seal of new Set(LEVELS.map((l) => l.state.goal?.seal).filter(Boolean)))
  for (let turn = 0; turn < 6; turn++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    if ((seal === 'hexalpha') === (a === b)) continue;
    const e = Array(24).fill(-1);
    PLACE[seal].forEach((i) => (e[Sim.HEART[(i + turn) % 6]] = seal === 'hexalpha' && i % 2 ? b : a));
    assert.ok(Sim.won(Sim.make({ goal: { seal }, e })), `${seal} in colour ${a}, turned ${turn}: does not win`);
  }
{
  const hot = Sim.apply(Sim.make({ rules: Sim.NEWEST, goal: { machine: 9 }, machine: 7, zone: 0, front: 1, draw: [2, 3, 4, 5, 6, 7, 8] }), { type: 'burn', rot: 0 }).state;
  assert.equal(hot.machine, 8, 'the turn\'s cold takes one of the 9 back');
  assert.ok(Sim.won(hot), 'Heat that was reached counts');
}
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
