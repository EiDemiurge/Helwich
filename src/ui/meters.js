// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ---- columns ---- */
const cl = $('cols'),
  COL = {
    machine: { x: 72, lo: -3, hi: 9, marks: { 5: 'hot', 0: '' } },
    warmth: { x: 196, lo: -2, hi: 15, marks: { 0: 'freeze', '-2': 'stops' } },
  };
/* one scale for both: 26 px a degree from the same zero line, so the same number always stands at the same height and the tubes differ in length */
el('path', { class: 'col-both', d: 'M108 434H160', stroke: '#d0cbd4', 'stroke-width': 2, 'stroke-dasharray': '3 7', opacity: 0.6 }, cl);
for (const [k, c] of Object.entries(COL)) {
  c.y = (t) => 434 - t * 26;
  const g = el('g', { class: 'col-' + k }, cl),
    top = c.y(c.hi) - 10,
    t = (c.name = el(
      'text',
      { x: c.x, y: top - 16, 'font-size': 31, 'text-anchor': 'middle', style: 'font-family:var(--disp)' },
      g,
    ));
  t.textContent = k === 'machine' ? 'Machine' : 'Crucible';
  c.tube = el('rect', { x: c.x - 9, y: top, width: 18, height: 540 - top, fill: '#43384a' }, g);
  c.bar = el('rect', { x: c.x - 9, width: 18, fill: '#ffc277' }, g);
  c.bulb = el('circle', { cx: c.x, cy: 550, r: 22, fill: '#ffc277' }, g);
  c.num = el(
    'text',
    { x: c.x, y: 557, 'text-anchor': 'middle', 'font-size': 23, 'font-weight': 700, style: 'fill:#17110a' },
    g,
  );
  for (let v = c.lo; v <= c.hi; v++) {
    const mk = v in c.marks,
      y = f1(c.y(v));
    el(
      'path',
      {
        d: `M${c.x + 14} ${y}h${mk ? 18 : 8}` + (mk ? `M${c.x - 32} ${y}h18` : ''),
        stroke: '#d0cbd4',
        'stroke-width': mk ? 3.2 : 1.6,
        opacity: mk ? 1 : 0.75,
      },
      g,
    );
    if (c.marks[v]) {
      const h = el(
        'text',
        { x: c.x + 37, y: +y + 7, class: 'hand', 'font-size': 24, style: 'stroke-width:4px;opacity:.78' },
        g,
      );
      h.textContent = c.marks[v];
    }
  }
  c.ghost = el('path', { stroke: '#ff6a3a', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
  c.say = el('text', { class: 'hand', 'font-size': 33 }, g);
  c.q = Promise.resolve();
}
function putCol(k, v) {
  const c = COL[k],
    y = c.y(Math.max(c.lo - 0.4, v));
  c.v = v;
  c.bar.setAttribute('y', f1(y));
  c.bar.setAttribute('height', f1(552 - y));
  c.num.textContent = String(Math.round(v)).replace('-', '−');
  const col = k === 'machine' ? (v >= 5 ? '#ffd9a0' : v > 0 ? '#ffc277' : '#b6a5c1') : v <= 0 ? '#d2c0de' : '#ffc277';
  c.bar.setAttribute('fill', col);
  c.bulb.setAttribute('fill', col);
}
const colTo = (k, v, ms = 260) => {
  const c = COL[k];
  c.q = c.q.then(() => {
    const a = c.v;
    return anim(ms, (t) => putCol(k, t === 1 ? v : mix(a, v, back(t))));
  });
  return c.q;
};
/** the two notes a newcomer needs: what the Heart does this turn, what the front stone's seal does */
const hh = el('g', { id: 'hh' }, cl);
let hintsOn = true;
try {
  hintsOn = localStorage.getItem('helwich-hints') !== 'off';
} catch {}
stage.classList.toggle('hints', hintsOn);
const passes = () => {
  if (!Sim.learnt(S, 'pass')) return 0;
  let s = Sim.clone(S);
  for (let i = 0; i < 12 && s.phase === 'play' && s.front; i++) {
    if (s.warmth <= 0) return s.turn;
    s = Sim.apply(s, { type: 'pass' }).state;
  }
  return s.warmth <= 0 && s.phase !== 'over' ? s.turn : 0;
};
function explain(f) {
  clear(hh);
  $('why').innerHTML = '';
  if (!S || !hintsOn || S.phase !== 'play') return;
  f = f || Sim.forecast(S);
  const c = COL.warmth,
    a = c.v ?? S.warmth,
    b = f.warmth,
    d = b - a,
    ya = c.y(a),
    yb = c.y(Math.max(c.lo, b)),
    M = f.machine;
  const neg = (n) => String(Math.round(n)).replace('-', '−'),
    lines = S.open
      ? [
          d ? `Crucible ${d > 0 ? '+' : '−'}${Math.abs(d)} this turn` : 'The Crucible stays',
          `Open, it runs after the`,
          `Machine (now ${neg(S.machine)}): 4 a turn,`,
          'up as well as down',
        ]
      : [
          `Crucible −${Math.abs(d)} this turn`,
          ...(a - M > 3
            ? ['It chases the Machine', `(now ${neg(S.machine)}), 3 a turn at most`]
            : a > M
              ? ['Nearly at the Machine: it slows,', 'but loses 1 at least']
              : ['Colder than the Machine, but', 'shut it still loses 1 a turn']),
        ];
  if (!S.open && a > 0) {
    const n = passes();
    if (n && n > S.turn) lines.push(`Cold enough by turn ${n}`);
  } else if (a <= 0 && !f.stop) lines.push('Cold enough to Freeze now');
  if (f.stop) lines.push('This turn it would stop!');
  if (Math.abs(ya - yb) > 12)
    scribble(
      hh,
      arrow([
        [c.x + 25, ya + 2],
        [c.x + 31, (ya + yb) / 2],
        [c.x + 25, yb - 2],
      ]),
      { w: 2.8, j: 0.6 },
    );
  const tall = lay === 'tall',
    y0 = tall ? 34 : 62;
  lines.forEach((l, i) => {
    const n = el(
      'text',
      {
        class: 'hand',
        x: c.x + 44,
        y: y0 + (i ? 4 : 0) + i * (tall ? 20 : 27),
        'font-size': i ? (tall ? 19 : 26) : tall ? 24 : 34,
        style: 'stroke-width:4px' + (i ? ';opacity:.86' : ''),
      },
      hh,
    );
    n.textContent = l;
  });
  const st = S.front && S.stones[S.front];
  if (st) {
    const [A, B2] = [Sim.fxOf(st, 0, S), Sim.fxOf(st, 1, S)],
      w = {
        kindle: ['Kindle', (n) => `Machine +${n}`],
        vein: ['Vein', (n) => `${n} metals fall in`],
        gleam: ['Gleam', (n) => `+${n} Glow`],
      }[A.kind];
    $('why').innerHTML =
      `<b>${/^[aeiou]/i.test(cap(st.seal)) ? 'An' : 'A'} ${cap(st.seal)} carries ${w[0]}</b><br>${Sim.learnt(S, 'match') ? `Matched: ${w[1](A.amount)}<br>` : ''}Burned: ${B2.kind === 'gold' ? `${B2.amount} of its metals turn to Gold` : w[1](B2.amount).replace(' fall in', '')}, then gone`;
  }
}
function ghosts(f, dm) {
  explain(f);
  for (const k of ['machine', 'warmth']) {
    const c = COL[k],
      y = f1(c.y(Math.max(c.lo, f ? f[k] : c.v)));
    c.ghost.setAttribute('d', f ? `M${c.x - 29} ${y}h58` : '');
    c.say.textContent = '';
  }
  if (!f) return;
  if (dm) {
    const c = COL.machine;
    c.say.textContent = (dm > 0 ? '+' : '−') + Math.abs(dm) + (dm > 2 ? '!' : '');
    c.say.setAttribute('x', c.x - 64);
    c.say.setAttribute('y', f1(Math.max(56, c.y(f.machine) - 16)));
  }
  const h = COL.warmth,
    y = Math.min(498, h.y(Math.max(h.lo, f.warmth)));
  if ((f.say || f.stop) && !(hintsOn)) {
    h.say.textContent = f.stop
      ? 'it stops!!'
      : f.warmth > h.v
        ? 'warming!'
        : f.warmth <= 0
          ? 'cold enough!'
          : 'cooling...';
    const by = [0, -2].some((m) => Math.abs(y - h.y(m)) < 26);
    h.say.setAttribute('x', h.x + (by ? 104 : 48));
    h.say.setAttribute('y', f1(y + 8));
  }
}
/* ---- Radiance ---- */
const rb = $('rib'),
  HOLE = [],
  RLAB = [],
  /** Radiance in fifteenths of what the night, or the level, asks for */
  ribAt = (v) => (v * 15) / Sim.barOf(S),
  gRib = el('g', {}, rb),
  ribL = el('text', { class: 'lab', 'text-anchor': 'end', 'font-size': 34, style: 'font-family:var(--disp)' }, rb),
  ribT = el('text', { class: 'hand', 'font-size': 38 }, rb),
  glowT = el('text', { class: 'hand', 'font-size': 27 }, rb);
ribL.textContent = 'Radiance';
/** x0: the lamp, x1: the end of the ray, h: half its height there */
function buildRib() {
  const tall = lay === 'tall',
    cx = WO[0],
    x0 = cx + 11,
    x1 = tall ? 884 : 1574,
    h = tall ? 17 : 23,
    Y = tall ? 34 : 38,
    hh = (x) => 3.5 + ((h - 3.5) * (x - x0)) / (x1 - x0),
    foot = tall ? 94 : 88;
  clear(gRib);
  HOLE.length = RLAB.length = 0;
  el('path', { d: `M${x0} ${Y - 7}L${x1 + 3} ${Y - h - 4}V${Y + h + 4}L${x0} ${Y + 7}Z`, fill: '#0b0710' }, gRib);
  for (let i = 0; i < 15; i++) {
    const a = x0 + ((x1 - x0) * i) / 15 + 1.6,
      b = x0 + ((x1 - x0) * (i + 1)) / 15 - 1.6,
      big = i % 5 === 4,
      d = `M${f1(a)} ${f1(Y - hh(a))}L${f1(b)} ${f1(Y - hh(b))}V${f1(Y + hh(b))}L${f1(a)} ${f1(Y + hh(a))}Z`,
      x = (a + b) / 2;
    el('path', { d, fill: '#3d3349' }, gRib);
    const n = el('path', { d, fill: 'url(#ray)' }, gRib);
    if (big) {
      const e = b + 1.6;
      el(
        'path',
        { d: `M${f1(e)} ${f1(Y - hh(e) - 8)}V${f1(Y + hh(e) + 8)}`, stroke: '#0b0710', 'stroke-width': 9 },
        gRib,
      );
      el(
        'path',
        { d: `M${f1(e)} ${f1(Y - hh(e) - 5)}V${f1(Y + hh(e) + 5)}`, stroke: '#c98a3e', 'stroke-width': 3.4 },
        gRib,
      );
      if (!tall) {
        const l = el(
          'text',
          {
            x: e + (i === 14 ? 4 : 0),
            y: Y + hh(e) + 23,
            'text-anchor': i === 14 ? 'end' : 'middle',
            'font-size': 18,
            class: 'hand',
            style: 'stroke-width:4px;font-size:25px;opacity:.75',
          },
          gRib,
        );
        RLAB.push(l);
      }
    }
    HOLE.push({ x, y: Y, n, h: el('circle', { cx: x, cy: Y, r: 40, fill: 'url(#halo)', opacity: 0 }, gRib) });
  }
  // the tower: foot on the north wheel, lamp room level with the ray
  el('circle', { cx, cy: Y, r: 46, fill: 'url(#halo)', opacity: 0.8 }, gRib);
  el(
    'path',
    {
      d: `M${cx - 19} ${foot}L${cx - 14} ${foot - 8}L${cx - 9.5} ${Y + 19}L${cx - 17} ${Y + 13}L${cx - 11} ${Y + 10}V${Y - 9}L${cx - 14} ${Y - 12}L${cx} ${Y - 36}L${cx + 14} ${Y - 12}L${cx + 11} ${Y - 9}V${Y + 10}L${cx + 17} ${Y + 13}L${cx + 9.5} ${Y + 19}L${cx + 14} ${foot - 8}L${cx + 19} ${foot}Z`,
      fill: '#0b0710',
    },
    gRib,
  );
  el('path', { d: hex(8.5, 30, cx, Y), fill: '#fff3cf' }, gRib);
  el('path', { d: `M${cx - 2.6} ${Y + 28}h5.200l1 10h-7.200Z`, fill: '#ffc46a', opacity: 0.75 }, gRib);
  const L = tall ? [128, 40, 140, 42, 140, 70] : [478, 46, 494, 47, 494, 78];
  ribL.setAttribute('x', L[0]);
  ribL.setAttribute('y', L[1]);
  ribT.setAttribute('x', L[2]);
  ribT.setAttribute('y', L[3]);
  glowT.setAttribute('x', L[4]);
  glowT.setAttribute('y', L[5]);
  const ry = document.getElementById('ray');
  ry.setAttribute('x1', x0);
  ry.setAttribute('x2', x1);
}
buildRib();
function putLight(v) {
  RLAB.forEach((l, i) => (l.textContent = Math.round((Sim.barOf(S) * (i + 1)) / 3).toLocaleString('en')));
  HOLE.forEach((h, i) => h.n.setAttribute('opacity', Math.max(0, Math.min(1, ribAt(v) - i))));
  ribT.textContent = Math.round(v).toLocaleString('en') + ' of ' + Sim.barOf(S).toLocaleString('en');
}
function putGlow(v) {
  V.glow = v;
  glowT.textContent = v ? `+ ${v} Glow in the Crucible` : '';
  heartGlow.setAttribute('opacity', Math.min(1, v / 26));
}
