// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ---- top layer: telegraphs, tokens, hubs, golem, ink ---- */
const gDim = el('path', { 'fill-rule': 'evenodd', fill: '#0d0811', opacity: 0.34 }, tp),
  gHub = G(tp),
  gTele = G(tp),
  gMark = G(tp),
  gTok = G(tp),
  gZone = G(tp),
  gGol = G(tp),
  gAir = G(tp),
  gInk = el('g', { id: 'ink' }, tp),
  gHit = G(tp);
const HUB = SEAT.slice(0, 4).map(([x, y]) => {
  const g = el('g', { transform: `translate(${f1(x)} ${f1(y)})` }, gHub);
  el('path', { class: 'cog', d: gear(0, 0, 36.5, 14, 0.17), fill: '#0b070d' }, g);
  el('circle', { class: 'hole', r: 6.5, fill: '#cdb894' }, g);
  return g;
});
const heartHub = G(gHub);
el('path', { d: hex(s * 0.95), fill: '#0b070d' }, heartHub);
const heartLit = el('path', { d: hex(s * 0.84), fill: '#f2e6cf' }, heartHub),
  heartGlow = el('circle', { r: 60, fill: 'url(#halo)', opacity: 0 }, heartHub),
  snow = G(heartHub),
  flameG = G(heartHub);
const LITR = SEAT.map((_, z) =>
    el(
      'path',
      { d: SIX.map((i) => hex(s * 1.075, 0, ...CP[Sim.cellAt(z, i)])).join(''), fill: '#ffd98f', opacity: 0 },
      gLit,
    ),
  ),
  LITH = SEAT.map(
    ([x, y], z) => SIX.map((i) => hex(s * 1.03, 0, ...CP[Sim.cellAt(z, i)])).join('') + hex(s * 0.9, 0, x, y),
  ),
  golem = golemDisc(gGol);
const ZR = (z) => (z < 4 ? s * 2.95 : s * 2.74);
let gpos = [0, 0],
  gk = 1,
  zr = ZR(0),
  zc = [0, 0];
