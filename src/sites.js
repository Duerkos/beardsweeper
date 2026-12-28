import { Rock } from './rules.js';
import { Shells } from './shells.js';

// The rocks to dig. size is in blocks; gems is the share of blocks that are gem.
// piece: the shape of every gem. flat: the rock of shells.js, with surface numbers.
const round = (r) => (x, y, z, [a, b, c]) => {
  const d = [x - (a - 1) / 2, y - (b - 1) / 2, z - (c - 1) / 2].map(Math.abs);
  return d[0] + d[1] + d[2] <= (a + b + c - 3) / 2 - r;
};
export const SITES = [
  { id: 'riverdale', name: 'Riverdale', tag: 'Loose gems', gems: 0.12,
    rule: 'Every gem is one block. The classic, in 3D.',
    size: { cadet: [4, 4, 4], miner: [5, 5, 5], foreman: [6, 6, 6] } },
  { id: 'glacia', name: 'Glacia', tag: 'Long gems', gems: 0.14, piece: 'pair',
    rule: 'Every gem is two blocks long, and two gems never touch side by side. Numbers count blocks, so a whole gem is 2.',
    size: { cadet: [4, 5, 4], miner: [5, 6, 4], foreman: [6, 6, 5] } },
  { id: 'ferrox', name: 'Ferrox', tag: 'Surface numbers', gems: 0.17, flat: true,
    rule: 'Every side is a normal minesweeper board: a number counts the 8 blocks around it on that side. Open all the safe blocks and the shell comes off, with the next cube under it.',
    size: { cadet: [4, 4, 4], miner: [5, 5, 5], foreman: [6, 6, 6] } },
  { id: 'prisma', name: 'Prisma', tag: 'Giant gems', gems: 0.24, piece: 'giant', keep: round(1),
    rule: 'Every gem is a giant of 2 by 2 by 2 blocks, and giants never touch side by side. Numbers count blocks, so a whole gem is 8.',
    size: { cadet: [5, 5, 5], miner: [6, 6, 6], foreman: [7, 6, 7] } },
  { id: 'onyx', name: 'Onyx', tag: 'Longest gems', gems: 0.15, piece: 'bar',
    rule: 'A big rock where every gem is three blocks in a row, and two gems never touch side by side. Numbers count blocks.',
    size: { cadet: [5, 5, 5], miner: [6, 6, 5], foreman: [6, 7, 6] } },
];
export const rockOf = (site, ...a) => new (site.flat ? Shells : Rock)(site, ...a);
// gems: more or fewer of them. think: may a move need two numbers together?
// hard: how many such moves a rock has at least, and most: at most, as a share of
// the digs. digs: the least work, and opens: the most that the first dig opens,
// both as a share of the blocks.
export const LEVELS = [
  { id: 'cadet', name: 'Cadet', gems: 0.85, think: false, hard: 0, most: 0, digs: 0.16, opens: 0.5 },
  { id: 'miner', name: 'Miner', gems: 0.95, think: true, hard: 2, most: 0.2, digs: 0.2, opens: 0.36 },
  { id: 'foreman', name: 'Foreman', gems: 1.1, think: true, hard: 5, most: 0.4, digs: 0.2, opens: 0.36 },
];
