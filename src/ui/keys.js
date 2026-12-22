// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ KEYS ============ one table for what a key does and for the little keycaps on the buttons */
/** key: the button it presses. Turning the stone (Q, E), moving (arrows) and picking a stone (1 to 4) have no such button */
const KEYS = {
    w: 'b-cycle',
    s: 'b-pass',
    b: 'b-burn',
    c: 'b-freeze',
    a: 'b-ccw',
    d: 'b-cw',
    o: 'b-open',
    p: 'b-purge',
    z: 'undo',
    1: 'sac',
    2: 'keep',
    r: 'lagain',
    l: 'lmap',
    g: 'i-book',
    h: 'i-hint',
    f: 'i-full',
  },
  ARROWS = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
const kbd = (t) => `<kbd aria-hidden="true">${t}</kbd>`,
  /** the keycap of a button, by its id */
  keycap = (id) => (id === 'b-move' ? kbd('← ↑ ↓ →') : kbd(Object.keys(KEYS).find((k) => KEYS[k] === id).toUpperCase()));
/** the same in a drawing */
function drawnCap(p, x, y, t) {
  const g = el('g', { class: 'keycap', transform: `translate(${x} ${y})` }, p);
  el('rect', { x: -12, y: -12, width: 24, height: 24, rx: 4 }, g);
  el('text', { y: 6.5, 'text-anchor': 'middle', 'font-size': 18 }, g).textContent = t;
}
// the buttons that stand in index.html; the others are made with theirs
for (const id of Object.values(KEYS)) $(id)?.insertAdjacentHTML('afterbegin', keycap(id));
/** a letter or digit by what is printed on the key; on a layout without Latin letters by its place */
const keyOf = (e) => (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : (/^(?:Key|Digit|Numpad)(\w)$/.exec(e.code)?.[1].toLowerCase() ?? e.key));
/** the ring that lies that way from the Golem, or null if two lie equally near it */
function ringTo([x, y]) {
  const [o, p] = SEAT[S.zone],
    [a, b] = neighbours()
      .map((z) => [z, ((SEAT[z][0] - o) * x + (SEAT[z][1] - p) * y) / Math.hypot(SEAT[z][0] - o, SEAT[z][1] - p)])
      .sort((u, v) => v[1] - u[1]);
  return a[1] > 0.5 && a[1] - b[1] > 0.01 ? a[0] : null;
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select')) return;
  const k = keyOf(e);
  if (k === 'q' || k === 'e') return turn(k === 'q' ? -1 : 1);
  if (ARROWS[k]) e.preventDefault(); // not the page
  if (e.repeat) return;
  if (k === 'm') return Snd.set({ muted: !Snd.levels.muted });
  if (S.phase === 'pick' && k >= 1 && k <= S.offers.length) return act({ type: 'pick', i: k - 1 });
  if (ARROWS[k]) {
    if (busy || S.phase !== 'play' || !Sim.learnt(S, 'move')) return;
    const to = ringTo(ARROWS[k]);
    return to === null ? (clearInk(), refuse('no ring that way')) : act({ type: 'move', to });
  }
  const b = $(KEYS[k]);
  if (b?.checkVisibility({ visibilityProperty: true })) b.click();
});
