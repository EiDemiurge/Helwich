// @ts-check
/* Helwich V2 backend, reference implementation.
   Written from 🕂 Helwich V2 - Backend Spec v7, §3 to §9, to prove that the text is complete.
   Not the build: no events, no previews, no comments for a maintainer. Run `node replay.mjs` next to it. */

const K = JSON.parse((await import('node:fs')).readFileSync(new URL('../helwich-v2.constants.json', import.meta.url), 'utf8'));

export const HEART = [3, 11, 10, 12, 20, 19];
const WALK = [[0, 1, 2, 4, 5], [0, 1, 2, 3], [1, 2, 3, 4, 5], [0, 3, 4, 5]];
const PATTERNS = [[0, 0, 2], [0, 1, 1], [0, 1, 2], [1, 1, 2], [0, 2, 2], [2, 2, 1]];
export const SHAPE = { opposite: [0, 3], chain: [0, 1, 2], triad: [0, 2, 4], corona: [0, 1, 2, 3, 4, 5], hexalpha: [0, 1, 2, 3, 4, 5], trivium: [0, 1, 2, 3, 4, 5] };
const FAMILY = { opposite: 'kindle', trivium: 'kindle', chain: 'vein', corona: 'vein', triad: 'gleam', hexalpha: 'gleam' };
const LEAD = 0, IRON = 1, COPPER = 2, GOLD = 3;

// ---- §5
function next(s) { let x = s.rng >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; s.rng = x; return x; }
const int = (s, n) => next(s) % n;
function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = next(s) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- §3
const cellAt = (zone, slot) => zone < 4 ? zone * 6 + slot : HEART[slot];
const isHeart = (cell) => HEART.includes(cell);
const adjacent = (a, b) => a !== b && (a === 4 || b === 4 || (a - b + 4) % 4 !== 2);

// ---- §7 heat, §7.2
function heat(s, d) { s.machine = Math.max(K.MACHINE_FLOOR, Math.min(K.MACHINE_CAP, s.machine + d)); }
const canAct = (s) => s.acts < K.FREE_ACTIONS || s.machine > 0;
function payAction(s) { if (s.acts >= K.FREE_ACTIONS) heat(s, -K.ACTION_COST); s.acts += 1; }
function ringTurn(s, ring, dir) {
  const c = [0, 1, 2, 3, 4, 5].map((i) => ring * 6 + i), to = (i) => (i + dir + 6) % 6;
  for (let i = 0; i < 6; i++) if (s.m[c[i]] >= 0 && !isHeart(c[i]) && isHeart(c[to(i)]) && s.m[c[to(i)]] >= 0) return false;
  const e = c.map((x) => s.e[x]), m = c.map((x) => s.m[x]);
  c.forEach((x, i) => { s.e[c[to(i)]] = e[i]; if (!isHeart(x)) s.m[x] = -1; });
  c.forEach((x, i) => { if (!isHeart(x) && m[i] >= 0) s.m[c[to(i)]] = m[i]; });
  return true;
}
function heartTurn(s, dir) {
  const e = HEART.map((x) => s.e[x]), m = HEART.map((x) => s.m[x]);
  for (let i = 0; i < 6; i++) { const t = HEART[(i + dir + 6) % 6]; s.e[t] = e[i]; if (s.open) s.m[t] = m[i]; }
}

