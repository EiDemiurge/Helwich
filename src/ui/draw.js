// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ DRAWING: geometry, icons, light, small paper things ============ */
const $ = (id) => document.getElementById(id),
  NS = 'http://www.w3.org/2000/svg',
  SIX = Sim.SIX,
  HEART = Sim.HEART;
const el = (t, a = {}, p) => {
  const n = document.createElementNS(NS, t);
  for (const k in a) if (a[k] != null) n.setAttribute(k, a[k]);
  if (p) p.appendChild(n);
  return n;
};
const clear = (n) => {
  while (n.firstChild) n.firstChild.remove();
};
const s = 42,
  Q3 = Math.sqrt(3),
  DIRS = [
    [0, -1],
    [1, -1],
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
  ],
  SEATQ = [
    [0, -2],
    [2, -1],
    [0, 2],
    [-2, 1],
    [0, 0],
  ];
const ctr = (q, r, z = s) => [1.5 * z * q, z * Q3 * (r + q / 2)],
  SEAT = SEATQ.map((a) => ctr(...a));
const CP = Array.from({ length: 24 }, (_, c) => {
  const z = SEATQ[(c / 6) | 0],
    d = DIRS[c % 6];
  return ctr(z[0] + d[0], z[1] + d[1]);
});
const f1 = (n) => Math.round(n * 10) / 10,
  P = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
const hexp = (x, y, r, rot = 0) =>
  SIX.map((k) => [
    x + r * Math.cos(((k * 60 + rot) * Math.PI) / 180),
    y + r * Math.sin(((k * 60 + rot) * Math.PI) / 180),
  ]);
