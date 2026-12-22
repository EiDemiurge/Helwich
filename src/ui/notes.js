// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ---- Notes ---- */
const nt = $('notes'),
  NC = {};
{
  const R = rng(23),
    q = [],
    side = (x0, y0, x1, y1, n, j) => {
      for (let i = 0; i < n; i++) {
        const t = i / n;
        q.push([x0 + (x1 - x0) * t + (R() - 0.5) * j, y0 + (y1 - y0) * t + (R() - 0.5) * j]);
      }
    };
  side(-14, -8, 298, -14, 26, 3);
  side(298, -14, 304, 404, 10, 3);
  side(304, 404, -10, 410, 30, 13);
  side(-10, 410, -14, -8, 10, 3);
  el('path', { d: P(q.map(([x, y]) => [x + 9, y + 12])), fill: '#07040b', opacity: 0.5 }, nt);
  el('path', { d: P(q), fill: 'url(#sheetP)' }, nt);
  el('path', { d: P(q), fill: 'url(#parch)' }, nt);
  el('path', { d: P(q), fill: 'none', stroke: '#1d1418', 'stroke-width': 5, opacity: 0.35 }, nt);
  el(
    'path',
    {
      d: 'M-12 132C80 126 190 136 301 129M148 -10C143 120 152 260 146 406',
      fill: 'none',
      stroke: '#2a2029',
      'stroke-width': 1.8,
      opacity: 0.6,
    },
    nt,
  );
  el(
    'path',
    {
      d: 'M-12 134C80 128 190 138 301 131M150 -10C145 120 154 260 148 406',
      fill: 'none',
      stroke: '#8a766c',
      'stroke-width': 1.2,
      opacity: 0.4,
    },
    nt,
  );
  el('path', { d: 'M304 404L304 368L268 402Z', fill: '#15101a' }, nt);
  el('path', { d: 'M303 368C290 372 276 380 268 402L262 372Z', fill: '#6d5c58' }, nt);
  el('ellipse', { cx: 148, cy: 9, rx: 9, ry: 7, fill: '#150f1a', opacity: 0.6 }, nt);
  el('circle', { cx: 146, cy: 4, r: 7.5, fill: '#c98a3e' }, nt);
  el('circle', { cx: 144, cy: 2, r: 2.4, fill: '#ffe2b0' }, nt);
}
{
  const t = el(
    'text',
    { class: 'hand', x: 14, y: 58, 'font-size': 51, style: 'stroke:none', transform: 'rotate(-3 14 58)' },
    nt,
  );
  t.textContent = 'Notes';
}
for (const i of [0, 1, 2, 3]) {
  sign(nt, i, 102 + i * 52, 98, 36, '#ffe0a0', 9);
  scribble(
    nt,
    [
      [
        [12, 127 + i * 78],
        [100, 129 + i * 78],
        [190, 127 + i * 78],
        [282, 129 + i * 78],
      ],
    ],
    { w: 2, j: 1.2, col: '#7c6a62' },
  );
}
const ntSay = el(
  'text',
  {
    id: 'ntsay',
    class: 'hand',
    x: 16,
    y: 394,
    'font-size': 30,
    style: 'stroke:none',
    transform: 'rotate(-1.5 16 394)',
  },
  nt,
);
let noted = '';
/** what he doesn't know yet is a faint question, so an empty table reads as something to fill */
function unknown(m, e) {
  const g = NC[m + '' + e],
    t = el(
      'text',
      {
        class: 'hand',
        x: 102 + m * 52,
        y: 177 + e * 78,
        'font-size': 40,
        'text-anchor': 'middle',
        style: 'stroke:none;opacity:.8;fill:#c4ab86!important',
      },
      g,
    );
  t.textContent = '?';
}
for (const e of [0, 1, 2]) {
  (el('path', { d: hex(25, 0, 42, 167 + e * 78), fill: '#120a18' }, nt),
    el('path', { d: hex(20.5, 0, 42, 167 + e * 78), fill: `url(#gn${e})` }, nt));
  for (const m of [0, 1, 2, 3]) {
    NC[m + '' + e] = G(nt);
    const h = el(
      'rect',
      { x: 78 + m * 52, y: 132 + e * 78, width: 50, height: 70, fill: 'transparent', style: 'pointer-events:auto' },
      nt,
    );
    h.onpointerenter = () => tip(m, e);
    h.onpointerleave = () => tip();
  }
}
function note(m, e, a, write) {
  if (write) {
    lastNote = [m, e];
    setTimeout(tip, 60);
  }
  if (write) ntSay.textContent = noted = `${MET[m]} ${['hates', 'minds', 'loves'][a]} ${ESS[e].toLowerCase()}!`;
  const g = NC[m + '' + e],
    x = 102 + m * 52,
    y = 167 + e * 78;
  clear(g);
  const ls =
    a === 0
      ? cross(x, y, 12)
      : Array.from({ length: a }, (_, k) => [
          [x - 13, y + (a === 2 ? 11 : 6) - k * 12],
          [x, y - (a === 2 ? 1 : 7) - k * 12],
          [x + 14, y + (a === 2 ? 10 : 5) - k * 12],
        ]);
  const n = scribble(g, ls, { col: write ? '#fff6dc' : '#ffe0a0', w: 4.4, j: 1 });
  return write
    ? anim(330, (t) => {
        g.setAttribute('transform', `translate(${x} ${y}) scale(${mix(2.1, 1, out(t))}) translate(${-x} ${-y})`);
        if (t === 1) setTimeout(() => (n.style.stroke = '#ffe0a0'), 1400);
      })
    : 0;
}
/** what Faust knows about a metal and a colour, in numbers. tip(m, e): that cell; tip(): the newest finding, or how to find one */
const BARE = 'only the 1 Glow any metal gives',
  PAYS = [
    [BARE, '+2 Glow', '+4 Glow'],
    [BARE, '+1 Refraction', '+2 Refraction'],
    [BARE, '+1 Refraction for every two', '+2 Refraction for every two'],
    [BARE, 'Radiance × 1.5', 'Radiance × 2'],
  ],
  MOOD = ['hates', 'minds', 'loves'];
