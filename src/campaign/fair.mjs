// What a level owes its player: a win that can be planned from what is on screen, whatever stone a Push brings up.
// The level maker keeps to it (tools/levels.mjs) and the tests hold the levels to it (test/campaign/levels.mjs).
import { Sim } from '../sim/load.mjs';

const shown = (s) => [s.front, ...s.draw.slice(-2)];
/** the stones a winning line plays that the panel does not show at the start */
export function unseen(s, path) {
  const start = shown(s), out = [];
  for (const c of path) {
    if (['cycle', 'burn'].includes(c.type) && !start.includes(s.front)) out.push(s.front);
    s = Sim.apply(s, c).state;
  }
  return out;
}
/** Push takes one of the next two at random: the states after it that the player has to reckon with */
export function pushes(s) {
  const by = new Map();
  for (let i = 1; by.size < Math.min(2, s.draw.length) && i < 200; i++) {
    const t = Sim.apply({ ...s, rng: Math.imul(i, 2654435761) >>> 0 || 1 }, { type: 'pass' }).state;
    if (!by.has(t.front)) by.set(t.front, t);
  }
  return [...by.values()];
}
/** does the line win however its Pushes fall? find(s) gives a winning line from s, or null */
export function sure(s, path, find) {
  for (const c of path) {
    if (c.type === 'pass')
      return pushes(s).every((t) => { if (Sim.won(t)) return true; const p = find(t); return !!p && sure(t, p, find); });
    s = Sim.apply(s, c).state;
  }
  return true;
}