const hex = (r, rot = 0, x = 0, y = 0) => P(hexp(x, y, r, rot));
const circ = (x, y, r) =>
  `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
const spin = ([x, y], [cx, cy], deg, k = 1) => {
  const a = (deg * Math.PI) / 180,
    c = Math.cos(a),
    d = Math.sin(a);
  x -= cx;
  y -= cy;
  return [cx + k * (x * c - y * d), cy + k * (x * d + y * c)];
};
const rng = (seed) => {
  let x = (seed * 7919 + 13) >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
};
const gear = (x, y, R, n, d) =>
  P(
    Array.from({ length: n * 4 }, (_, i) => {
      const a = (i * Math.PI) / (n * 2),
        r = R * (i % 4 < 2 ? 1 : 1 - d);
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    }),
  );
const GEL = ['#a63fe0', '#35bfd0', '#e6d21c'],
  LIT = ['#c77dff', '#7fe9f5', '#f7ea4e'],
  INK = '#120a18';
const ESS = ['Purple', 'Cyan', 'Yellow'],
  MET = ['Lead', 'Iron', 'Copper', 'Gold'],
  RINGS = ['north', 'east', 'south', 'west'];
/* signs: stroke paths in a 100 box, from the Laterna icon board */
const GL = [
  'M36 10V66M22 26H52M36 46C46 33 68 38 65 56C62 70 50 74 57 90',
  'M42 36A22 22 0 1 0 42.1 36ZM58 43L82 18M62 18H82V38',
  'M50 12A21 21 0 1 0 50.1 12ZM50 54V92M33 73H67',
  'M50 16A34 34 0 1 0 50.1 16ZM50 46A4 4 0 1 0 50.1 46Z',
];
const hx = (x, y, r) => hex(r, 0, x, y),
  IC = {
    move: ['M20 70A30 34 0 0 1 78 62M62 56L79 64L86 46', circ(20, 80, 8)],
    cw: ['M79 40A32 32 0 1 0 82 58M86 22L80 41L61 36', hx(50, 51, 12)],
    ccw: ['M21 40A32 32 0 1 1 18 58M14 22L20 41L39 36', hx(50, 51, 12)],
    open: ['M40 14L12 32V68L40 86ZM60 14L88 32V68L60 86Z', circ(50, 50, 6)],
    purge: ['M24 58V76L50 92L76 76V58M33 54C26 42 41 36 33 20M50 66C43 46 58 34 50 10M67 54C60 42 75 36 67 20', ''],
    spill: [
      'M59.6 34.2L46.2 49L26.6 44.9L20.4 25.8L33.8 11L53.4 15.1ZM16 92H86',
      'M64 48C78 66 78 80 64 82C50 80 50 66 64 48Z',
    ],
    dissolve: [
      'M22 52V36L50 18L78 36V52Z',
      circ(28, 64, 5) + circ(50, 62, 5) + circ(72, 64, 5) + circ(38, 77, 4) + circ(62, 78, 4) + circ(50, 90, 3),
    ],
    burn: [
      'M50 6C60 30 82 40 78 64C76 82 64 93 50 93C36 93 24 82 22 64C20 50 34 44 36 30C44 36 48 26 50 6Z',
      hx(50, 68, 14),
    ],
    pass: ['M14 44C26 84 72 86 84 52M68 56L85 50L92 68', hx(50, 26, 15)],
    freeze: [
      'M50 6V94M12 28L88 72M12 72L88 28M38 14L50 26L62 14M38 86L50 74L62 86M14 42L30 38L26 22M86 58L70 62L74 78M14 58L30 62L26 78M86 42L70 38L74 22',
      '',
    ],
    heat: ['', 'M50 6C60 30 82 40 78 64C76 82 64 93 50 93C36 93 24 82 22 64C20 50 34 44 36 30C44 36 48 26 50 6Z'],
    sleeper: ['M8 42C26 70 74 70 92 42M22 58L14 72M40 66L36 82M60 66L64 82M78 58L86 72', ''],
    daimon: ['M4 52L24 34L30 14L44 28L58 8L64 28L84 18L80 38L96 52L76 68L50 76L24 68Z', circ(50, 48, 10)],
  };
const icon = (n, w = 9) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${IC[n][0]}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${IC[n][1]}" fill="currentColor"/></svg>`;
function sign(p, n, x, y, size, col, w = 9) {
  const g = el('g', { transform: `translate(${f1(x - size / 2)} ${f1(y - size / 2)}) scale(${size / 100})` }, p);
  const [a, b] = typeof n === 'number' ? [GL[n], ''] : IC[n];
  if (a)
    el(
      'path',
      { d: a, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      g,
    );
  if (b) el('path', { d: b, fill: col }, g);
  return g;
}
function flakeD(R) {
  const xy = (r, a) => [r * R * Math.cos((a * Math.PI) / 180), r * R * Math.sin((a * Math.PI) / 180)],
    prof = [
      [1, 0],
      [0.94, 5],
      [0.8, 4.5],
      [0.84, 13],
      [0.7, 11],
      [0.64, 17],
      [0.74, 21],
      [0.6, 25],
      [0.56, 30],
    ];
  let p = [],
    d = '';
  for (const k of SIX) {
    p.push(
      ...prof.map(([r, a]) => xy(r, k * 60 + a)),
      ...prof
        .slice(1, -1)
        .reverse()
        .map(([r, a]) => xy(r, (k + 1) * 60 - a)),
    );
  }
  d = P(p);
  for (const h of [
    [
      [0.7, 0],
      [0.62, 4.5],
      [0.5, 0],
    ],
    [
      [0.4, 0],
      [0.34, 9],
      [0.26, 0],
    ],
    [
      [0.5, 18],
      [0.47, 30],
      [0.36, 30],
      [0.4, 20],
    ],
    [
      [0.27, 30],
      [0.18, 16],
      [0.16, 30],
    ],
  ])
    for (const k of SIX) for (const m of [1, -1]) d += P(h.map(([r, a]) => xy(r, k * 60 + a * m)));
  return d;
}
/* ---- stand-in figures ---- */
const SLEEPER =
    'M-8 -470C-34 -474 -46 -448 -40 -422C-36 -404 -26 -396 -22 -386C-48 -378 -62 -358 -66 -320L-72 -268H70L64 -322C60 -358 44 -378 18 -386C20 -396 32 -400 34 -420C36 -450 18 -470 -8 -470Z',
  LIDS = 'M-30 -432C-24 -424 -14 -424 -8 -432M6 -432C12 -424 20 -424 26 -432';
function sleeper(p, x, y, k, fill = '#0e0c10', lids = '#f2e6cf', w = 4.5) {
  const g = el('g', { transform: `translate(${f1(x + k)} ${f1(y + k * 372)}) scale(${k})` }, p);
  el('path', { d: SLEEPER, fill }, g);
  el('path', { d: LIDS, fill: 'none', stroke: lids, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
  return g;
}
/** the golem's cut-in: a lit disc cut sharply out of the black, one silhouette inside */
let uidG = 0;
function golemDisc(p) {
  const g = el('g', {}, p);
  el('circle', { r: 39.5, fill: '#0a0610' }, g);
  const d = el('circle', { r: 35.8, fill: 'url(#discLit)' }, g),
    c = el('g', { 'clip-path': 'url(#discClip)' }, g),
    b = el('g', {}, c),
    art = el('g', { class: 'gart' }, b);
  const o = {
    g,
    body: b,
    disc: d,
    look(k = GK, flip = 1) {
      art.setAttribute('transform', `translate(0 4.4) scale(${0.364 * flip} .364)`);
      art.innerHTML = GOLEMS[k].replaceAll('gx' + k, 'gx' + k + (uidG += 1));
      d.setAttribute('fill', `url(#${GBG === 'night' ? 'discNight' : 'discLit'})`);
    },
    pose(rot = 0, k = 1, dx = 0, dy = 0) {
      b.setAttribute(
        'transform',
        `translate(${f1(dx)} ${f1(dy)}) rotate(${f1(rot)} 0 24) scale(${k} ${f1((2 - k) * 100) / 100})`,
      );
    },
  };
  o.look();
  return o;
}
const GOLEMS = /* @art GOLEMS */ null;
let GK = 'B',
  GBG = 'night';
/* ---- Faust's hand: a wobbly line drawn twice, the two versions alternate ---- */
let handSeed = 1;
function handD(pts, r, j = 1.7) {
  const q = pts.map(([x, y]) => [x + (r() - 0.5) * j * 2, y + (r() - 0.5) * j * 2]);
  let d = `M${f1(q[0][0])} ${f1(q[0][1])}`;
  for (let i = 0; i < q.length - 1; i++) {
    const a = q[i - 1] || q[i],
      b = q[i],
      c = q[i + 1],
      e = q[i + 2] || c;
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d;
}
function scribble(p, lines, o = {}) {
  const g = el(
      'g',
      {
        class: 'ln',
        stroke: o.col,
        style:
          (o.col ? 'stroke:' + o.col + ';' : '') +
          (o.w ? 'stroke-width:' + o.w + ';' : '') +
          (o.op ? 'opacity:' + o.op : ''),
      },
      p,
    ),
    r = rng(handSeed++);
  for (const v of ['v1', 'v2']) el('path', { class: v, d: lines.map((l) => handD(l, r, o.j)).join('') }, g);
  return g;
}
const hexLoop = (x, y, r) => {
  const h = hexp(x, y, r),
    m = [];
  h.forEach((a, i) => {
    const b = h[(i + 1) % 6];
    m.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  });
  m.push(h[0], [(h[0][0] + h[1][0]) / 2 + 2, (h[0][1] + h[1][1]) / 2 - 2]);
  return m;
};
const hatch = (x, y, r) => {
  const o = [];
  for (let i = -3; i <= 3; i++) {
    const yy = (i * r) / 4.1,
      w = Math.min(r * 0.8, ((r * Q3) / 2 - Math.abs(yy)) * 0.58 + r * 0.32);
    o.push([x + (i % 2 ? w : -w), y + yy - 2], [x + (i % 2 ? -w : w), y + yy + 2]);
  }
  return o;
};
const arrow = (pts, k = 13) => {
  const n = pts.length,
    b = pts[n - 1],
    a = pts[n - 2],
    t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return [
    pts,
    [
      [b[0] - k * Math.cos(t - 0.6), b[1] - k * Math.sin(t - 0.6)],
      b,
      [b[0] - k * Math.cos(t + 0.6), b[1] - k * Math.sin(t + 0.6)],
    ],
  ];
};
const arc = (c, r, a0, a1, n = 9) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  });
const cross = (x, y, r) => [
  [
    [x - r, y - r],
    [x + r, y + r],
  ],
  [
    [x + r, y - r],
    [x - r, y + r],
  ],
];
/* ---- time: everything that moves is drawn "on twos" ---- */
let FPS = 12,
  FAST = false;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) =>
  RM || FAST
    ? Promise.resolve()
    : new Promise((r) => {
        const me = run;
        setTimeout(() => me === run && r(), ms);
      });
function anim(ms, draw) {
  if (RM || FAST || ms <= 0) {
    draw(1, 1);
    return Promise.resolve();
  }
  const n = Math.max(1, Math.round((ms * FPS) / 1000)),
    step = ms / n;
  return new Promise((ok) => {
    let t0 = 0,
      last = 0;
    const me = run;
    const tick = (now) => {
      if (me !== run) return;
      /* the scene was changed: this film is cut */ if (!t0) t0 = now;
      const f = Math.min(n, Math.floor((now - t0) / step) + 1);
      if (f !== last) {
        last = f;
        draw(f / n, f);
      }
      if (now - t0 >= ms) ok();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
const out = (t) => 1 - (1 - t) ** 3,
  back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  mix = (a, b, t) => a + (b - a) * t;