let lastNote = null;
/** every row the Notes still allow; a cell all of them agree on is known without trying */
const deduced = (m) => {
  const R = Sim.ROWS.filter((r) => r.every((a, e) => !V.revealed[m][e] || a === V.table[m][e]));
  return [0, 1, 2].filter((e) => !V.revealed[m][e] && R.every((r) => r[e] === R[0][e])).map((e) => [e, R[0][e]]);
};
function tip(m, e) {
  const p = $('tip');
  if (!V || !p) return;
  const low = (x) => ESS[x].toLowerCase();
  if (m == null) {
    const L =
      lastNote && V.revealed[lastNote[0]][lastNote[1]]
        ? lastNote
        : [0, 1, 2, 3].flatMap((a) => [0, 1, 2].map((b) => [a, b])).find(([a, b]) => V.revealed[a][b]);
    if (L) [m, e] = L;
  }
  let h;
  if (m == null)
    h =
      'Every metal loves, minds or hates a colour, and it changes every night. <b>Match a pair or Freeze it, and I write it down.</b>';
  else if (V.revealed[m][e]) {
    const a = V.table[m][e],
      d = deduced(m);
    h =
      `<b>${MET[m]} ${MOOD[a]} ${low(e)}.</b> In the Crucible that pair gives me ${PAYS[m][a]}.` +
      (d.length ? ` So it must ${['hate', 'mind', 'love'][d[0][1]]} ${low(d[0][0])}!` : '');
  } else {
    const d = deduced(m).find((q) => q[0] === e);
    h = d
      ? `I haven’t seen it, but ${MET[m]} must ${['hate', 'mind', 'love'][d[1]]} ${low(e)}: <b>${PAYS[m][d[1]]}.</b>`
      : `<b>${MET[m]} and ${low(e)}?</b> Loved, the pair gives me ${PAYS[m][2]}. Minded, half of that. Hated, nothing more.`.replace(
          'Minded, half of that',
          m === 3 ? 'Minded, × 1.5' : 'Minded, half of that',
        );
  }
  p.innerHTML = h;
}
