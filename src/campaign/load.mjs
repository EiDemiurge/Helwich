// Node's way in to the campaign's plain scripts, as src/sim/load.mjs is for the rules.
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const run = (f, names) => new Function(`${read(f)}\nreturn { ${names} };`)();
export const { CHAPTERS, learntBy, shownBy } = run('./chapters.js', 'CHAPTERS, learntBy, shownBy');
export const loadLevels = () => run('./levels.js', 'LEVELS').LEVELS;