// ---- §9.1
export function candidates(c) {
  const out = [], all = [0, 1, 2, 3, 4, 5], same = (sl) => c[sl[0]] >= 0 && sl.every((i) => c[i] === c[sl[0]]);
  if (same(all)) out.push({ seal: 'corona', slots: all });
  if (same([0, 2, 4]) && same([1, 3, 5]) && c[0] !== c[1]) out.push({ seal: 'hexalpha', slots: all });
  if (same([0, 3]) && same([1, 4]) && same([2, 5]) && c[0] !== c[1] && c[1] !== c[2] && c[0] !== c[2]) out.push({ seal: 'trivium', slots: all });
  for (let i = 0; i < 6; i++) { const sl = [i, (i + 1) % 6, (i + 2) % 6]; if (same(sl)) out.push({ seal: 'chain', slots: sl }); }
  for (let i = 0; i < 2; i++) { const sl = [i, i + 2, i + 4]; if (same(sl)) out.push({ seal: 'triad', slots: sl }); }
  for (let i = 0; i < 3; i++) { const sl = [i, i + 3]; if (same(sl)) out.push({ seal: 'opposite', slots: sl }); }
  return out;
}
// ---- §9.2
export function radiance(s, cand, table) {
  const [, , baseGlow, baseRefr] = K.SEALS.find((x) => x[0].toLowerCase() === cand.seal), cells = cand.slots.map((i) => HEART[i]);
  let glow = baseGlow + s.glow, refr = baseRefr + Math.max(0, -s.warmth) * K.DEEP_REFRACTION + (s.open ? 0 : K.SEALED_REFRACTION), mid = 0, high = 0, pairs = 0;
  for (const c of cells) {
    const m = s.m[c]; if (m < 0) continue; pairs++;
    const a = table[m][s.e[c]], k = cells.filter((x) => s.e[x] === s.e[c]).length;
    glow += K.PAIR_GLOW; if (m === LEAD) glow += K.LEAD_GLOW * a; if (m === IRON) refr += K.IRON_REFRACTION * a; if (m === COPPER) refr += a * Math.floor(k / K.COPPER_PER_HEXES);
    if (m === GOLD) { if (a === 1) mid++; if (a === 2) high++; }
  }
  const perfect = pairs === cells.length && HEART.every((x) => cells.includes(x) || (s.e[x] < 0 && s.m[x] < 0));
  if (perfect) refr += K.PERFECT_REFRACTION;
  return { glow, refr, pairs, perfect, radiance: Math.floor(glow * refr * 3 ** mid * 2 ** high / 2 ** mid) };
}
// ---- §9.3
export function bestSeal(s, table = s.table) {
  let best = null;
  for (const c of candidates(HEART.map((x) => s.e[x]))) { const r = radiance(s, c, table); if (!best || r.radiance > best.radiance) best = { ...c, ...r }; }
  return best;
}

// ---- §7.3
export function purgeOptions(s, ring) {
  const out = [], c = [0, 1, 2, 3, 4, 5].map((i) => s.e[ring * 6 + i]), cs = candidates(c);
  if (cs.some((x) => x.seal === 'trivium')) out.push({ cols: [0, 1, 2], pays: 6 });
  if (cs.some((x) => x.seal === 'hexalpha')) out.push({ cols: [c[0], c[1]].sort(), pays: 6 });
  for (let col = 0; col < 3; col++) {
    const pays = Math.max(0, ...cs.filter((x) => ['corona', 'chain', 'triad', 'opposite'].includes(x.seal) && c[x.slots[0]] === col).map((x) => x.slots.length));
    if (pays >= K.PURGE_MIN) out.push({ cols: [col], pays });
  }
  return out;
}
function work(s, n, each, hot) { if (hot) s.glow += n * (K.HOT_GLOW + Math.min(s.boils, K.HOT_GLOW_STEPS)); heat(s, n * each); }

