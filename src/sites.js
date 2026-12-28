import { Rock } from './rules.js';
import { Shells } from './shells.js';
import { Sight, Colors } from './kinds.js';
import { Picross } from './picross.js';

// The rocks to dig, each a puzzle of its own. size is in blocks; gems is the share of
// blocks that are gem. kind: the class with its rules. how: what a number means, in
// the help. where: the same in a few words, for the hints. meet: said after the first
// dig of a lesson.
const CUBES = { cadet: [4, 4, 4], miner: [5, 5, 5], foreman: [6, 6, 6] };
export const SITES = [
  { id: 'riverdale', name: 'Riverdale', tag: 'The classic', gems: 0.12, kind: Rock, size: CUBES,
    rule: 'Minesweeper in 3D: a number counts the gems in all the blocks around it, corners too.',
    how: 'A dug block turns into a number: the gems hidden in all the blocks around it, corners too.', where: 'around it',
    meet: 'Every number was a block. It counts the gems in all the blocks around it.' },
  { id: 'glacia', name: 'Glacia', tag: 'Straight lines', gems: 0.23, kind: Sight, size: CUBES,
    rule: 'Numbers see through the ice, but only in straight lines: left, right, up, down, front and back, all the way to the edge. Nothing diagonal counts.',
    how: 'A dug block turns into a number: the gems in the straight lines from it, in all six directions, all the way through the ice.', where: 'in its lines',
    meet: 'Every number was a block. It counts the gems in straight lines from it, all the way through.' },
  { id: 'ferrox', name: 'Ferrox', tag: 'Surface numbers', gems: 0.17, kind: Shells, flat: true, size: CUBES,
    rule: 'Every side is a normal minesweeper board: a number counts the 8 blocks around it on that side. Open all the safe blocks and the shell comes off, with the next cube under it.',
    how: 'A dug block turns into a number: the gems in the 8 blocks around it on that side.', where: 'around it on that side',
    meet: 'Each side is a minesweeper board. A number counts the 8 blocks around it there.' },
  { id: 'prisma', name: 'Prisma', tag: 'Colour count', kind: Colors, per: { cadet: 1, miner: 2, foreman: 4 }, size: CUBES,
    rule: 'Numbers work as in Riverdale, and every colour hides the same number of gems. Found them all in one colour? The rest of it is safe.',
    how: 'A dug block turns into a number: the gems hidden in all the blocks around it, corners too. The coloured buttons show how many gems each colour still hides. Tap one to see just that colour.', where: 'around it',
    meet: 'Numbers count the gems around them. The buttons above count the gems in each colour.' },
  { id: 'onyx', name: 'Onyx', tag: 'Picross 3D', kind: Picross, rows: true, size: { cadet: [5, 5, 3], miner: [10, 10, 4], foreman: [15, 15, 5] },
    rule: 'A picture hides in the rock. A number counts its blocks in the line behind it: plain is one piece, a circle two pieces, a square three or more. Dig the rest away.',
    how: 'A number counts the picture blocks in the whole line behind it. <b>Plain:</b> all in one piece. <b>Circle:</b> in two pieces. <b>Square:</b> in three or more.</p><p>Hold a block to mark it, and slide to mark more. Tap a number when its blocks are all marked to dig the rest of the line, or when only its blocks are left to mark them all.', where: 'in its line',
    meet: 'A number counts the picture blocks in the line straight behind it, all the way through.' },
];
export const rockOf = (site, ...a) => new site.kind(site, ...a);
// gems: more or fewer of them. think: may a move need two numbers together?
// hard: how many such moves a rock has at least, and most: at most, as a share of
// the digs. digs: the least work, and opens: the most that the first dig opens,
// both as a share of the blocks.
export const LEVELS = [
  { id: 'cadet', name: 'Cadet', gems: 0.85, think: false, hard: 0, most: 0, digs: 0.16, opens: 0.5 },
  { id: 'miner', name: 'Miner', gems: 0.95, think: true, hard: 2, most: 0.2, digs: 0.2, opens: 0.36 },
  { id: 'foreman', name: 'Foreman', gems: 1.1, think: true, hard: 5, most: 0.4, digs: 0.2, opens: 0.36 },
];
