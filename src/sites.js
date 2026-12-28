// The rocks to dig. size is in blocks; gems is the share of blocks that are gem.
// piece: the shape of every gem. sensors: the share of blocks that are steel.
const round = (r) => (x, y, z, [a, b, c]) => {
  const d = [x - (a - 1) / 2, y - (b - 1) / 2, z - (c - 1) / 2].map(Math.abs);
  return d[0] + d[1] + d[2] <= (a + b + c - 3) / 2 - r;
};
export const SITES = [
  { id: 'riverdale', name: 'Riverdale', tag: 'Loose gems', gems: 0.25,
    rule: 'Every gem is one block. Dig all the rock off it and it comes loose.',
    size: { cadet: [4, 4, 4], miner: [5, 5, 5], foreman: [6, 6, 6] } },
  { id: 'glacia', name: 'Glacia', tag: 'Long gems', gems: 0.26, piece: 'pair',
    rule: 'Every gem is two blocks long, and two gems never touch side by side. Find one half and the other is next to it.',
    size: { cadet: [4, 5, 4], miner: [5, 6, 4], foreman: [6, 7, 5] } },
  { id: 'ferrox', name: 'Ferrox', tag: 'Steel sensors', gems: 0.28, sensors: 0.07,
    rule: 'Steel cannot be dug, but it helps: its yellow number counts the gems in all 26 blocks around it, corners too. Tap it to see them.',
    size: { cadet: [4, 4, 4], miner: [5, 5, 5], foreman: [6, 6, 6] } },
  { id: 'prisma', name: 'Prisma', tag: 'Giant gems', gems: 0.34, piece: 'giant', keep: round(1),
    rule: 'Every gem is a giant of 2 by 2 by 2 blocks, and giants never touch side by side. Find where each one fits.',
    size: { cadet: [6, 5, 5], miner: [6, 6, 6], foreman: [7, 7, 7] } },
  { id: 'onyx', name: 'Onyx', tag: 'Everything', gems: 0.26, piece: 'pair', sensors: 0.06,
    rule: 'Long gems and steel sensors in one big rock. For when the others are easy.',
    size: { cadet: [5, 5, 5], miner: [6, 6, 6], foreman: [6, 7, 6] } },
];
// gems: more or fewer of them. think: may a move need two numbers together?
// hard: how many such moves a rock has at least. digs: the least work, and
// opens: the most that the first dig opens, both as a share of the blocks.
export const LEVELS = [
  { id: 'cadet', name: 'Cadet', gems: 0.85, think: false, hard: 0, digs: 0.16, opens: 0.35 },
  { id: 'miner', name: 'Miner', gems: 1, think: true, hard: 2, digs: 0.2, opens: 0.28 },
  { id: 'foreman', name: 'Foreman', gems: 1.12, think: true, hard: 6, digs: 0.22, opens: 0.2 },
];