// ---- §7.4
export function matchAt(s, stone, zone, rot) {
  const cells = SHAPE[stone.seal].map((j) => cellAt(zone, (j + rot) % 6));
  return { cells, cols: cells.every((c, j) => s.e[c] >= 0 && s.e[c] === stone.cols[j]), mets: cells.every((c, j) => s.m[c] >= 0 && s.m[c] === stone.metals[j]) };
}
// ---- §7.5
function fx(s, stone, burn) {
  const x = K[FAMILY[stone.seal].toUpperCase()][burn] * (SHAPE[stone.seal].length === 6 ? K.SIX_HEX_FX : 1);
  if (FAMILY[stone.seal] === 'kindle') heat(s, x);
  else if (FAMILY[stone.seal] === 'gleam') s.glow += x;
  else for (let n = 0; n < x; n++) {
    const free = [0, 1, 2, 3, 4, 5].filter((i) => s.m[cellAt(s.zone, i)] < 0); if (!free.length) return;
    const slot = free[int(s, free.length)], r = int(s, 8);
    s.m[cellAt(s.zone, slot)] = r < 3 ? LEAD : r < 5 ? IRON : r < 7 ? COPPER : GOLD;
  }
}
// ---- §7.6
const fitsAnywhere = (s, stone) => [0, 1, 2, 3].some((z) => [0, 1, 2, 3, 4, 5].some((r) => { const m = matchAt(s, stone, z, r); return m.cols || m.mets; }));
function boil(s, endsTurn) {
  s.boils += 1; const n = K.DRAFT[Math.min(s.boils, 4) - 1];
  const pile = [...s.draw, ...s.discard, ...(s.front ? [s.front] : [])]; shuffle(s, pile);
  s.draw = pile; s.discard = []; s.front = null;
  s.offers = pile.slice().reverse().slice(0, n);
  if (!s.offers.some((id) => fitsAnywhere(s, s.stones[id]))) s.glow = Math.floor(s.glow / 2);
  s.phase = 'pick'; s.pickEndsTurn = endsTurn;
}
// ---- §7.8 to §7.10
function instil(s, w, strips) {
  const cell = w.ring * 6 + WALK[w.ring][w.ptr];
  if (s.e[cell] >= 0 && s.e[cell] !== w.col) heat(s, K.CLASH_HEAT);
  s.e[cell] = w.col;
  if (strips && w.daimon && w.ring !== s.zone && s.m[cell] >= 0) { s.m[cell] = -1; heat(s, K.CLASH_HEAT); }
  const l = WALK[w.ring].length; w.ptr = (w.ptr + w.dir + l) % l;
}
function over(s, end) { s.end = end; s.phase = 'over'; }
function surface(s) { if (!s.draw.length) { s.draw = shuffle(s, s.discard); s.discard = []; } s.front = s.draw.pop() ?? null; }
function endTurn(s) {
  for (const w of s.walkers) if (w.daimon || s.turn % K.SLEEPER_EVERY === 0) instil(s, w, true);
  s.sinceFreeze += 1; heat(s, -(K.COLD_BASE + Math.floor(s.sinceFreeze / K.COLD_STEP)));
  const before = s.warmth;
  if (s.open) s.warmth += Math.max(-K.DRIFT_OPEN, Math.min(K.DRIFT_OPEN, s.machine - s.warmth));
  else s.warmth -= Math.max(1, Math.min(K.DRIFT_CLOSED, s.warmth - s.machine));
  if (before > 0 && s.warmth < K.STOP_BELOW) s.warmth = K.STOP_BELOW;
  s.acts = 0;
  if (s.warmth < K.STOP_BELOW) return over(s, 'stop');
  if (s.turn >= K.DAWN) return over(s, 'dawn');
  s.turn += 1; if (s.front === null) surface(s);
}
function freeze(s, choice) {
  if (choice === 'empty') heat(s, K.EMPTY_FREEZE_HEAT);
  else {
    const b = bestSeal(s), cells = b.slots.map((i) => HEART[i]);
    for (const c of cells) if (s.m[c] >= 0) s.revealed[s.m[c]][s.e[c]] = 1;
    if (choice === 'sacrifice') { s.light += b.radiance; heat(s, b.pairs * K.SACRIFICE_HEAT); }
    else { const id = s.nextId++; s.stones[id] = { id, seal: b.seal, cols: cells.map((c) => s.e[c]), metals: cells.map((c) => s.m[c]), cycled: 0 }; s.discard.push(id); }
    for (const c of cells) s.e[c] = s.m[c] = -1;
  }
  Object.assign(s, { resets: s.resets - 1, glow: 0, boils: 0, open: 0, warmth: K.WARMTH_START, sinceFreeze: 0, acts: 0 });
  if (s.resets === 0) return over(s, 'resets');
  const w = s.walkers.find((x) => !x.daimon); if (w) w.daimon = 1;
  for (const x of s.walkers) { x.ring = (x.ring + 1) % 4; x.ptr = int(s, WALK[x.ring].length); for (let i = 0; i < K.FREEZE_INSTILS; i++) instil(s, x, true); }
  if (s.turn >= K.DAWN) return over(s, 'dawn');
  s.turn += 1;
}

// ---- §7.1
export function newNight(seed) {
  const s = { v: 7, seed, rng: (Math.imul(seed, 2654435761) + 0x9e3779b9) >>> 0 || 1, phase: 'play', end: null, turn: 1, resets: K.RESETS, light: 0,
    e: Array(24).fill(-1), m: Array(24).fill(-1), zone: 0, machine: K.MACHINE_START, warmth: K.WARMTH_START, open: 0, acts: 0, sinceFreeze: 0, boils: 0, glow: 0,
    walkers: [], stones: {}, nextId: K.DECK_START + 1, draw: [], discard: [], front: null, offers: [], pickEndsTurn: 0, table: [], revealed: [0, 1, 2, 3].map(() => [0, 0, 0]) };
  for (let i = 0; i < 8; i++) next(s);
  for (let m = 0; m < 4; m++) s.table.push(shuffle(s, PATTERNS[int(s, 6)].slice()));
  K.STARTER.forEach(([seal, col, metal], i) => { const n = SHAPE[seal].length; s.stones[i + 1] = { id: i + 1, seal, cols: Array(n).fill(col), metals: Array(n).fill(metal), cycled: 0 }; s.draw.push(i + 1); });
  shuffle(s, s.draw);
  const cols = shuffle(s, [0, 1, 2, int(s, 3)]);
  for (let i = 0; i < 4; i++) { const ptr = int(s, WALK[i].length), dir = int(s, 2) ? 1 : -1; s.walkers.push({ ring: i, ptr, col: cols[i], dir, daimon: 0 }); }
  s.zone = int(s, 4);
  for (const w of s.walkers) instil(s, w, false);
  surface(s);
  return s;
}

