// Node's way in to the rules: src/sim/rules.js is a plain script (the page pastes it into its main script), so it is
// evaluated here as a function body that hands back the `Sim` it defines. Same text, same engine as the page.
//   import { Sim } from '../src/sim/load.mjs';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./rules.js', import.meta.url), 'utf8');
export const Sim = new Function(`${src}\nreturn Sim;\n//# sourceURL=${new URL('./rules.js', import.meta.url).href}`)();
