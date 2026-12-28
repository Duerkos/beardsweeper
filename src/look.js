// How each rock looks. crust is the outside, inner the walls of a hole: both are
// art of Astro Beards brought down to 16 by 16 dots, times a tint. dust is what
// flies off a dig. Red belongs to the gems alone: no rock, number or light is red.
export const RUBY = '#ff1744';
export const LOOKS = {
  riverdale: { crust: ['dirt_a', 'dirt_b'], crustTint: [0.8, 1.75, 0.75], inner: ['dirt_a', 'dirt_b'], tint: [1.35, 1.5, 1.45], dust: ['#80603f', '#5f482e', '#5fae45'] },
  glacia: { crust: ['ice_a', 'ice_b'], crustTint: [1.35, 1.25, 1.2], inner: ['ice_a', 'ice_b'], tint: [0.62, 0.78, 0.9], dust: ['#d8f1ff', '#8fcdee', '#4e9cc8'] },
  ferrox: { crust: ['stone_a', 'stone_b'], crustTint: [1.75, 1.55, 0.95], inner: ['plate_a', 'plate_b'], tint: [0.9, 0.85, 0.95], dust: ['#c9ab62', '#8a743f', '#6d5a32'] },
  prisma: { crust: ['stone_a', 'stone_b'], crustTint: [1.75, 1.1, 2.1], inner: ['stone_a', 'stone_b'], tint: [1.1, 0.72, 1.5], dust: ['#ffffff', '#c9d4ea', '#8b95b0'] },
  onyx: { crust: ['stone_a', 'stone_b'], crustTint: [0.85, 1.0, 1.3], inner: ['stone_a', 'stone_b'], tint: [0.62, 0.75, 1.05], dust: ['#4a5064', '#262a38', '#8fa6d8'] },
};
export const DIGITS = ['#fff', '#6fd3ff', '#8dff7a', '#ffc23d', '#d68bff', '#fff36b', '#4ff0d0', '#f3e9d2'];
// The colours of Prisma: for the buttons, as a tint on the stone, and the sign on
// each block, for eyes that mix up colours.
export const HUES = [
  { name: 'yellow', css: '#f5cf3a', sign: ['..#..', '.###.', '#####', '.....', '.....'] },
  { name: 'green', css: '#4fbf4a', sign: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'] },
  { name: 'cyan', css: '#45d6e6', sign: ['.....', '#####', '.....', '#####', '.....'] },
  { name: 'blue', css: '#3f62e0', sign: ['.###.', '#...#', '#...#', '#...#', '.###.'] },
  { name: 'purple', css: '#a04fe0', sign: ['..#..', '..#..', '#####', '..#..', '..#..'] },
  { name: 'white', css: '#eef2fb', sign: ['#.#.#', '.....', '#.#.#', '.....', '#.#.#'] },
];