// ---- §6
export const deckSize = (s) => s.draw.length + s.discard.length + (s.front ? 1 : 0);
export function legalCommands(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'pick') return s.offers.map((_, i) => ({ type: 'pick', i }));
  const out = [], act = canAct(s), heart = s.zone === 4, rots = [0, 1, 2, 3, 4, 5];
  if (act) for (let z = 0; z < 5; z++) if (adjacent(s.zone, z)) out.push({ type: 'move', to: z });
  for (const dir of [-1, 1]) if (heart ? (act || s.open) : (act && ringTurn(structuredClone(s), s.zone, dir))) out.push({ type: 'rotate', dir });
  if (act && heart && !s.open) out.push({ type: 'open' });
  if (act && !heart) for (const o of purgeOptions(s, s.zone)) out.push({ type: 'purge', cols: o.cols });
  if (!heart || s.open) { for (const rot of rots) out.push({ type: 'cycle', rot }); if (deckSize(s) > K.BURN_FLOOR) for (const rot of rots) out.push({ type: 'burn', rot }); }
  out.push({ type: 'pass' });
  if (heart && s.warmth <= K.FREEZE_AT) { if (bestSeal(s)) { out.push({ type: 'freeze', choice: 'sacrifice' }); if (deckSize(s) < K.DECK_CAP) out.push({ type: 'freeze', choice: 'keep' }); } else out.push({ type: 'freeze', choice: 'empty' }); }
  return out;
}
export function applyCommand(s0, cmd) {
  if (!legalCommands(s0).some((c) => JSON.stringify(c) === JSON.stringify(cmd))) throw new Error('ILLEGAL_COMMAND ' + JSON.stringify(cmd));
  const s = structuredClone(s0), stone = s.front ? s.stones[s.front] : null, hot = s.machine >= K.HOT_AT;
  switch (cmd.type) {
    case 'move': payAction(s); s.zone = cmd.to; break;
    case 'rotate': if (s.zone === 4) { heartTurn(s, cmd.dir); if (!s.open) payAction(s); } else { ringTurn(s, s.zone, cmd.dir); payAction(s); } break;
    case 'open': s.open = 1; payAction(s); break;
    case 'purge': {
      const o = purgeOptions(s, s.zone).find((x) => JSON.stringify(x.cols) === JSON.stringify(cmd.cols)); payAction(s);
      for (let i = 0; i < 6; i++) { const c = s.zone * 6 + i; if (o.cols.includes(s.e[c])) s.e[c] = -1; }
      work(s, o.pays, K.PURGE_HEAT, hot); boil(s, 0); break;
    }
    case 'cycle': {
      const m = matchAt(s, stone, s.zone, cmd.rot), hit = m.cols || m.mets; if (s.machine > 0) heat(s, -K.PLAY_COST);
      if (!hit) m.cells.forEach((c, j) => { s.e[c] = stone.cols[j]; });
      else {
        for (const c of m.cells) if (s.e[c] >= 0 && s.m[c] >= 0) s.revealed[s.m[c]][s.e[c]] = 1;
        for (const c of m.cells) { if (m.cols) s.e[c] = -1; if (m.mets) s.m[c] = -1; }
        if (m.cols && m.mets) s.m[m.cells[0]] = GOLD;
        work(s, m.cells.length * ((m.cols ? 1 : 0) + (m.mets ? 1 : 0)), K.DISSOLVE_HEAT, hot); fx(s, stone, 0);
      }
      stone.cycled += 1; s.discard.push(s.front); s.front = null;
      if (hit) boil(s, 1); else endTurn(s); break;
    }
    case 'burn': {
      if (s.machine > 0) heat(s, -K.PLAY_COST);
      SHAPE[stone.seal].forEach((j, k) => { if (stone.metals[k] >= 0) s.m[cellAt(s.zone, (j + cmd.rot) % 6)] = stone.metals[k]; });
      fx(s, stone, 1); s.front = null; endTurn(s); break;
    }
    case 'pass': s.discard.push(s.front); s.front = null; endTurn(s); break;
    case 'freeze': freeze(s, cmd.choice); break;
    case 'pick': { const id = s.offers[cmd.i]; s.draw.splice(s.draw.indexOf(id), 1); s.front = id; s.offers = []; s.phase = 'play'; const e = s.pickEndsTurn; s.pickEndsTurn = 0; if (e) endTurn(s); break; }
  }
  return s;
}