function putGolem(p = gpos, k = gk) {
  gpos = p;
  gk = k;
  golem.g.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${f1(k * 100) / 100})`);
}
/** the zone is the ring's own hexes: gold in the joints between them, the rest of the board a step darker */
function putZone(c = zc, r = zr) {
  zc = c;
  zr = r;
  let z = SEAT.findIndex(([x, y]) => Math.hypot(x - c[0], y - c[1]) < 2);
  const k = z < 0 ? 0 : Math.max(0, Math.min(1, (r - 36) / (ZR(z) - 36)));
  LITR.forEach((n, i) => n.setAttribute('opacity', i === z ? f1(k * 10) / 10 : 0));
  gDim.setAttribute('d', 'M-1200 -1200H1200V1200H-1200Z' + (z < 0 ? '' : LITH[z]));
  gDim.style.fillOpacity = z < 0 ? 0.5 : 0.5 + 0.5 * k;
}
/** every ring has exactly one Sleeper or Daimon, so its hub shows which: closed lids for a Sleeper, a black crowned eye on lit glass for a Daimon. Dim = doesn't act this turn */
const HUBW = HUB.map((g) => G(g)),
  DIM = ['#5f4378', '#356b74', '#756a26'];
const MASKS = /* @art MASKS */ null,
  MK = [2, 2, 1];
function mask(p, e, x, y, size) {
  const g = el('g', { transform: `translate(${f1(x)} ${f1(y)}) scale(${size / 200})` }, p);
  g.innerHTML = MASKS['PCY'[e] + MK[e]].rest;
  g.dataset.dm = 'PCY'[e] + MK[e];
  return g;
}
/** every movement is a list of poses on twos. pose(g, 'hit2') swaps the drawing, the node stays */
const pose = (g, p) => {
  const n = MASKS[g.dataset.dm];
  if (n && g.dataset.p !== p) {
    g.innerHTML = n[p];
    g.dataset.p = p;
  }
};
/** rising out of the black water, its own feeling first, then the resting face. q: a group centred on 0,0; r: its radius */
async function rise(q, key, r = 112) {
  const e = 'PCY'.indexOf(key[0]),
    id = 'rs' + ++uidG,
    wl = r * 0.64,
    k = (r * 1.5) / 200,
    defs = el('defs', {}, q);
  defs.innerHTML = `<clipPath id="${id}u"><rect x="${-r * 1.6}" y="${-r * 1.6}" width="${r * 3.2}" height="${r * 1.6 + wl}"/></clipPath><clipPath id="${id}d"><rect x="${-r * 1.6}" y="${wl}" width="${r * 3.2}" height="${r * 1.6}"/></clipPath><radialGradient id="${id}g"><stop offset="0" stop-color="${LIT[e]}" stop-opacity=".55"/><stop offset="1" stop-color="${LIT[e]}" stop-opacity="0"/></radialGradient>`;
  el('rect', { x: -r * 1.6, y: -r * 1.6, width: r * 3.2, height: r * 1.6 + wl, fill: '#33253f' }, q);
  el('rect', { x: -r * 1.6, y: wl, width: r * 3.2, height: r * 1.6, fill: '#0a0610' }, q);
  const halo = el('ellipse', { cy: 0, rx: r * 0.95, ry: r * 0.85, fill: `url(#${id}g)`, opacity: 0 }, q),
    dn = el('g', { 'clip-path': `url(#${id}d)`, opacity: 0.3 }, q),
    up = el('g', { 'clip-path': `url(#${id}u)` }, q),
    A = G(up),
    B = G(dn),
    wave = el('g', { fill: 'none', stroke: LIT[e], 'stroke-linecap': 'round' }, q),
    drip = el('g', { stroke: LIT[e], 'stroke-linecap': 'round', 'stroke-width': 2.4, opacity: 0.7 }, q);
  for (const g of [A, B]) g.dataset.dm = key;
  const put = (p, y, x = 0, s = 1) => {
    pose(A, p);
    pose(B, p);
    A.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(${(k * s).toFixed(3)})`);
    B.setAttribute(
      'transform',
      `translate(${f1(x * 0.6)} ${f1(y + 3)}) scale(${(k * s * 1.04).toFixed(3)} ${(k * s).toFixed(3)})`,
    );
  };
  const rings = (f, w) => {
    clear(wave);
    for (let i = 0; i < 3; i++) {
      const u = (f * 0.09 + i / 3) % 1,
        rx = w * 0.35 + u * r * 0.8;
      el(
        'ellipse',
        { cy: wl, rx: f1(rx), ry: f1(rx * 0.13), 'stroke-width': f1(3 * (1 - u) + 0.6), opacity: f1(0.75 * (1 - u)) },
        wave,
      );
    }
  };
  const drops = (f, n) => {
    clear(drip);
    for (let i = 0; i < n; i++) {
      const x = ((((i * 37) % 90) - 45) * r) / 100,
        y = (((f * 17 + i * 29) % 70) * r) / 100 - r * 0.2;
      if (y < wl - 8) el('path', { d: `M${f1(x)} ${f1(y)}v${4 + (i % 3) * 3}` }, drip);
    }
  };
  let F = 0;
  const run2 = (ms, d) =>
    anim(ms, (t) => {
      F++;
      d(t);
    });
  put('shut', r * 1.75);
  await run2(330, (t) => {
    rings(F, 20 + 30 * t);
    halo.setAttribute('opacity', f1(0.5 * t));
  });
  await run2(520, (t) => {
    put('shut', mix(r * 1.5, r * 0.52, out(t)));
    rings(F, 60);
    drops(F, 7);
  });
  await run2(250, (t) => {
    put('wake', mix(r * 0.52, r * 0.18, t));
    rings(F, 60);
    drops(F, 5);
    halo.setAttribute('opacity', f1(0.5 + 0.3 * t));
  });
  await run2(250, (t) => {
    put('feel1', mix(r * 0.18, -r * 0.12, out(t)));
    rings(F, 60);
    drops(F, 2);
  });
  kick(0.8);
  await run2(key[0] === 'C' ? 760 : 560, (t) => {
    const sh = key[0] === 'C' ? 0 : (F % 2 ? 2.2 : -2.2) * (1 - t * 0.6);
    put('feel2', -r * 0.15, sh, 1 + (key[0] === 'C' ? 0.07 * Math.sin(t * 3.14) : 0.06));
    rings(F * (key[0] === 'C' ? 0.6 : 1.5), 60);
    drops(F, 0);
    halo.setAttribute('opacity', f1(1 - 0.4 * t));
  });
  await run2(170, () => {
    put(key[0] === 'C' ? 'wake' : 'feel1', -r * 0.1);
    rings(F, 60);
  });
  await run2(250, () => {
    put('rest', -r * 0.06);
    rings(F, 60);
  });
}
/** it leaves its hub, does its own thing to the hex, and comes back. Resolves at the moment it lands; .back when it is home */
function strike(e, w, cell, guarded) {
  const z = (cell / 6) | 0,
    from = gpos && V.zone === z ? [SEAT[z][0] + OUT[z][0], SEAT[z][1] + OUT[z][1]] : SEAT[z],
    c = CP[cell],
    big = V.zone === z ? 44 : 57,
    g = mask(gAir, w.col, from[0], from[1], big),
    slow = w.col === 1 ? 1.35 : 1,
    at = (u, k, p) => {
      pose(g, p);
      g.setAttribute(
        'transform',
        `translate(${f1(mix(from[0], c[0], u))} ${f1(mix(from[1], c[1], u))}) scale(${f1(big * k) / 200})`,
      );
    };
  const hide = V.zone === z ? gOut : HUBW[z];
  hide.style.opacity = 0;
  let home;
  const hit = (async () => {
    await anim(190 * slow, (t) => at(-0.22 * out(t), 1 + 0.06 * t, 'hit1'));
    await anim(150 * slow, (t) => at(mix(-0.22, guarded ? 0.42 : 0.74, t * t), mix(1.06, 1.3, t), 'hit2'));
    thud(guarded ? 2 : 4);
  })();
  return Object.assign(hit, {
    back: hit.then(async () => {
      await anim(170 * slow, (t) => at(guarded ? 0.42 - 0.14 * t : 0.78, 1.3, 'hit3'));
      await anim(230 * slow, (t) =>
        at(mix(guarded ? 0.28 : 0.78, 0, out(t)), mix(1.3, 1, t), t < 0.5 ? 'hit3' : 'rest'),
      );
      g.remove();
      hide.style.opacity = '';
    }),
  });
}
setInterval(() => {
  if (RM || busy) return;
  const L = [...document.querySelectorAll('#top g[data-dm]')];
  const g = L[(Math.random() * L.length) | 0];
  if (!g) return;
  if (Math.random() < 0.22 && g.dataset.dm[0] !== 'Y') {
    const seq =
      g.dataset.dm[0] === 'P'
        ? [
            ['yawn1', 220],
            ['yawn2', 820],
            ['yawn1', 160],
            ['yawn3', 260],
          ]
        : [
            ['wake', 300],
            ['feel1', 260],
            ['feel2', 900],
            ['feel1', 240],
          ];
    let i = 0;
    (function step() {
      if (!g.isConnected) return;
      if (i >= seq.length || busy) return pose(g, 'rest');
      pose(g, seq[i][0]);
      setTimeout(step, seq[i++][1]);
    })();
    return;
  }
  pose(g, 'blink');
  setTimeout(() => g.isConnected && pose(g, 'rest'), 'C' === g.dataset.dm[0] ? 420 : 170);
}, 2600);
const acts = (w) => w.daimon || V.turn % 2 === 0;
function eyeOn(g, w, r) {
  if (w.daimon) {
    mask(g, w.col, 0, 0, r * 2.12);
    return;
  }
  const on = acts(w);
  el('path', { d: hex(r, 30), fill: '#06040a' }, g);
  el(
    'path',
    {
      d: hex(r * 0.82, 30),
      fill: 'none',
      stroke: on ? LIT[w.col] : DIM[w.col],
      'stroke-width': r * (on ? 0.15 : 0.09),
    },
    g,
  );
  if (!on) {
    sign(g, 'sleeper', 0, 0, r * 1.14, '#857b86', 10.5);
    return;
  }
  const c = LIT[w.col],
    k = r / 27,
    q = G(g);
  q.setAttribute('transform', `scale(${k.toFixed(3)})`); // awake: one colour and black, nothing shines through
  el(
    'path',
    {
      d: 'M-15.500 2C-8 -9.500 8 -9.500 15.500 2C8 12 -8 12 -15.500 2Z',
      fill: '#06040a',
      stroke: c,
      'stroke-width': 2.8,
      'stroke-linejoin': 'round',
    },
    q,
  );
  el('circle', { cy: 1.2, r: 5.8, fill: c }, q);
  el('ellipse', { cy: 1.2, rx: 1.7, ry: 4.6, fill: '#06040a' }, q);
  el(
    'path',
    {
      d: 'M-10.500 -8L-12.500 -11.500M0 -11.500V-15.500M10.500 -8L12.500 -11.500',
      stroke: c,
      'stroke-width': 2.6,
      'stroke-linecap': 'round',
    },
    q,
  );
}
const gOut = el('g', {}, null),
  OUT = [
    [58.5, -101.3],
    [117, 0],
    [-58.5, 101.3],
    [-117, 0],
  ];
gTele.parentNode.insertBefore(gOut, gTele);
function hubs() {
  HUB.forEach((h, z) => {
    h.querySelector('.hole').style.display = V.walkers.some((q) => q.ring === z) ? 'none' : '';
  });
  clear(gOut);
  {
    const z = V.zone,
      w = z >= 0 && z < 4 && V.walkers.find((q) => q.ring === z);
    if (w) {
      const [x, y] = SEAT[z],
        [a, b] = OUT[z],
        g = el('g', {}, gOut);
      el('path', { d: `M${f1(x)} ${f1(y)}L${f1(x + a)} ${f1(y + b)}`, stroke: '#0a0610', 'stroke-width': 9 }, g);
      el('path', { d: `M${f1(x)} ${f1(y)}L${f1(x + a)} ${f1(y + b)}`, stroke: LIT[w.col], 'stroke-width': 3 }, g);
      const k = el('g', { transform: `translate(${f1(x + a)} ${f1(y + b)})` }, g);
      if (w.daimon) el('circle', { r: 25, fill: '#0a0610', stroke: LIT[w.col], 'stroke-width': 2.5 }, k);
      eyeOn(k, w, w.daimon ? 20 : 23);
    }
  }
  HUBW.forEach((h, z) => {
    clear(h);
    const w = V.walkers.find((q) => q.ring === z);
    if (w) {
      eyeOn(h, w, 27);
      h.setAttribute('opacity', 1);
    }
  });
}
const TOK = []; // walker badges
function badge(i) {
  const w = V.walkers[i];
  let g = TOK[i];
  if (!g) g = TOK[i] = G(gTok);
  clear(g);
  el('path', { d: hex(14, 30), fill: '#0b070d' }, g);
  el('path', { d: hex(9.5, 30), fill: LIT[w.col] }, g);
  return g;
}
/* the badge sits on the side of its own hub: at a corner it could lie inside a neighbour ring's circle */
const tokAt = (c) => {
    const [x, y] = CP[c],
      [u, v] = SEAT[(c / 6) | 0],
      d = Math.hypot(u - x, v - y);
    return [x + ((u - x) / d) * 27, y + ((v - y) / d) * 27];
  },
  putTok = (i, p, k = 1) => TOK[i].setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${k})`);
const nextCell = (w) => w.ring * 6 + Sim.WALK[w.ring][w.ptr];
function telegraph() {
  hubs();
  clear(gTele);
  V.walkers.forEach((w) => {
    const c = nextCell(w),
      [x, y] = CP[c],
      soon = acts(w),
      full = V.e[c] >= 0 || V.m[c] >= 0,
      g = el('g', {}, gTele);
    if (!soon) {
      const R0 = s * 0.72;
      el(
        'path',
        {
          d: hexp(x, y, R0)
            .map((p, i, a) => {
              const q = a[(i + 1) % 6],
                r = a[(i + 5) % 6],
                m = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k],
                A = m(p, r, 0.2),
                B = m(p, q, 0.2);
              return `M${f1(A[0])} ${f1(A[1])}L${f1(p[0])} ${f1(p[1])}L${f1(B[0])} ${f1(B[1])}`;
            })
            .join(''),
          fill: 'none',
          stroke: '#0a0610',
          'stroke-width': 6.5,
          'stroke-linecap': 'round',
          opacity: 0.55,
        },
        g,
      );
      const n = g.firstChild.cloneNode();
      n.setAttribute('stroke', full ? LIT[w.col] : DIM[w.col]);
      n.setAttribute('stroke-width', 2.6);
      n.setAttribute('opacity', full ? 0.6 : 1);
      g.appendChild(n);
      return;
    }
    if (!full) el('path', { d: hex(s * 0.86, 0, x, y), fill: '#120d15', opacity: 0.8 }, g);
    if (full)
      el('path', { d: hex(s * 0.73, 0, x, y), fill: 'none', stroke: '#120d15', 'stroke-width': 7, opacity: 0.55 }, g);
    el(
      'path',
      { d: hex(s * 0.73, 0, x, y), fill: 'none', stroke: LIT[w.col], 'stroke-width': 3.6, 'stroke-dasharray': '10 8' },
      g,
    );
    if (full) {
      if (w.daimon) mask(g, w.col, x - 21, y + 20, 31);
      else {
        el('circle', { cx: x - 20, cy: y + 21, r: 13.5, fill: '#120a18' }, g);
        sign(g, 'sleeper', x - 20, y + 21, 22, LIT[w.col], 12);
      }
    } else if (w.daimon) mask(g, w.col, x, y, 42);
    else sign(g, 'sleeper', x, y, 40, LIT[w.col], 8.5);
    if (two(c) && V.e[c] !== w.col) g.setAttribute('opacity', 0.38);
    if (w.daimon && w.ring !== V.zone && V.m[c] >= 0) scribble(g, cross(x, y, 17), { col: '#ff6a3a', w: 4 });
  });
}
