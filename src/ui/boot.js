// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ BOOT ============ */
const a0 = () => innerWidth / innerHeight < 1.12;
function fit() {
  const a = innerWidth,
    st = $('strip').offsetHeight + (a0() ? 0 : $('sheet').offsetHeight),
    h = innerHeight - st,
    m = a / h < 1.12 ? 'tall' : 'wide',
    l = LAY[m];
  K1 = m === 'wide' ? Math.min(a / l.W, h / l.H) : Math.min(a / l.W, Math.max(h / l.H, (a / l.W) * 0.72));
  const ch = m !== lay;
  lay = m;
  WO = l.wo;
  CO = l.co;
  stage.classList.remove('wide', 'tall');
  stage.classList.add(m);
  stage.style.transform = `scale(${K1})`;
  stage.style.left = Math.max(0, (a - l.W * K1) / 2) + 'px';
  $('wrap').style.minHeight = l.H * K1 + 'px';
  stage.style.top = Math.max(0, (h - l.H * K1) / 2) + 'px';
  const tx = [SLOT[0]];
  TURN[-1].setAttribute('transform', `translate(${CO[0] - 1} ${CO[1] + 4})`);
  TURN[1].setAttribute('transform', `translate(${CO[0] + 178} ${CO[1] + 1})`);
  if (ch || !pl.firstChild) buildPool();
  if (ch) {
    buildRib();
    if (V) {
      putLight(V.light);
      putGlow(V.glow);
    }
  }
  if (ch && S && !busy) {
    if (S.phase === 'play') cardsTo(up(S), 0);
    clearInk();
    pins();
  }
}
/** a scene by its id, or a level's scene itself */
function load(id) {
  document.getElementById('dprev')?.remove();
  run++;
  noted = '';
  lastNote = null;
  busy = false;
  stage.classList.remove('busy', 'dark');
  unpeek(true);
  $('choice').className = '';
  $('end').className = '';
  $('tint').className = '';
  $('pfaust').style.visibility = '';
  FZ = null;
  [...fx.children].forEach((n) => n !== IR && n.remove());
  clear(IR);
  clear(gAir);
  clear(gMov);
  clear(gMovM);
  Object.keys(CARD).forEach(dropCard);
  for (const k in COL) COL[k].q = Promise.resolve();
  clear($('feed'));
  drag = null;
  armed = false;
  undo = [];
  rearm = true;
  TOK.forEach((g) => g.remove());
  TOK.length = 0;
  PLATE.forEach((g) => g.removeAttribute('transform'));
  SHW.forEach((g) => g.removeAttribute('transform'));
  for (const i of ['board', 'shade', 'top']) $(i).style.translate = '';
  telegraphShow(1);
  snow.removeAttribute('transform');
  scene = typeof id === 'object' ? id : SCENES.find((x) => x.id === id) || SCENES[0];
  S = Sim.make(Sim.clone(scene.state));
  rot = scene.rot;
  clearInk();
  rest();
  cardsTo(up(S), 0).then(() => turnStone(CARD[S.front], rot * 60));
  $('hint').textContent = scene.hint;
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === scene.id));
  pins();
  const me = run;
  attract = 1;
  setTimeout(
    () => {
      if (me === run && scene.show && attract && !busy && !pv) {
        const c = scene.show.type === 'move' || scene.show.type === 'rotate' ? scene.show : CMD[scene.show.type]();
        preview(c);
      }
    },
    FAST ? 0 : 650,
  );
}
$('tabs').innerHTML = SCENES.map((x) => `<button data-id="${x.id}">${x.name}</button>`).join('');
$('tabs').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    load(b.dataset.id);
    try {
      history.replaceState(null, '', '#' + b.dataset.id);
    } catch {}
  }
};
$('again').onclick = () => load(scene.id);
$('end').querySelector('button').onclick = () => load(scene.id);
const setFps = (f) => {
  FPS = f;
  document.querySelectorAll('#fps button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.f === f));
};
$('fps').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setFps(+b.dataset.f);
};
setFps(12);
$('marks').onclick = () => {
  marksOn = !marksOn;
  $('marks').setAttribute('aria-pressed', marksOn);
  CP.forEach((_, c) => drawCell(c));
};
$('stand').onclick = () => {
  const on = !stage.classList.contains('pins');
  document.body.classList.toggle('showpins', on);
  fit();
  stage.classList.toggle('pins', on);
  $('stand').setAttribute('aria-pressed', on);
  pins();
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || busy) return;
  const k = { q: () => turn(-1), e: () => turn(1), z: () => $('undo').click() }[e.key.toLowerCase()];
  if (k) k();
});
/* a scanned-looking sheet: cloudy stains, fibres, foxing, a fine tooth */
function parchment() {
  const W = 640,
    H = 880,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    R = rng(77),
    d = x.createImageData(W, H),
    lat = (n) => Array.from({ length: (n + 2) * (n + 3) }, R),
    A = [6, 14, 34, 90].map((n) => [n, lat(n)]),
    val = ([n, a], u, v) => {
      const X = u * n,
        Y = v * n,
        i = X | 0,
        j = Y | 0,
        p = X - i,
        q = Y - j,
        P = p * p * (3 - 2 * p),
        Q = q * q * (3 - 2 * q),
        g = (k, l) => a[l * (n + 2) + k];
      return (g(i, j) * (1 - P) + g(i + 1, j) * P) * (1 - Q) + (g(i, j + 1) * (1 - P) + g(i + 1, j + 1) * P) * Q;
    };
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = i / W,
        v = j / H,
        cl = val(A[0], u, v) * 0.5 + val(A[1], u, v) * 0.3 + val(A[2], u, v) * 0.2 - 0.5,
        tooth = (val(A[3], u, v) - 0.5) * 0.5 + (R() - 0.5) * 0.9,
        k = cl * 1.7 + tooth * 0.62,
        o = (j * W + i) * 4;
      d.data[o] = k > 0 ? 232 : 16;
      d.data[o + 1] = k > 0 ? 208 : 10;
      d.data[o + 2] = k > 0 ? 176 : 14;
      d.data[o + 3] = Math.min(120, Math.abs(k) * (k > 0 ? 62 : 120));
    }
  x.putImageData(d, 0, 0);
  x.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const a = R() * 6.28,
      l = 8 + R() * 34,
      X = R() * W,
      Y = R() * H,
      b = (R() - 0.5) * 14;
    x.strokeStyle = R() < 0.55 ? `rgba(16,10,14,${0.1 + R() * 0.16})` : `rgba(236,214,180,${0.07 + R() * 0.12})`;
    x.lineWidth = 0.7 + R() * 1.1;
    x.beginPath();
    x.moveTo(X, Y);
    x.quadraticCurveTo(
      X + (Math.cos(a) * l) / 2 - Math.sin(a) * b,
      Y + (Math.sin(a) * l) / 2 + Math.cos(a) * b,
      X + Math.cos(a) * l,
      Y + Math.sin(a) * l,
    );
    x.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const r = 1 + R() * R() * 9;
    x.fillStyle = `rgba(22,12,10,${0.1 + R() * 0.16})`;
    x.beginPath();
    x.ellipse(R() * W, R() * H, r, r * (0.6 + R() * 0.4), R() * 3, 0, 7);
    x.fill();
  }
  return c.toDataURL('image/webp', 0.86);
}
$('parchI').setAttribute('href', parchment());
grainTile();
addEventListener('resize', fit);
fit();
load(location.hash.slice(1));
fit();
requestAnimationFrame(lamp);
