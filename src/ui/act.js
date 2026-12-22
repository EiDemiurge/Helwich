// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ ACT ============ */
async function act(cmd, from) {
  if (busy) return;
  const w = Sim.blocked(S, cmd);
  if (w) {
    clearInk();
    refuse(w);
    return;
  }
  clearTimeout(hoverT);
  busy = true;
  armed = false;
  attract = 0;
  const me = run;
  if (cmd.type !== 'rotate') unpeek(true);
  else if (!from && peek) {
    from = peek;
    peek = null;
  } else if (from && peek) unpeek(true);
  clearInk();
  pv = null;
  clear(gHit);
  ghosts(null);
  TURN.style.display = 'none';
  stage.classList.add('busy');
  if (cmd.type === 'freeze' && cmd.choice !== 'empty') {
    const ch = await freezeIris();
    if (me !== run) return;
    cmd = { type: 'freeze', choice: ch };
  }
  if (['move', 'rotate', 'open'].includes(cmd.type)) undo.push(S);
  else undo = [];
  const r = Sim.apply(S, cmd);
  r.board = r.state;
  await play(r.events, { ...cmd, id: S.front }, from, r);
  if (me !== run) return;
  await Promise.all([COL.machine.q, COL.warmth.q]);
  if (me !== run) return;
  S = r.state;
  busy = false;
  rearm = false;
  stage.classList.toggle('busy', S.phase !== 'play');
  rest();
  if (S.phase === 'play' && (up(S).some((id) => !CARD[id]) || Object.keys(CARD).length > up(S).length)) cardsTo(up(S));
  if (S.phase === 'play' && CARD[S.front]) {
    turnStone(CARD[S.front], rot * 60);
    TURN.style.display = '';
  }
  globalThis.settled?.();
}
$('undo').onclick = () => {
  if (busy || !undo.length) return;
  S = undo.pop();
  unpeek(true);
  clearInk();
  rest();
  say('took that back');
};
/* ============ DRAG ============ the slide and the ring can both be pulled by hand */
let drag = null,
  mx = 0,
  my = 0;
