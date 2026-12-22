// The rules (the Sim engine): the only copy. A plain script that defines the global `Sim`.
// The page build pastes it first into the main script; Node loads it with src/sim/load.mjs.
/* ============ MOCK BACKEND (throw-away) ============
   Rules of Helwich V2, after Backend Spec v7 / reference.mjs. Same commands, a subset of the events and previews.
   The panel only talks to it through Sim.apply / Sim.preview / Sim.legal, so the real backend can take its place. */
const Sim = (() => {
  const K = {
    RESETS: 3,
    DAWN: 27,
    BAR: 1500,
    MCAP: 9,
    MFLOOR: -3,
    COLD_STEP: 5,
    FREE: 1,
    WARM: 15,
    DCLOSED: 3,
    DOPEN: 4,
    STOP: -2,
    SEALED: 2,
    PERFECT: 3,
    DISSOLVE: 2,
    PURGE: 1,
    PURGE_MIN: 3,
    HOT: 5,
    HOT_GLOW: 2,
    HOT_STEPS: 3,
    DRAFT: [4, 3, 2, 1],
    CAP: 12,
    BURN_FLOOR: 3,
    FX: { kindle: [1, 3], vein: [2, 3], gleam: [4, 8] },
  };
  const HEART = [3, 11, 10, 12, 20, 19],
    WALK = [
      [0, 1, 2, 4, 5],
      [0, 1, 2, 3],
      [1, 2, 3, 4, 5],
      [0, 3, 4, 5],
    ],
    SIX = [0, 1, 2, 3, 4, 5];
  const PATTERNS = [
    [0, 0, 2],
    [0, 1, 1],
    [0, 1, 2],
    [1, 1, 2],
    [0, 2, 2],
    [2, 2, 1],
  ];
  const ROWS = [
    ...new Set(
      PATTERNS.flatMap(([a, b, c]) => [
        [a, b, c],
        [a, c, b],
        [b, a, c],
        [b, c, a],
        [c, a, b],
        [c, b, a],
      ]).map(String),
    ),
  ].map((r) => r.split(',').map(Number));
  const SHAPE = { opposite: [0, 3], chain: [0, 1, 2], triad: [0, 2, 4], corona: SIX, hexalpha: SIX, trivium: SIX };
  const SEAL = {
    opposite: [10, 1],
    chain: [15, 2],
    triad: [15, 2],
    corona: [40, 2],
    hexalpha: [45, 5],
    trivium: [40, 6],
  };
  const FAMILY = {
    opposite: 'kindle',
    trivium: 'kindle',
    chain: 'vein',
    corona: 'vein',
    triad: 'gleam',
    hexalpha: 'gleam',
  };
  const STARTER = [
    ['opposite', 0, 0],
    ['chain', 1, 0],
    ['triad', 2, 0],
    ['chain', 0, 0],
    ['opposite', 1, 1],
    ['triad', 0, 1],
    ['opposite', 2, 2],
    ['chain', 2, 2],
  ];
  /** Rules sets: a night's state names its set (s.rules) and the rules read their switches from it, so older nights
      replay as they were played. The C bench has the same sets (bench/engine.h RULES). A state without one is round 12. */
  const RULES = {
    r12: {},
    // Turn Seed 0.9a: safedis a Dissolve never misses (only a Purge's Boil can) · duskess three essences at dusk ·
    // norotempty no rotation that moves nothing · openfree the open heart lets a ring carry its heart metals ·
    // coronagold a burned Corona gilds two of its metals · push a Pass swaps the front stone with one of the next two ·
    // freezeknown the Freeze takes the preview's seal
    '0.9a': { safedis: 1, duskess: 3, norotempty: 1, openfree: 1, coronagold: 1, push: 1, freezeknown: 1 },
  };
  const NEWEST = '0.9a';
  /** A level's own terms, all optional: only (the commands and Freeze choices it allows), dawn (its last turn), bar (the
      Radiance it asks for), still (no Cold: neither column falls at the end of a turn), goal (what wins it, if not the bar:
      { seal } in the heart, { machine } heat, once reached, { kept } a stone of that seal). A night has none of them. */
  const dawnOf = (s) => s.dawn ?? K.DAWN,
    barOf = (s) => s.bar ?? K.BAR,
    learnt = (s, what) => !s.only || s.only.includes(what);
  function won(s) {
    const g = s.goal;
    if (!g) return s.light >= barOf(s);
    if (g.seal) return zoneSeals(s, 4).some((c) => c.seal === g.seal);
    if (g.machine) return !!s.reached;
    if (g.kept) return Object.values(s.stones).some((x) => x.id > STARTER.length && x.seal === g.kept);
    throw new Error('no such goal ' + JSON.stringify(g));
  }
  const F = (s) => RULES[s.rules ?? 'r12'] ?? (() => { throw new Error('no rules set ' + s.rules); })();
  let EV = [];
  const ev = (t, o = {}) => EV.push({ t, ...o });
  const next = (s) => {
    let x = s.rng >>> 0;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    s.rng = x;
    return x;
  };
  const int = (s, n) => next(s) % n;
  const shuffle = (s, a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = next(s) % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const clone = (s) => JSON.parse(JSON.stringify(s));
  const cellAt = (z, i) => (z < 4 ? z * 6 + i : HEART[i]),
    isHeart = (c) => HEART.includes(c);
  const adjacent = (a, b) => a !== b && (a === 4 || b === 4 || (a - b + 4) % 4 !== 2);
  function heat(s, d, by) {
    const a = s.machine;
    s.machine = Math.max(K.MFLOOR, Math.min(K.MCAP, a + d));
    if (s.goal?.machine <= s.machine) s.reached = 1; // it counts though the turn's cold takes it back
    ev('HEAT', { by, d, from: a, to: s.machine });
  }
  /** an essence lands on a hex. Its own colour hardens it to II; a II throws any other colour off. Levels before that chapter play without it (flat) */
  function layOn(s, c, col) {
    const had = s.e[c],
      two = !s.flat && s.t;
    if (two && had === col) {
      const up = !s.t[c];
      s.t[c] = 1;
      return up ? 'up' : 'same';
    }
    if (two && had >= 0 && s.t[c]) return 'held';
    s.e[c] = col;
    if (s.t) s.t[c] = 0;
    return had >= 0 && had !== col ? 'clash' : 'new';
  }
  const canAct = (s) => s.acts < K.FREE || s.machine > 0;
  function payAction(s) {
    if (s.acts >= K.FREE) heat(s, -1, 'action');
    s.acts += 1;
  }
  /** what a ring's rotation carries: essences (II marks with them) on all six hexes, metals off the heart hexes, and
      with an open heart under openfree the metals on its heart hexes too */
  const carries = (s, ring) => {
    const free = s.open && F(s).openfree;
    return SIX.some((i) => s.e[ring * 6 + i] >= 0 || (s.m[ring * 6 + i] >= 0 && (free || !isHeart(ring * 6 + i))));
  };
  /** the heart's rotation carries its essences, and its metals while open */
  const heartCarries = (s) => HEART.some((c) => s.e[c] >= 0 || (s.open && s.m[c] >= 0));
  /** null when the rotation is not allowed: a metal would land on a heart hex holding one (closed heart, or no
      openfree) */
  function ringTurn(s, ring, dir) {
    const c = SIX.map((i) => ring * 6 + i),
      to = (i) => (i + dir + 6) % 6;
    if (s.open && F(s).openfree) {
      const e = c.map((x) => s.e[x]),
        m = c.map((x) => s.m[x]),
        q = c.map((x) => s.t?.[x]),
        locked = [];
      c.forEach((x, i) => {
        s.e[c[to(i)]] = e[i];
        if (s.t) s.t[c[to(i)]] = q[i];
        s.m[c[to(i)]] = m[i];
        if (m[i] >= 0 && !isHeart(x) && isHeart(c[to(i)])) locked.push(c[to(i)]);
      });
      return locked;
    }
    for (const i of SIX) if (s.m[c[i]] >= 0 && !isHeart(c[i]) && isHeart(c[to(i)]) && s.m[c[to(i)]] >= 0) return null;
    const e = c.map((x) => s.e[x]),
      m = c.map((x) => s.m[x]),
      q = c.map((x) => s.t?.[x]),
      locked = [];
    c.forEach((x, i) => {
      s.e[c[to(i)]] = e[i];
      if (s.t) s.t[c[to(i)]] = q[i];
      if (!isHeart(x)) s.m[x] = -1;
    });
    c.forEach((x, i) => {
      if (!isHeart(x) && m[i] >= 0) {
        s.m[c[to(i)]] = m[i];
        if (isHeart(c[to(i)])) locked.push(c[to(i)]);
      }
    });
    return locked;
  }
  function heartTurn(s, dir) {
    const e = HEART.map((x) => s.e[x]),
      m = HEART.map((x) => s.m[x]),
      q = HEART.map((x) => s.t?.[x]);
    for (const i of SIX) {
      const t = HEART[(i + dir + 6) % 6];
      s.e[t] = e[i];
      if (s.t) s.t[t] = q[i];
      if (s.open) s.m[t] = m[i];
    }
    return [];
  }
  function candidates(c) {
    const out = [],
      same = (sl) => c[sl[0]] >= 0 && sl.every((i) => c[i] === c[sl[0]]);
    if (same(SIX)) out.push({ seal: 'corona', slots: SIX });
    if (same([0, 2, 4]) && same([1, 3, 5]) && c[0] !== c[1]) out.push({ seal: 'hexalpha', slots: SIX });
    if (same([0, 3]) && same([1, 4]) && same([2, 5]) && c[0] !== c[1] && c[1] !== c[2] && c[0] !== c[2])
      out.push({ seal: 'trivium', slots: SIX });
    for (const i of SIX) {
      const sl = [i, (i + 1) % 6, (i + 2) % 6];
      if (same(sl)) out.push({ seal: 'chain', slots: sl });
    }
    for (let i = 0; i < 2; i++) {
      const sl = [i, i + 2, i + 4];
      if (same(sl)) out.push({ seal: 'triad', slots: sl });
    }
    for (let i = 0; i < 3; i++) {
      const sl = [i, i + 3];
      if (same(sl)) out.push({ seal: 'opposite', slots: sl });
    }
    return out;
  }
  const zoneSeals = (s, z) => candidates(SIX.map((i) => s.e[cellAt(z, i)]));
  function radiance(s, cand, table) {
    const cells = cand.slots.map((i) => HEART[i]);
    let glow = SEAL[cand.seal][0] + s.glow,
      refr = SEAL[cand.seal][1] + Math.max(0, -s.warmth) + (s.open ? 0 : K.SEALED),
      mid = 0,
      high = 0,
      pairs = 0;
    for (const c of cells) {
      const m = s.m[c];
      if (m < 0) continue;
      pairs++;
      const a = table[m][s.e[c]],
        k = cells.filter((x) => s.e[x] === s.e[c]).length;
      glow += 1 + (m === 0 ? 2 * a : 0);
      if (m === 1) refr += a;
      if (m === 2) refr += a * Math.floor(k / 2);
      if (m === 3) {
        if (a === 1) mid++;
        if (a === 2) high++;
      }
    }
    const perfect = pairs === cells.length && HEART.every((x) => cells.includes(x) || (s.e[x] < 0 && s.m[x] < 0));
    if (perfect) refr += K.PERFECT;
    return { glow, refr, pairs, perfect, radiance: Math.floor((glow * refr * 3 ** mid * 2 ** high) / 2 ** mid) };
  }
  /** the seal a Freeze takes. Round 12: the one that pays most by the hidden table. With `freezeknown` the choice uses
      only what the player can know, the Freeze preview's order (freezeRange: best possible Radiance the Notes allow,
      then the surer one, then the seal order), so preview and outcome always name the same seal; it pays by the table */
  function bestSeal(s, table = s.table) {
    if (F(s).freezeknown && table === s.table) {
      const r = freezeRange(s);
      return r && { seal: r.best.seal, slots: r.best.slots, ...radiance(s, r.best, table) };
    }
    let best = null;
    for (const c of zoneSeals(s, 4)) {
      const r = radiance(s, c, table);
      if (!best || r.radiance > best.radiance) best = { ...c, ...r };
    }
    return best;
  }
  function purgeOptions(s, ring) {
    const out = [],
      c = SIX.map((i) => s.e[ring * 6 + i]),
      cs = candidates(c);
    if (cs.some((x) => x.seal === 'trivium')) out.push({ cols: [0, 1, 2], pays: 6, seal: 'trivium', slots: SIX });
    if (cs.some((x) => x.seal === 'hexalpha'))
      out.push({ cols: [c[0], c[1]].sort(), pays: 6, seal: 'hexalpha', slots: SIX });
    for (let col = 0; col < 3; col++) {
      const x = cs
        .filter((y) => ['corona', 'chain', 'triad'].includes(y.seal) && c[y.slots[0]] === col)
        .sort((a, b) => b.slots.length - a.slots.length)[0];
      if (x) out.push({ cols: [col], pays: x.slots.length, seal: x.seal, slots: x.slots });
    }
    return out;
  }
  function glowUp(s, n, by) {
    if (!n || !learnt(s, 'glow')) return;
    s.glow += n;
    ev('GLOW', { by, amount: n, glow: s.glow });
  }
  function work(s, n, each, hot, by) {
    if (hot) glowUp(s, n * (K.HOT_GLOW + Math.min(s.boils, K.HOT_STEPS)), by);
    heat(s, n * each, by);
  }
  function matchAt(s, stone, zone, rot) {
    const cells = SHAPE[stone.seal].map((j) => cellAt(zone, (j + rot) % 6));
    return {
      cells,
      cols: learnt(s, 'match') && cells.every((c, j) => s.e[c] >= 0 && s.e[c] === stone.cols[j]),
      mets: learnt(s, 'match') && cells.every((c, j) => s.m[c] >= 0 && s.m[c] === stone.metals[j]),
    };
  }
  /** a stone's power when Dissolved (burn 0) or Burned (1). Give the state for its rules: under coronagold a burned
      Corona's power is 'gold' (two of the metals it lays turn to Gold) */
  const fxOf = (stone, burn, s) =>
    burn && stone.seal === 'corona' && s && F(s).coronagold
      ? { kind: 'gold', amount: 2 }
      : { kind: FAMILY[stone.seal], amount: K.FX[FAMILY[stone.seal]][burn] * (SHAPE[stone.seal].length === 6 ? 2 : 1) };
  /** fires the power; returns how much it really did (a Vein drops only on free hexes, the Gold only on metals that
      aren't Gold yet). dry (previews): a Vein, being random, is only counted; the rest is certain and is applied */
  function fx(s, stone, burn, dry, cells) {
    const { kind, amount } = fxOf(stone, burn, s);
    if (kind === 'gold') {
      const gilt = cells.filter((c, j) => stone.metals[j] >= 0 && stone.metals[j] !== 3).slice(0, amount);
      for (const c of gilt) s.m[c] = 3;
      if (!dry && gilt.length) ev('GILDED', { cells: gilt });
      return gilt.length;
    }
    if (dry && kind === 'vein') return Math.min(amount, SIX.filter((i) => s.m[cellAt(s.zone, i)] < 0).length);
    if (kind === 'kindle') heat(s, amount, 'kindle');
    else if (kind === 'gleam') glowUp(s, amount, 'gleam');
    else {
      const drops = [];
      for (let n = 0; n < amount; n++) {
        const free = SIX.filter((i) => s.m[cellAt(s.zone, i)] < 0);
        if (!free.length) break;
        const c = cellAt(s.zone, free[int(s, free.length)]),
          r = int(s, 8);
        s.m[c] = r < 3 ? 0 : r < 5 ? 1 : r < 7 ? 2 : 3;
        drops.push({ cell: c, metal: s.m[c] });
      }
      if (drops.length) ev('VEINED', { drops });
      return drops.length;
    }
    return amount;
  }
  /** first place a stone matches, the golem's ring first */
  function fitAt(s, stone) {
    for (const z of [s.zone, 0, 1, 2, 3])
      if (z < 4)
        for (const r of SIX) {
          const m = matchAt(s, stone, z, r);
          if (m.cols || m.mets) return { zone: z, rot: r, ...m };
        }
    return null;
  }
  function boil(s, endsTurn) {
    s.boils += 1;
    const n = K.DRAFT[Math.min(s.boils, 4) - 1];
    const pile = [...s.draw, ...s.discard, ...(s.front ? [s.front] : [])];
    shuffle(s, pile);
    s.draw = pile;
    s.discard = [];
    s.front = null;
    s.offers = pile.slice().reverse().slice(0, n);
    ev('BOILED', { offers: s.offers.slice(), boils: s.boils });
    if (learnt(s, 'glow') && !(endsTurn && F(s).safedis) && !s.offers.some((id) => fitAt(s, s.stones[id]))) {
      const a = s.glow;
      s.glow = Math.floor(a / 2);
      ev('MISSED', { from: a, to: s.glow });
    }
    s.phase = 'pick';
    s.pickEndsTurn = endsTurn;
  }
  function instil(s, w, i) {
    const cell = w.ring * 6 + WALK[w.ring][w.ptr],
      got = layOn(s, cell, w.col),
      clash = got === 'clash';
    if (clash) heat(s, 1, 'clash');
    let stripped = null;
    if (w.daimon && w.ring !== s.zone && s.m[cell] >= 0) {
      stripped = s.m[cell];
      s.m[cell] = -1;
      heat(s, 1, 'strip');
    }
    const l = WALK[w.ring].length;
    w.ptr = (w.ptr + w.dir + l) % l;
    w.at = cell;
    ev('INSTILLED', {
      walker: i,
      cell,
      colour: w.col,
      got,
      clash,
      stripped,
      guarded: !!w.daimon && w.ring === s.zone && s.m[cell] >= 0,
    });
  }
  function over(s, end) {
    s.end = end;
    s.phase = 'over';
    ev('NIGHT_ENDED', { end, light: s.light, met: won(s) });
  }
  function surface(s) {
    if (!s.draw.length) {
      s.draw = shuffle(s, s.discard);
      s.discard = [];
      ev('RESHUFFLED');
    }
    s.front = s.draw.pop() ?? null;
    ev('SURFACED', { id: s.front });
  }
  function endTurn(s) {
    s.walkers.forEach((w, i) => {
      if (w.daimon || s.turn % 2 === 0) instil(s, w, i);
    });
    if (!s.still) {
      s.sinceFreeze += 1;
      heat(s, -(1 + Math.floor(s.sinceFreeze / K.COLD_STEP)), 'cold');
      const b = s.warmth;
      if (s.open) s.warmth += Math.max(-K.DOPEN, Math.min(K.DOPEN, s.machine - s.warmth));
      else s.warmth -= Math.max(1, Math.min(K.DCLOSED, s.warmth - s.machine));
      if (b > 0 && s.warmth < K.STOP) s.warmth = K.STOP;
      ev('DRIFTED', { from: b, to: s.warmth });
    }
    s.acts = 0;
    if (s.warmth < K.STOP) return over(s, 'stop');
    if (s.turn >= dawnOf(s)) return over(s, 'dawn');
    s.turn += 1;
    ev('TURN', { turn: s.turn });
    if (s.front === null) surface(s);
  }
  function reveal(s, cells) {
    for (const c of cells)
      if (s.m[c] >= 0 && s.e[c] >= 0 && !s.revealed[s.m[c]][s.e[c]]) {
        s.revealed[s.m[c]][s.e[c]] = 1;
        ev('REVEALED', { metal: s.m[c], essence: s.e[c], a: s.table[s.m[c]][s.e[c]] });
      }
  }
  function freeze(s, choice) {
    if (choice === 'empty') {
      ev('FROZE', { choice });
      heat(s, 1, 'empty');
    } else {
      const b = bestSeal(s),
        cells = b.slots.map((i) => HEART[i]),
        thirds = () => [1, 2, 3].filter((k) => s.light * 3 >= barOf(s) * k).length,
        tiers = thirds();
      ev('FROZE', { choice, ...b, cells, from: s.light });
      reveal(s, cells);
      if (choice === 'sacrifice') {
        s.light += b.radiance;
        ev('LIGHT', {
          from: s.light - b.radiance,
          to: s.light,
          tiers,
          now: thirds(),
        });
        heat(s, b.pairs, 'sacrifice');
      } else {
        const id = s.nextId++;
        s.stones[id] = {
          id,
          seal: b.seal,
          cols: cells.map((c) => s.e[c]),
          metals: cells.map((c) => s.m[c]),
          cycled: 0,
        };
        s.discard.push(id);
        ev('KEPT', { id });
      }
      for (const c of cells) s.e[c] = s.m[c] = -1;
      ev('EMPTIED', { cells });
    }
    Object.assign(s, { resets: s.resets - 1, glow: 0, boils: 0, open: 0, warmth: K.WARM, sinceFreeze: 0, acts: 0 });
    ev('RESET', { resets: s.resets });
    if (s.resets === 0) return over(s, 'resets');
    const i = s.walkers.findIndex((x) => !x.daimon);
    if (i >= 0) {
      s.walkers[i].daimon = 1;
      ev('WOKE', { walker: i });
    }
    s.walkers.forEach((x) => {
      x.ring = (x.ring + 1) % 4;
      x.ptr = int(s, WALK[x.ring].length);
    });
    ev('WALKERS_MOVED');
    s.walkers.forEach((x, j) => {
      instil(s, x, j);
      instil(s, x, j);
    });
    if (s.turn >= dawnOf(s)) return over(s, 'dawn');
    s.turn += 1;
    ev('TURN', { turn: s.turn });
  }
  const deckSize = (s) => s.draw.length + s.discard.length + (s.front ? 1 : 0);
  const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  /** null when the command is legal, otherwise the reason in Faust's words. Exactly the commands of legal(s) pass;
      anything else (a wrong type, a value out of range, a Purge of colours that make no seal here) gets a reason */
  function blocked(s, cmd) {
    if (s.phase === 'over') return 'the night is over';
    if (!cmd || typeof cmd !== 'object') return 'no such command';
    if (s.phase === 'pick')
      return cmd.type !== 'pick' ? 'take a stone first' : whole(cmd.i, 0, s.offers.length - 1) ? null : 'no such stone';
    if (cmd.type !== 'pick' && !learnt(s, cmd.type)) return 'not learnt yet';
    const heart = s.zone === 4,
      act = canAct(s),
      tired = learnt(s, 'flames') ? 'no heat left' : 'one action a turn';
    switch (cmd.type) {
      case 'pick':
        return 'nothing to take';
      case 'move':
        return !whole(cmd.to, 0, 4) ? 'no such place' : cmd.to === 4 && !learnt(s, 'freeze') ? 'not learnt yet' : !adjacent(s.zone, cmd.to) ? 'too far!' : act ? null : tired;
      case 'rotate':
        return cmd.dir !== 1 && cmd.dir !== -1
          ? 'no such way'
          : heart
            ? !(act || s.open)
              ? tired
              : F(s).norotempty && !heartCarries(s)
                ? 'nothing to turn'
                : null
            : !act
              ? tired
              : F(s).norotempty && !carries(s, s.zone)
                ? 'nothing to turn'
                : ringTurn(clone(s), s.zone, cmd.dir)
                  ? null
                  : 'metal in the way!';
      case 'open':
        return !heart ? 'only at the heart' : s.open ? 'already open' : act ? null : tired;
      case 'purge': {
        if (heart) return 'not the heart!';
        if (!act) return tired;
        const o = purgeOptions(s, s.zone);
        return !o.length
          ? 'no seal here'
          : Array.isArray(cmd.cols) && o.some((x) => String(x.cols) === String(cmd.cols))
            ? null
            : 'not that seal';
      }
      case 'cycle':
        return heart && !s.open ? 'the heart is shut' : !s.front ? 'no stone' : whole(cmd.rot, 0, 5) ? null : 'no such turn';
      case 'burn':
        return heart && !s.open
          ? 'the heart is shut'
          : !s.front
            ? 'no stone'
            : !whole(cmd.rot, 0, 5)
              ? 'no such turn'
              : deckSize(s) > K.BURN_FLOOR
                ? null
                : 'too few stones left';
      case 'pass':
        return null;
      case 'freeze': {
        if (!heart) return 'only at the heart';
        if (s.warmth > 0) return 'still too warm';
        const b = bestSeal(s);
        if (b ? cmd.choice !== 'sacrifice' && cmd.choice !== 'keep' : cmd.choice !== 'empty')
          return b ? 'a seal is there: sacrifice or keep it' : 'no seal: freeze it empty';
        if (cmd.choice === 'keep' && !learnt(s, 'keep')) return 'not learnt yet';
        return cmd.choice === 'keep' && deckSize(s) >= K.CAP ? 'the Fluid is full' : null;
      }
    }
    return 'no such command';
  }
  /** every legal command, in the order of Backend Spec v7 § 6 (the bench's trace counts the same list) */
  function legal(s) {
    if (s.phase === 'over') return [];
    if (s.phase === 'pick') return s.offers.map((_, i) => ({ type: 'pick', i }));
    const c = [0, 1, 2, 3, 4].map((to) => ({ type: 'move', to }));
    c.push({ type: 'rotate', dir: -1 }, { type: 'rotate', dir: 1 }, { type: 'open' });
    if (s.zone < 4) for (const o of purgeOptions(s, s.zone)) c.push({ type: 'purge', cols: o.cols });
    for (let rot = 0; rot < 6; rot++) c.push({ type: 'cycle', rot });
    for (let rot = 0; rot < 6; rot++) c.push({ type: 'burn', rot });
    c.push({ type: 'pass' });
    for (const choice of ['sacrifice', 'keep', 'empty']) c.push({ type: 'freeze', choice });
    return c.filter((x) => !blocked(s, x));
  }
  function run(s, cmd, dry) {
    const stone = s.front ? s.stones[s.front] : null,
      hot = s.machine >= K.HOT,
      p = {};
    switch (cmd.type) {
      case 'move': {
        const from = s.zone;
        payAction(s);
        s.zone = cmd.to;
        ev('MOVED', { from, to: cmd.to });
        break;
      }
      case 'rotate': {
        const z = s.zone,
          was = [z, 4].map((q) => zoneSeals(s, q).map((c) => c.seal + c.slots));
        if (z === 4) {
          p.locked = heartTurn(s, cmd.dir);
          if (!s.open) payAction(s);
        } else {
          p.locked = ringTurn(s, z, cmd.dir);
          payAction(s);
        }
        p.formed = [z, 4]
          .filter((q, i, a) => a.indexOf(q) === i)
          .map((q, i) => ({ zone: q, c: zoneSeals(s, q).find((c) => c.seal !== 'opposite') }))
          .filter((x, i) => x.c && !was[i].includes(x.c.seal + x.c.slots));
        ev('ROTATED', { zone: z, dir: cmd.dir, locked: p.locked });
        break;
      }
      case 'open':
        payAction(s);
        s.open = 1;
        ev('OPENED');
        break;
      case 'purge': {
        const o = purgeOptions(s, s.zone).find((x) => String(x.cols) === String(cmd.cols));
        payAction(s);
        const burned = SIX.map((i) => s.zone * 6 + i).filter((c) => o.cols.includes(s.e[c]));
        Object.assign(p, {
          seal: o.slots.map((i) => s.zone * 6 + i),
          name: o.seal,
          pays: o.pays,
          burned,
          heartHit: burned.filter(isHeart),
        });
        ev('PURGED', { zone: s.zone, ...p, cols: o.cols });
        for (const c of burned) s.e[c] = -1;
        work(s, o.pays, K.PURGE, hot, 'purge');
        if (!dry) boil(s, 0);
        else if (learnt(s, 'glow')) p.miss = odds(s);
        break;
      }
      case 'cycle': {
        const m = matchAt(s, stone, s.zone, cmd.rot),
          hit = m.cols || m.mets;
        if (s.machine > 0) heat(s, -1, 'play');
        p.cells = m.cells;
        p.kind = !hit ? 'spill' : m.cols && m.mets ? 'double' : 'dissolve';
        p.on = m.cols ? 'cols' : 'mets';
        if (!hit) {
          ev('SPILLED', { cells: m.cells, cols: stone.cols, was: m.cells.map((c) => s.e[c]) });
          p.got = m.cells.map((c, j) => layOn(s, c, stone.cols[j]));
        } else {
          ev('DISSOLVED', { cells: m.cells, cols: m.cols, mets: m.mets, colours: m.cells.map((c) => s.e[c]) });
          reveal(s, m.cells);
          for (const c of m.cells) {
            if (m.cols) s.e[c] = -1;
            if (m.mets) s.m[c] = -1;
          }
          if (m.cols && m.mets) {
            s.m[m.cells[0]] = 3;
            ev('GOLD', { cell: m.cells[0] });
          }
          p.fx = fxOf(stone, 0);
          work(s, m.cells.length * ((m.cols ? 1 : 0) + (m.mets ? 1 : 0)), K.DISSOLVE, hot, 'dissolve');
          if (dry) {
            if (!F(s).safedis) p.miss = odds(s);
            p.fx.amount = fx(s, stone, 0, true);
          } else fx(s, stone, 0, false, m.cells);
        }
        stone.cycled += 1;
        if (dry) break;
        s.discard.push(s.front);
        s.front = null;
        ev('OUT', { id: stone.id });
        if (hit) boil(s, 1);
        else endTurn(s);
        break;
      }
      case 'burn': {
        if (s.machine > 0) heat(s, -1, 'play');
        p.cells = SHAPE[stone.seal].map((j) => cellAt(s.zone, (j + cmd.rot) % 6));
        p.fx = fxOf(stone, 1, s);
        ev('BURNED', { id: stone.id, laid: p.cells.map((c, j) => ({ cell: c, metal: stone.metals[j] })) });
        p.cells.forEach((c, j) => {
          if (stone.metals[j] >= 0) s.m[c] = stone.metals[j];
        });
        if (dry) {
          p.fx.amount = fx(s, stone, 1, true, p.cells);
          break;
        }
        fx(s, stone, 1, false, p.cells);
        s.front = null;
        endTurn(s);
        break;
      }
      case 'pass':
        if (dry) break;
        if (F(s).push) {
          // Push: the front stone swaps places with one of the next two, at random; with none left, the discard is stirred in first
          if (!s.draw.length && s.discard.length) {
            s.draw = shuffle(s, s.discard);
            s.discard = [];
            ev('RESHUFFLED');
          }
          const k = Math.min(1 + int(s, 2), s.draw.length),
            id = s.front;
          if (k) {
            const j = s.draw.length - k;
            s.front = s.draw[j];
            s.draw[j] = id;
          }
          ev('PUSHED', { id, back: k, front: s.front });
          endTurn(s);
          break;
        }
        ev('PASSED', { id: s.front });
        s.discard.push(s.front);
        s.front = null;
        ev('OUT', { id: s.discard.at(-1), pass: 1 });
        endTurn(s);
        break;
      case 'freeze':
        if (dry) {
          p.freeze = freezeRange(s);
          break;
        }
        freeze(s, cmd.choice);
        break;
      case 'pick': {
        const id = s.offers[cmd.i],
          e = s.pickEndsTurn;
        s.draw.splice(s.draw.indexOf(id), 1);
        s.front = id;
        s.offers = [];
        s.phase = 'play';
        s.pickEndsTurn = 0;
        ev('PICKED', { id });
        if (e) endTurn(s);
        break;
      }
    }
    return p;
  }
  const C = (n, k) => {
    if (k > n) return 0;
    let r = 1;
    for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
    return r;
  };
  function odds(s) {
    const ids = [...s.draw, ...s.discard, ...(s.front ? [s.front] : [])],
      fits = ids.filter((id) => fitAt(s, s.stones[id])).length,
      n = Math.min(K.DRAFT[Math.min(s.boils + 1, 4) - 1], ids.length);
    return { deck: ids.length, fits, draw: n, percent: Math.round((100 * C(ids.length - fits, n)) / C(ids.length, n)) };
  }
  /** what a Freeze could pay, over every table that agrees with the Notes; whole-Freeze min is a lower bound */
  function freezeRange(s) {
    const out = zoneSeals(s, 4)
      .map((cand) => {
        const cells = cand.slots.map((i) => HEART[i]),
          used = [...new Set(cells.filter((c) => s.m[c] >= 0).map((c) => s.m[c]))];
        let lo = Infinity,
          hi = 0,
          unknown = 0;
        for (const c of cells) if (s.m[c] >= 0 && !s.revealed[s.m[c]][s.e[c]]) unknown++;
        const rows = used.map((m) => {
          const es = [...new Set(cells.filter((c) => s.m[c] === m).map((c) => s.e[c]))],
            seen = new Set();
          return ROWS.filter((r) => r.every((a, e) => !s.revealed[m][e] || a === s.table[m][e])).filter((r) => {
            const k = es.map((e) => r[e]).join();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        });
        const walk = (i, t) => {
          if (i === used.length) {
            const r = radiance(s, cand, t).radiance;
            lo = Math.min(lo, r);
            hi = Math.max(hi, r);
            return;
          }
          for (const r of rows[i]) {
            const u = t.slice();
            u[used[i]] = r;
            walk(i + 1, u);
          }
        };
        walk(0, s.table.slice());
        const r = radiance(s, cand, s.table);
        return { ...cand, lo, hi, unknown, heat: r.pairs };
      })
      .sort((a, b) => b.hi - a.hi || b.lo - a.lo);
    if (!out.length) return null;
    // a Freeze by the table takes the best of all, so it pays at least the best floor; by the Notes it takes out[0]
    return { best: out[0], lo: F(s).freezeknown ? out[0].lo : Math.max(...out.map((o) => o.lo)), hi: out[0].hi, n: out.length };
  }
  /** both columns after the end of a turn, if you passed from here */
  function forecast(s0) {
    const s = clone(s0);
    const keep = EV;
    EV = [];
    if (s.front === null) s.front = s.draw.at(-1) ?? 1;
    s.phase = 'play';
    endTurn(s);
    EV = keep;
    return { machine: s.machine, warmth: s.warmth, stop: s.end === 'stop' };
  }
  function apply(s0, cmd) {
    const why = blocked(s0, cmd);
    if (why) throw new Error('ILLEGAL_COMMAND ' + (cmd && cmd.type) + ': ' + why);
    const s = clone(s0);
    EV = [];
    run(s, cmd, false);
    const events = EV;
    EV = [];
    return { state: s, events };
  }
  function preview(s0, cmd) {
    const why = blocked(s0, cmd);
    if (why) return { why };
    const s = clone(s0);
    EV = [];
    const p = run(s, cmd, true);
    EV = [];
    p.after = s;
    p.cost = ['move', 'rotate', 'open', 'purge'].includes(cmd.type)
      ? s0.acts >= K.FREE && !(cmd.type === 'rotate' && s0.zone === 4 && s0.open)
        ? 1
        : 0
      : ['cycle', 'burn'].includes(cmd.type) && s0.machine > 0
        ? 1
        : 0;
    p.dm = s.machine - s0.machine;
    p.dg = s.glow - s0.glow;
    p.end = cmd.type === 'freeze' ? null : forecast(s);
    return p;
  }
  /** the one essence that would complete a seal in this zone */
  function nearly(s, z) {
    const e = SIX.map((i) => s.e[cellAt(z, i)]),
      have = candidates(e)
        .filter((c) => c.seal !== 'opposite')
        .map((c) => c.seal + c.slots);
    const order = ['corona', 'hexalpha', 'trivium', 'chain', 'triad'];
    let best = null;
    for (const i of SIX)
      for (let c = 0; c < 3; c++)
        if (e[i] !== c) {
          const t = e.slice();
          t[i] = c;
          for (const x of candidates(t)) {
            const r = order.indexOf(x.seal);
            if (r < 0 || !x.slots.includes(i) || have.includes(x.seal + x.slots)) continue;
            if (!best || r < best.r) best = { r, seal: x.seal, slots: x.slots, slot: i, cell: cellAt(z, i), colour: c };
          }
        }
    return best;
  }
  function stones() {
    const o = {};
    STARTER.forEach(([seal, c, m], i) => {
      const n = SHAPE[seal].length;
      o[i + 1] = { id: i + 1, seal, cols: Array(n).fill(c), metals: Array(n).fill(m), cycled: 0 };
    });
    return o;
  }
  /** the rng word of night `seed`, as the bench makes it (bench/bench.c, trace.c) */
  function seedRng(seed) {
    const s = { rng: (Math.imul(seed >>> 0, 2654435761) + 0x9e3779b9) >>> 0 };
    for (let i = 0; i < 8; i++) next(s);
    return s.rng;
  }
  /** dusk: night `seed` of a rules set, drawn from the state's own rng in the bench's order (engine.h new_night),
      so the same seed makes the same night in the game and in the bench */
  function newNight(seed, rules = NEWEST) {
    const f = RULES[rules];
    if (!f) throw new Error('no rules set ' + rules);
    const s = make({ rules, rng: seedRng(seed), seed: seed >>> 0 });
    s.draw = shuffle(s, [1, 2, 3, 4, 5, 6, 7, 8]);
    const cols = shuffle(s, [0, 1, 2]),
      rings = shuffle(s, [0, 1, 2, 3]);
    s.zone = rings[3];
    s.walkers = rings
      .slice(0, 3)
      .sort()
      .map((ring, i) => ({ ring, ptr: int(s, WALK[ring].length), col: cols[i], dir: int(s, 2) ? 1 : -1, daimon: 0 }));
    s.table = [0, 1, 2, 3].map(() => shuffle(s, PATTERNS[int(s, 6)].slice()));
    for (const w of s.walkers) {
      const l = WALK[w.ring].length;
      w.at = w.ring * 6 + WALK[w.ring][w.ptr];
      s.e[w.at] = w.col;
      w.ptr = (w.ptr + w.dir + l) % l;
    }
    for (let k = 0; k < (f.duskess ?? 0); k++) {
      const free = [];
      for (let c = 0; c < 24; c++) if (!isHeart(c) && s.e[c] < 0 && s.m[c] < 0) free.push(c);
      if (!free.length) break;
      const c = free[int(s, free.length)];
      s.e[c] = int(s, 3);
    }
    s.front = s.draw.pop();
    return s;
  }
  function make(o) {
    return {
      phase: 'play',
      end: null,
      turn: 1,
      resets: K.RESETS,
      light: 0,
      e: Array(24).fill(-1),
      m: Array(24).fill(-1),
      t: Array(24).fill(0),
      flat: 0,
      zone: 0,
      machine: 6,
      warmth: 15,
      open: 0,
      acts: 0,
      sinceFreeze: 0,
      boils: 0,
      glow: 0,
      walkers: [],
      stones: stones(),
      nextId: 9,
      draw: [],
      discard: [],
      front: null,
      offers: [],
      pickEndsTurn: 0,
      table: [
        [2, 2, 1],
        [1, 1, 2],
        [1, 0, 2],
        [1, 2, 0],
      ],
      revealed: [0, 1, 2, 3].map(() => [0, 0, 0]),
      rng: 1,
      ...o,
    };
  }
  return {
    RULES,
    NEWEST,
    dawnOf,
    barOf,
    learnt,
    won,
    legal,
    newNight,
    seedRng,
    layOn,
    ROWS,
    K,
    HEART,
    WALK,
    SIX,
    SHAPE,
    SEAL,
    FAMILY,
    apply,
    preview,
    blocked,
    forecast,
    freezeRange,
    nearly,
    purgeOptions,
    matchAt,
    fitAt,
    fxOf,
    odds,
    zoneSeals,
    bestSeal,
    radiance,
    adjacent,
    cellAt,
    isHeart,
    deckSize,
    canAct,
    make,
    clone,
    candidates,
  };
})();
