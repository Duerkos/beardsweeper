// The pictures hidden in Onyx: models in 3D, built in tools/models/ and written to models.js
// by tools/pictures.mjs. They are played in this order and saves keep their positions: add
// new ones at the end, never move one.
import { MODELS } from './models.js';
export const PAINT = {
  K: '#3a4052', W: '#f4f6ff', R: '#f03a52', O: '#ff9a3c', Y: '#ffd447', G: '#56c24e', B: '#3f7be0', C: '#7fe3ff',
  P: '#ff9ad0', V: '#a45ae8', N: '#94613c', T: '#e6bd86', S: '#aab6cc',
};
/** A line of models.js: name, word, size, a colour for each block in runs, and the lines that
 *  show their number. The word stands for the picture until it is found: a nudge, never the answer. */
const read = (t) => { const [name, word, size, model, clues] = t.split('|'); return { name, word, size: size.split('x').map(Number), model, clues }; };
export const PICTURES = Object.fromEntries(Object.entries(MODELS).map(([l, t]) => [l, t.trim().split('\n').map(read)]));
