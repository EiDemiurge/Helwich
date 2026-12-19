// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ PANEL ============ S = backend state, V = what is drawn right now (catches up event by event) */
const LAY = {
  wide: { W: 1600, H: 900, wo: [800, 382], co: [712, 668], pick: [800, 790, 0.66, 160], zb: 1.08, sea: 212 },
  tall: { W: 900, H: 1210, wo: [530, 452], co: [40, 836], pick: [262, 966, 0.58, 122], zb: 1, sea: 220 },
};
let lay = 'wide',
  K1 = 1,
  WO = LAY.wide.wo,
  CO = LAY.wide.co,
  S,
  V,
  scene,
  rot = 0,
  busy = false,
  undo = [],
  armed = false,
  rearm = true,
  run = 0;
const stage = $('stage'),
  ZB = () => LAY[lay].zb,
  W2 = ([x, y]) => [WO[0] + x * ZB(), WO[1] + y * ZB()];
/* ---- board ---- */
const bd = $('board'),
  G = (p) => el('g', {}, p),
  gPlate = G(bd),
  gLit = G(bd),
  gBez = G(bd),
  gGel = G(bd),
  gMov = G(bd),
  gMet = G(bd),
  gMovM = G(bd),
  tp = $('top');
$('hexClipP').setAttribute('d', hex(s * 0.86));
const PLATE = SEAT.map((c, z) => {
  const g = G(gPlate);
  el(
    'path',
    { d: z < 4 ? gear(c[0], c[1], s * 2.95, 36, 0.045) : circ(0, 0, s * 2.72), fill: z < 4 ? '#3d3641' : '#352f39' },
    g,
  );
  return g;
});
gPlate.insertBefore(PLATE[4], null);
const SHW = SEAT.slice(0, 4).map((c) =>
  el('path', { d: gear(c[0], c[1], s * 2.97, 36, 0.06), fill: '#0c0710' }, $('shad')),
);
const NODE = CP.map(([x, y], c) => {
  el('path', { d: hex(s * 0.965, 0, x, y), fill: '#120d15' }, gBez);
  const g = el('g', { transform: `translate(${f1(x)} ${f1(y)})` }, gGel);
  return {
    x,
    y,
    g,
    gel: el('path', { d: hex(s * 0.86) }, g),
    mark: el(
      'path',
      {
        class: 'mk',
        fill: 'none',
        stroke: INK,
        'stroke-width': 3.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: 0.85,
      },
      g,
    ),
    tx: el('use', { style: 'display:none' }, g),
    met: el('g', {}, gMet),
  };
});
el('path', { d: CP.map(([x, y]) => hex(s * 0.87, 0, x, y)).join(''), fill: 'url(#far)' }, $('shade'));
const MARK = ['M-9 31L0 25L9 31', 'M-11 28C-7 24 -4 24 0 28C4 32 7 32 11 28', 'M-8 28H-7.900M0 28H.1M8 28H8.100'];
let marksOn = false;
const two = (c, s = V) => s.e[c] >= 0 && !s.flat && !!s.t?.[c],
  metCol = (e, q) => (e >= 0 ? (q && e === 0 ? '#f0dcff' : INK) : '#858088'),
  DEEP = ['#3f1a60', '#5fbcc2', '#dcc651'];
/** a II is busy glass: its metal sits on a plain spot */
const spot = (p, x, y, e) => el('circle', { cx: x, cy: y, r: 20.5, fill: DEEP[e], opacity: 0.82 }, p);
function drawCell(c) {
  const n = NODE[c],
    e = V.e[c],
    m = V.m[c],
    q = two(c);
  if (e < 0 && V.t) V.t[c] = 0;
  n.gel.setAttribute('fill', e < 0 ? '#262129' : `url(#g${e + (q ? 3 : 0)})`);
  n.tx.style.display = q ? '' : 'none';
  if (q) {
    n.tx.setAttribute('href', '#tx' + e);
    n.tx.setAttribute('transform', `rotate(${(c * 60) % 360})`);
  }
  n.mark.setAttribute('d', marksOn && e >= 0 ? MARK[e] : '');
  n.g.style.opacity = n.met.style.opacity = 1;
  clear(n.met);
  if (m >= 0) {
    if (q) spot(n.met, n.x, n.y, e);
    sign(n.met, m, n.x, n.y, 44, metCol(e, q), 10.5);
    if (Sim.isHeart(c) && !V.open) rivet(n.met, n.x, n.y, e);
  }
}
/** a metal locked in the heart: two pins hold it */
function rivet(p, x, y, e) {
  for (const k of [-1, 1])
    el('circle', { cx: x + k * 29, cy: y, r: 2.8, fill: e >= 0 ? '#f6ead4' : '#858088', opacity: 0.85 }, p);
}
