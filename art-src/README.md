# Helwich, look round 12

> The round 12 pack's README, kept for the generators. In this repo the page is built from `../src/`, the SVGs are in `../art/`, the films in `../films/`, `tokens.json` at the root, and these generators (`src/` below) are here in `art-src/`.

Unpack into `Pipeline/Projects/Helwich/V2/look/round12/`. What everything is and what comes next: *Helwich V2 - Visual Spec v3* in the vault.

- `helwich-demo-round12.html`: the demo, one file. Opens with a double click; films 1 to 4 have to lie next to it as film1.mp4 to film4.mp4. Edit it by hand from here on.
- `art/`: every drawing as SVG. Golem B is at rest, D the profile for walking; L R turn, Bk glances, S shrugs, M and T find the stone. Daimons: rest, blink, hit1-3, shut, wake, feel1-2, lion also yawn1-3.
- `tokens.json`: colours, places, sizes.
- `src/`: the generators. `import mask12; mask12.frames("P", 2)` gives every pose of the lion (C, 2 = Huorn; Y, 1 = Vulture). `golem9.puppet(uid, yaw, roll, lift, arm, glow, eyes, bow)` draws the Golem; set `golem9.WARM` to `#cd8250` and `COOL` to `#94607a` for the ginger horns. `film.c` renders the old films. `u12.py` is the test run (Playwright; change the paths at the top).
