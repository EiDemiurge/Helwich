// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ THE POOL ============ the same black water the Daimons rise from */
const pl = $('pool');
let wave3 = null;
function buildPool() {
  clear(pl);
  const tall = lay === 'tall',
    x = CO[0] + (tall ? 226 : 206),
    y = CO[1] + LAY[lay].sea,
    rx = tall ? 290 : 310;
  const top = `M${x - rx} ${y + 16}C${x - rx * 0.72} ${y - 4} ${x - rx * 0.4} ${y - 8} ${x} ${y - 8}C${x + rx * 0.4} ${y - 8} ${x + rx * 0.72} ${y - 4} ${x + rx} ${y + 16}`;
  el(
    'path',
    {
      d: top + `C${x + rx * 0.8} ${y + 60} ${x - rx * 0.8} ${y + 60} ${x - rx} ${y + 16}Z`,
      fill: '#08050d',
      opacity: 0.93,
    },
    pl,
  );
  el('path', { d: top, fill: 'none', stroke: '#8a6bb0', 'stroke-width': 2, opacity: 0.55 }, pl);
  wave3 = G(pl);
  ripples(0);
}
/** rings where each stone stands: two that run outward, three small ones close in */
function ripples(f) {
  if (!wave3) return;
  clear(wave3);
  const y = CO[1] + LAY[lay].sea;
  Object.values(CARD).forEach((n, i) => {
    if (!n.p || n.p.y + 272 * n.p.k < y - 6) return;
    const x = n.p.x + 100 * n.p.k,
      k = n.p.k,
      ring = (r, o, w) =>
        el(
          'ellipse',
          {
            cx: f1(x),
            cy: y + 2,
            rx: f1(r * k),
            ry: f1((3 + r * 0.065) * k),
            fill: 'none',
            stroke: '#b79ad6',
            'stroke-width': w,
            opacity: f1(o * 10) / 10,
          },
          wave3,
        );
    for (let q = 0; q < 2; q++) {
      const u = (f * 0.022 + q / 2 + i * 0.21) % 1;
      ring(104 + 34 * u, 0.6 * (1 - u), f1(1.9 * (1 - u) + 0.3));
    }
    for (let q = 0; q < 3; q++) {
      const u = (f * 0.014 + q / 3 + i * 0.37) % 1;
      ring(14 + 78 * u, 0.55 * Math.sin(u * 3.14), 1.5);
    }
  });
}
function bob(f) {
  if (RM) return;
  if (f % 2 === 0) ripples(f / 2);
  let i = 0;
  for (const id of S ? up(S) : []) {
    const n = CARD[id];
    if (!n) continue;
    const y = drag?.card === n || busy ? 0 : Math.sin((f / 12) * 1.15 - i * 1.1) * 3.2;
    n.g.style.translate = `0 ${y.toFixed(1)}px`;
    if (!i) TURN.style.translate = n.g.style.translate;
    i++;
  }
}
/* ============ THE LAMP ============ one noisy number drives glow, shade and the rough shadow */
let L = 0.62,
  flare = 0;
const kick = (v) => {
    flare += v;
  },
  wob = (x) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 4.3 + 1.1) * 0.3 + Math.sin(x * 9.1 + 2.3) * 0.2;
