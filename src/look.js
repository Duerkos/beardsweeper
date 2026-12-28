// How each rock looks. crust is the outside, inner the walls of a hole: both are
// art of Astro Beards brought down to 16 by 16 dots, times a tint. dust is what
// flies off a dig.
export const LOOKS = {
  riverdale: { crust: ['dirt_a', 'dirt_b'], crustTint: [0.8, 1.75, 0.75], inner: ['dirt_a', 'dirt_b'], tint: [1.6, 1.5, 1.4], gem: '#35d6f2', dust: ['#8a5a3a', '#6b4329', '#5fae45'] },
  glacia: { crust: ['ice_a', 'ice_b'], crustTint: [1.35, 1.25, 1.2], inner: ['ice_a', 'ice_b'], tint: [0.62, 0.78, 0.9], gem: '#ff4f6e', dust: ['#d8f1ff', '#8fcdee', '#4e9cc8'] },
  ferrox: { crust: ['stone_a', 'stone_b'], crustTint: [1.95, 1.3, 0.95], inner: ['stone_a', 'stone_b'], tint: [1.5, 0.95, 0.75], gem: '#4be36b', dust: ['#c98f55', '#8a5a33', '#6d4632'] },
  prisma: { crust: ['stone_a', 'stone_b'], crustTint: [1.75, 1.1, 2.1], inner: ['stone_a', 'stone_b'], tint: [1.1, 0.72, 1.5], gem: '#ffd447', dust: ['#d79bff', '#8b4fc4', '#5b3590'] },
  onyx: { crust: ['stone_a', 'stone_b'], crustTint: [0.95, 1.05, 1.3], inner: ['magma_a', 'magma_b'], tint: [0.95, 0.75, 0.85], gem: '#c77bff', dust: ['#4a5064', '#262a38', '#ff9a3c'] },
};
export const DIGITS = ['#fff', '#6fd3ff', '#8dff7a', '#ffb03d', '#ff7ab8', '#ff5a4a', '#c9a2ff', '#f3e9d2'];
