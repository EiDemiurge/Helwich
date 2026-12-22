// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ---- slides (lapides) ---- */
const cd = $('cards'),
  CARD = {},
  SLOT = [
    { x: 0, y: 0, a: -1, k: 0.9 },
    { x: 192, y: 30, a: 2, k: 0.68 },
    { x: 340, y: 34, a: 3, k: 0.68 },
  ],
  SHADE = [0, 0.14, 0.14], // the two that wait are read as much as the front one: Push brings up either
  cs = 31,
  cq = (i, z = cs) => ctr(...DIRS[i], z);
function card(id) {
  // a lantern slide: black frame, paper, lit cells, somebody in the middle
  const st = V.stones[id],
    g = el('g', { class: 'slide' }, cd),
    n = { id, g, cells: [], st };
  el(
    'path',
    {
      d: 'M32 0H168A32 32 0 0 0 200 32V246A26 26 0 0 0 174 272H26A26 26 0 0 0 0 246V32A32 32 0 0 0 32 0Z',
      fill: '#0b070d',
    },
    g,
  );
  el(
    'path',
    {
      d: 'M42 10H158A34 34 0 0 0 190 42V238A28 28 0 0 0 166 262H34A28 28 0 0 0 10 238V42A34 34 0 0 0 42 10Z',
      fill: 'url(#sheetP)',
    },
    g,
  );
  el(
    'path',
    {
      d: 'M42 10H158A34 34 0 0 0 190 42V238A28 28 0 0 0 166 262H34A28 28 0 0 0 10 238V42A34 34 0 0 0 42 10Z',
      fill: 'url(#parch)',
      stroke: '#1d1418',
      'stroke-width': 3,
    },
    g,
  );
  n.halo = el('circle', { cx: 100, cy: 138, r: 125, fill: 'url(#halo)', opacity: 0.75 }, g);
  const b = el('g', { transform: 'translate(100 138)' }, g);
  SIX.forEach((i) => {
    const [x, y] = cq(i);
    el('path', { d: hex(cs * 0.97, 0, x, y), fill: '#100c12' }, b);
    el('path', { d: hex(cs * 0.87, 0, x, y), fill: '#2a2a28' }, b);
  });
  const o = G(b);
  el('path', { d: hex(cs * 0.97), fill: '#0b070d' }, o);
  el('path', { d: hex(cs * 0.84), fill: `url(#g${st.cols[0]})` }, o);
  el('circle', { r: 23, fill: '#fff3da', opacity: 0.62 }, o);
  el(
    'path',
    {
      d: SIX.map((k) => {
        const a = (k * 60 * Math.PI) / 180;
        return `M${f1(16 * Math.cos(a))} ${f1(16 * Math.sin(a))}L${f1(24 * Math.cos(a))} ${f1(24 * Math.sin(a))}`;
      }).join(''),
      stroke: '#0e0c10',
      'stroke-width': 1.6,
    },
    o,
  );
  const c = el('g', { 'clip-path': 'url(#hexClip)', transform: 'scale(.72)' }, o);
  sleeper(c, 0, 6, 0.205, '#0e0c10', '#f2e6cf', 8);
  Sim.SHAPE[st.seal].forEach((j, k) => {
    const h = G(b),
      p = el('path', { d: hex(cs * 0.97), fill: '#100c12' }, h),
      q = el('path', { d: hex(cs * 0.87), fill: st.cols[k] >= 0 ? `url(#g${st.cols[k]})` : '#2a2a28' }, h);
    const m = G(b);
    if (st.metals[k] >= 0) sign(m, st.metals[k], 0, 0, 33, INK, 10.5);
    n.cells.push({ j, h, m });
  });
  n.tally = G(g);
  n.shade = el(
    'path',
    {
      d: 'M32 0H168A32 32 0 0 0 200 32V246A26 26 0 0 0 174 272H26A26 26 0 0 0 0 246V32A32 32 0 0 0 32 0Z',
      fill: '#0b0612',
      opacity: 0,
      'pointer-events': 'none',
      style: 'transition:opacity .25s',
    },
    g,
  );
  n.fire = G(g);
  CARD[id] = n;
  tally(n);
  turnStone(n, 0);
  return n;
}
function tally(n) {
  clear(n.tally);
  const c = V.stones[n.id].cycled;
  for (let i = 0; i < Math.min(c, 9); i++)
    el(
      'path',
      { d: `M${36 + i * 9} 231l2.500 -${10}`, stroke: '#c9b08a', 'stroke-width': 2.4, 'stroke-linecap': 'round' },
      n.tally,
    );
}
function turnStone(n, deg) {
  if (!n) return;
  n.deg = deg;
  for (const c of n.cells) {
    const p = spin(cq(c.j), [0, 0], deg);
    c.h.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(deg)})`);
    c.m.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])})`);
  }
}
function putCard(n, p) {
  n.p = p;
  n.g.setAttribute(
    'transform',
    `translate(${f1(p.x)} ${f1(p.y)}) rotate(${f1(p.a)} ${f1(100 * p.k)} ${f1(136 * p.k)}) scale(${p.k})`,
  );
}
const slotP = (i) => {
  const q = SLOT[Math.min(i, 2)],
    l = i > 2;
  return { x: CO[0] + q.x + (l ? 120 : 0), y: CO[1] + q.y + (l ? 330 : 0), a: q.a, k: q.k };
};
const gone = (n, d = 1) => ({ x: n.p.x - 30 * d, y: LAY[lay].H + 60, a: n.p.a - 9 * d, k: n.p.k });
const tweenCard = (n, to, ms = 260, e = out) => {
  const a = n.p;
  return anim(ms, (t) => {
    const u = e(t);
    putCard(n, { x: mix(a.x, to.x, u), y: mix(a.y, to.y, u), a: mix(a.a, to.a, u), k: mix(a.k, to.k, u) });
  });
};
const dropCard = (id) => {
  const n = CARD[id];
  if (n) {
    n.g.remove();
    delete CARD[id];
  }
};
const up = (st) => [st.front, ...st.draw.slice(-2).reverse()].filter(Boolean);
function cardsTo(ids, ms = 260) {
  // front first; keeps nodes, so the next slide visibly steps forward
  for (const id of Object.keys(CARD)) if (!ids.includes(+id)) dropCard(id);
  const ps = [];
  ids
    .slice()
    .reverse()
    .forEach((id) => {
      const i = ids.indexOf(id);
      let n = CARD[id];
      if (!n) {
        n = card(id);
        putCard(n, slotP(3));
      }
      cd.appendChild(n.g);
      n.g.setAttribute('class', 'slide ' + (i ? 'next' : 'front'));
      n.g.style.opacity = 1;
      n.halo.setAttribute('opacity', i ? 0.12 : 0.8);
      n.shade.setAttribute('opacity', SHADE[i] ?? 0.5);
      tally(n);
      if (i) turnStone(n, 0);
      ps.push(tweenCard(n, slotP(i), ms));
    });
  cd.appendChild(TURN);
  TURN.style.display = ids.length ? '' : 'none';
  return Promise.all(ps);
}
const TURN = G(cd);
for (const [d, x] of [
  [-1, 0],
  [1, 1],
]) {
  const g = el(
    'g',
    {
      class: 'turner',
      role: 'button',
      tabindex: 0,
      'aria-label': d < 0 ? 'Turn the stone left' : 'Turn the stone right',
    },
    TURN,
  );
  el('circle', { r: 21, fill: '#0b070d', stroke: '#6b5a3f', 'stroke-width': 2 }, g);
  sign(g, d < 0 ? 'ccw' : 'cw', 0, 0, 25, '#ffd39a', 10);
  drawnCap(g, d * 19, -19, d < 0 ? 'Q' : 'E');
  g.onclick = () => turn(d);
  g.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      turn(d);
    }
  };
  TURN[d] = g;
}
let turning = 0;
function turn(d) {
  if (busy || S.phase !== 'play' || !S.front) return;
  rot = (rot + d + 6) % 6;
  const n = CARD[S.front],
    a = n.deg,
    b = Math.round(a / 60) * 60 + d * 60,
    me = ++turning;
  anim(200, (t) => {
    if (me === turning || t === 1) turnStone(n, me === turning ? mix(a, b, back(t)) : n.deg);
    if (t === 1 && me === turning) turnStone(n, b);
  });
  labels();
  if (pv && ['cycle', 'burn'].includes(pv.type)) preview({ ...pv, rot });
  else preview({ type: 'cycle', rot });
}