let lf = -1;
function lamp(now) {
  requestAnimationFrame(lamp);
  const f = Math.floor(now / 83);
  if (f === lf) return;
  lf = f;
  const t = now / 1000;
  bob(f);
  flare *= 0.8;
  if (!RM && f % 5 === 0) $('grain').style.opacity = (0.78 + 0.04 * Math.sin(f * 1.7)).toFixed(3);
  if (!RM && f % 10 === 0) $('grain').style.transform = `translate(${(f / 10) % 2}px,${(f / 20) % 2 | 0}px)`;
  L = Math.max(0.1, Math.min(1.5, 0.62 + (RM ? 0 : 0.13 * Math.sin(t * 1.15) + 0.1 * wob(t * 1.3)) + flare));
  $('lamp').style.opacity = Math.min(1, 0.2 + 0.95 * L).toFixed(2);
  $('warm').style.opacity = Math.min(1, 0.25 + 1.05 * L).toFixed(2);
  $('shade').style.opacity = Math.max(0.2, 1.18 - 0.55 * L).toFixed(2);
  if (f % 2 === 0) {
    $('shad').style.transform =
      `translate(${f1(wob(f * 2.1) * (RM ? 0 : 1.6))}px,3px) scale(${(1.15 - 0.07 * L).toFixed(3)})`;
    $('shad').style.opacity = (0.62 - 0.16 * L).toFixed(2);
  }
}
function grainTile() {
  const c = document.createElement('canvas'),
    n = (c.width = c.height = 320),
    x = c.getContext('2d'),
    d = x.createImageData(n, n),
    R = rng(11),
    lo = Array.from({ length: 81 * 81 }, R),
    L2 = Array.from({ length: 41 * 41 }, R);
  const at = (a, m, u, v) => {
    const i = u | 0,
      j = v | 0,
      p = u - i,
      q = v - j,
      g = (k, l) => a[(l % m) * (m + 1) + (k % m)];
    return (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q;
  };
  for (let i = 0; i < n * n; i++) {
    const X = i % n,
      Y = (i / n) | 0,
      v = (R() - 0.5) * 1.25 + (at(lo, 80, X / 4, Y / 4) - 0.5) * 0.55 + (at(L2, 40, X / 8, Y / 8) - 0.5) * 0.5,
      k = i * 4;
    d.data[k] = d.data[k + 1] = d.data[k + 2] = v > 0 ? 235 : 0;
    d.data[k + 3] = Math.min(46, Math.abs(v) * (v > 0 ? 22 : 50));
  }
  x.putImageData(d, 0, 0);
  $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
}
/* ============ STAND-INS ============ */
const PINS = [
  [
    1,
    'Golem: 6 poses in her cut-in disc',
    'She is the cursor. One silhouette, tilted and squashed, carries every action now.',
    () => W2(SEAT[V.zone]),
  ],
  [
    1,
    'The people in the slides: 6 to 8 busts',
    'Every lapis holds the same person, so stones can only be told apart by shape and colour.',
    () => [CO[0] + 100, CO[1] + 138],
  ],
  [
    1,
    'Sleeper tearing into a daimon: 4 frames, 3 daimons',
    'The guilt beat of every Freeze. Now a jagged polygon and an icon.',
    () => W2(V.walkers.length ? tokAt(V.walkers[0].at) : [0, 0]),
  ],
  [
    1,
    'The face in the frozen heart: 1 large close-up',
    'It fills a third of the screen, so a flat stand-in shows most here. Reach it with Freeze.',
    () => W2([0, 0]),
  ],
  [
    1,
    'Paper fire and burnt film: 5 drawings',
    'Shared by Burn and Purge. The code flames read as clip art.',
    () => [LAY[lay].wo[0] - 250, LAY[lay].wo[1] + 250],
  ],
  [
    0,
    'Faust’s handwriting: a font and 10 strokes',
    'Reenie Beanie is somebody else’s hand. Arrows, ring, cross, ! and ? are drawn by code.',
    () => (lay === 'wide' ? [1300, 130] : [730, 100]),
  ],
  [
    0,
    'Slide paper and grain: 2 tiles',
    'Flat gradient and noise now. Cheap to replace.',
    () => [CO[0] + 30, CO[1] + 240],
  ],
  [0, 'Pour and flake shapes: 4 frames each', 'Random polygons hold up at 12 frames.', () => W2([126, 110])],
];
function pins() {
  $('pins').innerHTML = PINS.map((p, i) => {
    const [x, y] = p[3]();
    return `<b class="${p[0] ? 'hi' : ''}" style="left:${x}px;top:${y}px">${i + 1}</b>`;
  }).join('');
  $('sheet').firstChild.innerHTML = PINS.map(
    (p, i) => `<li class="${p[0] ? 'hi' : ''}"><b>${i + 1}</b>${p[1]}. ${p[2]}</li>`,
  ).join('');
}
