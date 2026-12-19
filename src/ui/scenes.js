// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ FIXED SCENES ============ cells are written per ring as 'essence+metal' for slots 0..5: r b g . and L I C G . */
const SCENES = (() => {
  const E = { r: 0, b: 1, g: 2, '.': -1 },
    M = { L: 0, I: 1, C: 2, G: 3, '.': -1 };
  const board = (...rings) => {
    const e = [],
      m = [];
    rings.forEach((r) =>
      r
        .trim()
        .split(/\s+/)
        .forEach((c) => {
          e.push(E[c[0]]);
          m.push(M[c[1]]);
        }),
    );
    return { e, m };
  };
  const W = (ring, ptr, col, dir, daimon, at) => ({ ring, ptr, col, dir, daimon, at: ring * 6 + at });
  const t = [
      [1, 2, 0],
      [1, 1, 0],
      [2, 0, 2],
      [1, 1, 2],
    ],
    rev = (...c) => {
      const r = [0, 1, 2, 3].map(() => [0, 0, 0]);
      c.forEach(([m, e]) => {
        r[m][e] = 1;
      });
      return r;
    };
  return [
    {
      id: 'lapis',
      name: 'Play a lapis',
      hint: 'Drag the front slide onto her ring to Cycle it, onto her to Burn it, down to Pass. Turn it with the two arrows, or with the wheel while you hold it: in another rotation the same stone Spills.',
      show: { type: 'cycle' },
      rot: 1,
      state: {
        turn: 8,
        resets: 2,
        light: 960,
        machine: 2,
        warmth: 4,
        sinceFreeze: 2,
        zone: 1,
        front: 4,
        draw: [5, 1, 3, 8, 2],
        discard: [6, 7],
        rng: 20261215,
        table: t,
        revealed: rev([0, 1], [1, 0], [2, 1], [2, 2]),
        ...board('b. bL g. bL .. gC', '.. rL r. rI bI bL', 'bI r. .. gL b. .L', 'g. bC .. rC r. ..'),
        walkers: [W(1, 0, 2, -1, 1, 1), W(2, 1, 2, 1, 0, 1), W(3, 3, 0, 1, 0, 4)],
      },
    },
    {
      id: 'golem',
      name: 'Move the golem',
      hint: 'The purple daimon is about to strip your Gold on the south ring. Walk her there: the first step is free, the second burns a flame. Then Pass and watch.',
      show: { type: 'move', to: 1 },
      rot: 0,
      state: {
        turn: 11,
        resets: 2,
        light: 420,
        machine: 5,
        warmth: 8,
        sinceFreeze: 2,
        zone: 0,
        front: 2,
        draw: [1, 3, 4, 7, 8, 5],
        discard: [6],
        rng: 77,
        table: t,
        revealed: rev([0, 1], [1, 0]),
        ...board('g. .. b. bL r. gL', '.. g. bC .. b. r.', 'rI g. bG .. rL ..', '.. r. g. b. .. gI'),
        walkers: [W(2, 1, 0, 1, 1, 1), W(3, 2, 1, 1, 0, 3), W(0, 0, 2, 1, 0, 5)],
      },
    },
    {
      id: 'ring',
      name: 'Turn a ring',
      hint: 'Hover either half of Rotate: the ring lifts and shows the turn before you pay for it. You can also grab the lit ring and pull it round.',
      show: { type: 'rotate', dir: 1 },
      rot: 0,
      state: {
        turn: 6,
        resets: 3,
        light: 0,
        machine: 4,
        warmth: 5,
        sinceFreeze: 5,
        zone: 0,
        front: 5,
        draw: [2, 6, 1, 7, 3, 4],
        discard: [8],
        rng: 4242,
        table: t,
        revealed: rev([0, 0]),
        ...board('g. b. rL g. .. bI', 'b. .. g. .. rI bL', 'bC .. r. g. .. .L', '.. bL rL .. g. r.'),
        walkers: [W(0, 4, 1, 1, 0, 4), W(1, 2, 2, 1, 0, 1), W(2, 2, 0, 1, 0, 2)],
      },
    },
    {
      id: 'mill',
      name: 'Run the mill',
      hint: 'The machine is hot, so a Purge also stores Glow. Every Purge and Dissolve boils the fluid; if nothing that surfaces fits, half the Glow is gone.',
      show: { type: 'purge' },
      rot: 0,
      state: {
        turn: 14,
        resets: 2,
        light: 610,
        machine: 6,
        warmth: 7,
        sinceFreeze: 4,
        boils: 1,
        glow: 14,
        zone: 3,
        front: 7,
        draw: [1, 5, 2, 3],
        discard: [6, 8, 4],
        rng: 19,
        table: t,
        revealed: rev([0, 1], [1, 0], [2, 2]),
        ...board('b. .. gI bL .. ..', '.. .. .L g. bI ..', 'gL .. .. .. b. .I', 'bL bI r. rL r. r.'),
        walkers: [W(3, 1, 0, 1, 1, 0), W(0, 1, 1, 1, 0, 0), W(1, 1, 2, 1, 0, 0)],
      },
    },
    {
      id: 'freeze',
      name: 'Freeze the heart',
      hint: 'The heart is below zero and holds a Hexalpha. Freeze it, then give the light away or keep the stone. Either way a Sleeper pays.',
      show: { type: 'freeze' },
      rot: 0,
      state: {
        turn: 17,
        resets: 2,
        light: 380,
        machine: -2,
        warmth: -1,
        sinceFreeze: 8,
        boils: 2,
        glow: 9,
        zone: 4,
        front: 3,
        draw: [1, 2, 4, 7, 8],
        discard: [5, 6],
        rng: 99,
        table: t,
        revealed: rev([0, 0], [1, 0], [2, 1]),
        ...board('g. .. bL rL g. ..', 'r. .. b. .. rI bL', 'bI g. .. gL .. r.', '.. bC rL .. b. g.'),
        walkers: [W(1, 1, 0, 1, 1, 0), W(2, 1, 1, 1, 0, 1), W(3, 2, 2, 1, 0, 3)],
      },
    },
  ];
})();