addEventListener(
  'pointermove',
  (e) => {
    if (busy) {
      mx = e.screenX;
      my = e.screenY;
    } else if (!rearm && Math.abs(e.screenX - mx) + Math.abs(e.screenY - my) > 3) rearm = 2;
  },
  true,
);
const pt = (e) => {
  const b = stage.getBoundingClientRect();
  return [(e.clientX - b.left) / K1, (e.clientY - b.top) / K1];
};
/* dropped on her ring the lapis is Cycled, dropped on her it goes into the furnace (Burn), pulled down it is Passed. It shrinks on the way, so the ring stays visible under it */
const gDrop = el('g', { 'pointer-events': 'none' }, tp);
tp.insertBefore(gDrop, gInk);
const aim = (p, dy) => {
  const c = W2(SEAT[S.zone]),
    d = Math.hypot(p[0] - c[0], p[1] - c[1]);
  return d < 42 ? 'burn' : d < 150 ? 'cycle' : dy > 60 ? 'pass' : null;
};
function dropZones(t) {
  clear(gDrop);
  if (t === undefined) return;
  const [x, y] = SEAT[S.zone],
    hot = t === 'burn';
  if (!why('cycle'))
    el(
      'circle',
      {
        cx: f1(x),
        cy: f1(y),
        r: f1(ZR(S.zone) - 7),
        fill: 'none',
        stroke: '#ffd98f',
        'stroke-width': t === 'cycle' ? 6 : 3,
        'stroke-dasharray': '4 12',
        'stroke-linecap': 'round',
      },
      gDrop,
    );
  if (!why('burn')) {
    el(
      'circle',
      { cx: f1(x), cy: f1(y), r: 37, fill: '#0a0603', stroke: '#ff8a4a', 'stroke-width': hot ? 6 : 3 },
      gDrop,
    );
    sign(gDrop, 'burn', x, y, hot ? 54 : 44, hot ? '#ffb65c' : '#ff8a4a', 9);
  }
}
cd.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('.slide.front');
  if (!g || busy || S.phase !== 'play' || e.button) return;
  g.setPointerCapture(e.pointerId);
  attract = 0;
  const a = pt(e),
    h = slotP(0);
  drag = { card: CARD[S.front], a, g, o: [h.x + 90 - a[0], h.y + 124 - a[1]] };
  g.classList.add('held');
});
cd.addEventListener('pointermove', (e) => {
  if (!drag?.card) return;
  const p = pt(e),
    dx = p[0] - drag.a[0],
    dy = p[1] - drag.a[1],
    u = Math.min(1, Math.max(0, Math.hypot(dx, dy) - 20) / 150),
    k = mix(0.9, 0.4, u),
    t = aim(p, dy);
  putCard(drag.card, { x: p[0] + drag.o[0] * (1 - u) - 100 * k, y: p[1] + drag.o[1] * (1 - u) - 138 * k, a: -1, k });
  drag.g.style.opacity = t === 'cycle' || t === 'burn' ? 0.62 : 1;
  TURN.style.display = u > 0.05 ? 'none' : '';
  if (!drag.on || t !== drag.t) {
    drag.on = 1;
    drag.t = t;
    preview(t ? CMD[t]() : null);
    if (u > 0.05) dropZones(t);
    else drag.on = 0;
  }
});
const endDrag = () => {
  if (!drag?.card) return;
  const { card: n, t, g } = drag;
  g.classList.remove('held');
  g.style.opacity = 1;
  drag = null;
  dropZones();
  if (t && !why(t)) act(CMD[t]());
  else {
    TURN.style.display = '';
    tweenCard(n, slotP(0), 200, back);
    if (!t) setTimeout(() => !busy && preview(null), 60);
  }
};
cd.addEventListener('pointerup', endDrag);
cd.addEventListener('pointercancel', endDrag);
cd.addEventListener(
  'wheel',
  (e) => {
    if (e.target.closest('.slide.front')) {
      e.preventDefault();
      if (!cd.w) {
        turn(e.deltaY > 0 ? 1 : -1);
        cd.w = setTimeout(() => (cd.w = 0), 170);
      }
    }
  },
  { passive: false },
);
function grab(n) {
  const z = S.zone,
    ang = (e) => {
      const p = pt(e),
        c = W2(SEAT[z]);
      return (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;
    };
  n.onpointerdown = (e) => {
    if (busy || e.button) return;
    n.setPointerCapture(e.pointerId);
    clearInk();
    unpeek(true);
    attract = 0;
    drag = { ring: 1, a: ang(e), mv: null, v: 0 };
  };
  n.onpointermove = (e) => {
    if (!drag?.ring) return;
    let v = ang(e) - drag.a;
    v = ((v + 540) % 360) - 180;
    const dir = v < 0 ? -1 : 1;
    if (Math.abs(v) < 3 && !drag.mv) return;
    const no = Sim.blocked(S, { type: 'rotate', dir });
    if (no !== drag.no || dir !== drag.dir) {
      clearInk();
      if (no) refuse(no);
      else {
        const p = Sim.preview(S, { type: 'rotate', dir });
        ghosts(p.end, p.dm);
      }
      drag.no = no;
      drag.dir = dir;
    }
    if (!drag.mv) {
      drag.mv = mover(z, dir);
      telegraphShow(0.25);
    }
    drag.v = no ? dir * Math.min(9, Math.abs(v) * 0.2) : Math.max(-66, Math.min(66, v));
    const u = Math.abs(drag.v);
    drag.s = dir * (u > 52 ? 60 : u < 6 ? u * 0.6 : u);
    drag.mv.set(drag.s, 1);
  };
  n.onpointerup = n.onpointercancel = () => {
    if (!drag?.ring) return;
    const d = drag;
    drag = null;
    if (!d.mv) return;
    if (!d.no && Math.abs(d.v) > 26) {
      act({ type: 'rotate', dir: d.dir }, { mv: d.mv, a: d.s });
      return;
    }
    anim(180, (t) => d.mv.set(mix(d.s, 0, back(t)), 1 - t)).then(() => {
      d.mv.done();
      if (!busy) {
        clearInk();
        atRest();
      }
    });
  };
}
