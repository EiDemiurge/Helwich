// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ---- buttons ---- */
const B = {},
  bestPurge = () => (S.zone < 4 ? Sim.purgeOptions(S, S.zone).sort((a, b) => b.pays - a.pays)[0]?.cols : null);
const CMD = {
  ccw: () => ({ type: 'rotate', dir: -1 }),
  cw: () => ({ type: 'rotate', dir: 1 }),
  open: () => ({ type: 'open' }),
  purge: () => ({ type: 'purge', cols: bestPurge() }),
  cycle: () => ({ type: 'cycle', rot }),
  burn: () => ({ type: 'burn', rot }),
  pass: () => ({ type: 'pass' }),
  freeze: () => ({ type: 'freeze', choice: Sim.bestSeal(S) && S.zone === 4 ? 'sacrifice' : 'empty' }),
};
const mk = (id, label, ic, p) => {
  const b = document.createElement('button');
  b.className = 'b';
  b.id = 'b-' + id;
  b.innerHTML = icon(ic) + (label ? `<u style="text-decoration:none">${label}</u>` : '') + `<i>${icon('heat')}</i>` + keycap(b.id);
  if (!label) b.setAttribute('aria-label', id === 'cw' ? 'Rotate clockwise' : 'Rotate counter-clockwise');
  p.appendChild(b);
  B[id] = b;
  b.onpointerenter = (e) => {
    if (e.pointerType !== 'touch') hover(id);
  };
  b.onpointermove = (e) => {
    if (rearm === 2 && e.pointerType !== 'touch') {
      rearm = true;
      hover(id);
    }
  };
  b.onpointerleave = () => hover(null);
  b.onfocus = () => {
    if (b.matches(':focus-visible')) hover(id);
  };
  b.onblur = () => hover(null);
  b.onclick = () => press(id);
  return b;
};
mk('move', 'Move', 'move', $('gb'));
{
  const r = document.createElement('div');
  r.className = 'rot';
  r.id = 'rot';
  $('gb').appendChild(r);
  mk('ccw', '', 'ccw', r);
  mk('cw', '', 'cw', r);
  r.insertAdjacentHTML('beforeend', '<span>Rotate</span>');
}
mk('open', 'Open', 'open', $('gb'));
mk('purge', 'Purge', 'purge', $('gb'));
mk('cycle', 'Spill', 'spill', $('fb'));
mk('burn', 'Burn', 'burn', $('fb'));
mk('pass', 'Push', 'pass', $('fb'));
mk('freeze', 'Freeze', 'freeze', $('fb'));
const neighbours = () => [0, 1, 2, 3, 4].filter((z) => Sim.adjacent(S.zone, z) && (z < 4 || Sim.learnt(S, 'freeze')));
const why = (id) => (id === 'move' ? Sim.blocked(S, { type: 'move', to: neighbours()[0] }) : Sim.blocked(S, CMD[id]()));
function labels() {
  $('deck').innerHTML =
    `${S.draw.length} stones in the Fluid, ${S.discard.length} out<br>Next Boil brings up ${Sim.K.DRAFT[Math.min(S.boils, 3)]}`;
  if (S.phase !== 'play') return;
  for (const id in B) {
    B[id].hidden = !Sim.learnt(S, CMD[id]?.().type ?? id);
    B[id].setAttribute('aria-disabled', !!why(id));
  }
  $('rot').hidden = B.cw.hidden;
  $('rot').classList.toggle('off', !!why('cw') && !!why('ccw'));
  const m = S.front && !why('cycle') && Sim.matchAt(S, S.stones[S.front], S.zone, rot),
    hit = m && (m.cols || m.mets);
  B.cycle.innerHTML =
    icon(hit ? 'dissolve' : 'spill') + `<u style="text-decoration:none">${hit ? 'Match' : 'Spill'}</u>` + keycap('b-cycle');
  B.cycle.classList.toggle('ready', !!hit);
  B.freeze.classList.toggle('ready', !why('freeze') && !!Sim.bestSeal(S)); // allowed with nothing to freeze, but no advice
  $('pgolem').classList.toggle('paid', S.acts >= 1 && !(S.zone === 4 && S.open));
  $('free').textContent =
    !Sim.learnt(S, 'flames')
      ? 'one action a turn'
      : S.acts < 1
      ? 'first one’s free'
      : S.machine > 0
        ? undo.length
          ? 'a flame'
          : 'a flame each'
        : undo.length
          ? 'no heat'
          : 'no heat left';
  $('undo').hidden = !undo.length;
  B.move.classList.toggle('armed', !!armed);
}
/* ---- everything at rest ---- */
function rest() {
  V = Sim.clone(S);
  CP.forEach((_, c) => drawCell(c));
  V.walkers.forEach((w, i) => {
    badge(i);
    putTok(i, tokAt(w.at));
  });
  gTok.style.opacity = 0;
  telegraph();
  HUB.forEach((h, z) => (h.style.opacity = z === V.zone ? 0 : 1));
  hubOpen(V.open);
  golem.pose();
  putGolem(SEAT[V.zone], 1);
  putZone(SEAT[V.zone], ZR(V.zone));
  putCol('machine', V.machine);
  putCol('warmth', V.warmth);
  putLight(V.light);
  putGlow(V.glow);
  pips();
  for (const m of [0, 1, 2, 3])
    for (const e of [0, 1, 2]) {
      clear(NC[m + '' + e]);
      if (V.revealed[m][e]) note(m, e, V.table[m][e]);
      else unknown(m, e);
    }
  ntSay.textContent = noted || 'who loves whom?';
  hits();
  labels();
  atRest();
  tip();
}
function atRest() {
  if (S.phase === 'play') ghosts(Sim.forecast(S));
  else ghosts(null);
  clear(gMark);
  if (S.phase !== 'over' && S.warmth <= 0) {
    const b = Sim.zoneSeals(S, 4).length && Sim.freezeRange(S).best;
    if (b)
      outline(
        b.slots.map((i) => HEART[i]),
        '#e1d5e9',
        4,
      );
  }
}
function pips() {
  const n = V.resets;
  $('pips').innerHTML =
    `<svg width="170" height="50" viewBox="0 0 170 50" aria-hidden="true"></svg><p>${n} ${n === 1 ? 'Sleeper' : 'Sleepers'} left to spend<small>Turn ${V.turn}, dawn after ${Sim.dawnOf(V)}</small>${V.walkers.some((w) => !w.daimon) ? `<em>${V.turn % 2 ? 'Sleepers lie still' : 'Sleepers act now!'}</em>` : ''}</p>`;
  const g = $('pips').firstChild;
  const aw = V.walkers.filter((w) => w.daimon);
  for (let i = 0; i < 3; i++) {
    const on = i >= 3 - n,
      x = 26 + i * 54;
    if (!on && aw[i]) {
      el('path', { d: hex(23, 30, x, 25), fill: '#0b0710', stroke: DIM[aw[i].col], 'stroke-width': 2.5 }, g);
      mask(g, aw[i].col, x, 25, 35);
      continue;
    }
    el(
      'path',
      {
        d: hex(on ? 23 : 21, 30, x, 25),
        fill: on ? '#ecd0a2' : 'none',
        stroke: on ? 'none' : '#5f5470',
        'stroke-width': 2.5,
      },
      g,
    );
    if (on) sign(g, 'sleeper', x, 25, 31, '#14110c', 9.5);
  }
}
const BL = SIX.map(() => el('path', { fill: '#0b0710' }, snow));
let bladeA = -1;
/** six blades of one iris. a: 0 shut, 1 wide open */
function blades(a, r = s * 0.86) {
  if (Math.abs(a - bladeA) < 0.002) return;
  bladeA = a;
  const R = r * a * 0.66,
    tw = 62 - 34 * a;
  BL.forEach((b, i) => {
    const A = i * 60,
      p = (q, d) => [q * Math.cos((d * Math.PI) / 180), q * Math.sin((d * Math.PI) / 180)],
      v0 = p(r, A),
      v1 = p(r, A + 60),
      in0 = p(R + 1.2, A + tw),
      in1 = p(R + 1.2, A + 60 + tw),
      m = [(v0[0] + in0[0]) / 2, (v0[1] + in0[1]) / 2],
      n = [(v1[0] + in1[0]) / 2, (v1[1] + in1[1]) / 2],
      g = 2.1 + 1.6 * coldGap,
      o = p(g, A + 30 + tw * 0.5);
    b.setAttribute(
      'd',
      `M${f1(v0[0] + o[0] * 0.2)} ${f1(v0[1] + o[1] * 0.2)}L${f1(v1[0])} ${f1(v1[1])}Q${f1(n[0] * 1.06)} ${f1(n[1] * 1.06)} ${f1(in1[0] + o[0])} ${f1(in1[1] + o[1])}L${f1(in0[0] + o[0])} ${f1(in0[1] + o[1])}Q${f1(m[0] * 1.06)} ${f1(m[1] * 1.06)} ${f1(v0[0] + o[0] * 0.2)} ${f1(v0[1] + o[1] * 0.2)}Z`,
    );
    b.setAttribute('stroke', '#0b0710');
    b.setAttribute('stroke-width', 0.4);
  });
}
let coldGap = 0;
function hubOpen(o) {
  const her = V.zone === 4,
    cold = V.warmth <= 0;
  snow.setAttribute('opacity', her ? 0 : 1);
  coldGap = cold && !o ? 1 : 0;
  bladeA = -1;
  blades(o ? 0.95 : cold ? 0.26 : 0.12);
  heartLit.setAttribute('fill', her ? '#0b0710' : o ? 'url(#ember)' : cold ? '#f3ecff' : '#ffbe62');
  clear(flameG);
}
const say = (t) => {
  const d = document.createElement('div');
  d.textContent = t;
  $('feed').appendChild(d);
  while ($('feed').children.length > 3) $('feed').firstChild.remove();
};
const outline = (cells, col = '#ffe9c8', w = 5.5) =>
  cells.map((c) =>
    el(
      'path',
      { d: hex(s * 0.915, 0, ...CP[c]), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round' },
      gMark,
    ),
  );
/* seats and the grab ring */
function hits() {
  clear(gHit);
  if (S.phase !== 'play') return;
  const gr = el('circle', { class: 'grab', cx: f1(SEAT[S.zone][0]), cy: f1(SEAT[S.zone][1]), r: 116 }, gHit);
  grab(gr);
  for (const z of neighbours()) {
    const c = el('circle', { class: 'seat', cx: f1(SEAT[z][0]), cy: f1(SEAT[z][1]), r: 36 }, gHit);
    c.onpointerenter = (e) => {
      if (e.pointerType !== 'touch') hover('move', z);
    };
    c.onpointermove = (e) => {
      if (rearm === 2 && e.pointerType !== 'touch') {
        rearm = true;
        hover('move', z);
      }
    };
    c.onpointerleave = () => hover(null);
    c.onclick = () => act({ type: 'move', to: z });
  }
  gripHer();
}
function gripHer() {
  const [x, y] = SEAT[S.zone],
    h = el('circle', { class: 'grab', cx: f1(x), cy: f1(y), r: 40 }, gHit);
  let g = null,
    gh = null,
    to = null,
    p0 = null;
  const at = (e) => {
    const p = pt(e);
    return [(p[0] - WO[0]) / ZB(), (p[1] - WO[1]) / ZB()];
  };
  const end = (go) => {
    gh?.g.remove();
    gh = g = null;
    drag = null;
    golem.g.style.opacity = '';
    clear(gDrop);
    const z = to;
    to = null;
    if (go && z != null && !Sim.blocked(S, { type: 'move', to: z })) act({ type: 'move', to: z });
    else if (p0) {
      preview(null);
    }
    p0 = null;
  };
  h.onpointerdown = (e) => {
    if (busy || e.button) return;
    h.setPointerCapture(e.pointerId);
    clearInk();
    unpeek(true);
    attract = 0;
    p0 = at(e);
    drag = { her: 1 };
  };
  h.onpointermove = (e) => {
    if (!p0 || drag?.her !== 1) return;
    const p = at(e);
    if (!gh) {
      if (Math.hypot(p[0] - p0[0], p[1] - p0[1]) < 7) return;
      const w = Sim.blocked(S, { type: 'move', to: neighbours()[0] });
      if (w) {
        refuse(w);
        p0 = null;
        drag = null;
        return;
      }
      gh = golemDisc(gAir);
      gh.look('D', p[0] > x ? -1 : 1);
      golem.g.style.opacity = 0.3;
    }
    gh.g.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1] - 8)}) scale(1.08)`);
    gh.look !== 0 && gh.f !== p[0] > x && ((gh.f = p[0] > x), gh.look('D', gh.f ? -1 : 1));
    let best = null,
      bd = 78;
    for (const z of neighbours()) {
      const d = Math.hypot(p[0] - SEAT[z][0], p[1] - SEAT[z][1]);
      if (d < bd) {
        bd = d;
        best = z;
      }
    }
    if (best !== to || !gh.on) {
      gh.on = 1;
      to = best;
      preview(to == null ? null : { type: 'move', to });
      clear(gDrop);
      for (const z of neighbours())
        el(
          'circle',
          {
            cx: f1(SEAT[z][0]),
            cy: f1(SEAT[z][1]),
            r: z === to ? 48 : 42,
            fill: 'none',
            stroke: '#ffd98f',
            'stroke-width': z === to ? 5 : 3,
            'stroke-dasharray': '4 11',
            'stroke-linecap': 'round',
          },
          gDrop,
        );
    }
  };
  h.onpointerup = () => end(true);
  h.onpointercancel = () => end(false);
}
/* idle life: short, rare, and it stops the moment you do something */
const LIFE = {
  turn: ['L1', 'L2*9', 'L1', 'B*2', 'R1', 'R2*8', 'R1', 'B'],
  glance: ['Bk*5', 'B*2', 'Bk*3', 'B'],
  shrug: ['S1', 'S2*7', 'S1', 'B'],
  stone: ['M*2', 'T1*2', 'T2*3', 'T3*10', 'T2*2', 'T1*2', 'M*2', 'B'],
};
let living = 0;
async function live(name, G0 = golem, still = () => !busy && !drag) {
  const me = ++living,
    seq = LIFE[name].flatMap((x) => {
      const [p, n] = x.split('*');
      return Array(+n || 1).fill(p);
    });
  let last = '';
  for (const p of seq) {
    if (me !== living || !still()) break;
    if (p !== last) G0.look((last = p));
    await new Promise((r) => setTimeout(r, 95));
  }
  if (me === living && G0.g.isConnected && (G0 !== golem || !busy)) G0.look('B');
}
(function soon() {
  setTimeout(
    () => {
      if (!RM && !busy && !drag && S && document.visibilityState === 'visible')
        live(Object.keys(LIFE)[[0, 0, 1, 2, 2, 3, 3][(Math.random() * 7) | 0]]);
      soon();
    },
    6500 + Math.random() * 6000,
  );
})();

