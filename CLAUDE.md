# Block Sweeper
Volumetric minesweeper with cube blocks, three.js, one self-contained `index.html`. See README.md for the rules and layout.

- `index.html` is built: edit `src/`, run `npm run build`, and commit both.
- Run `npm test` after any change to the rules or rocks, and `npm run play-test` after any change to the screens. Look at the pictures in `shots/`.
- Asked for by Vicente (2026-12-28): Minecraft-like cubes, digging in, gems that break if taken out too early, and above all accessible. No incremental parts: every rock is open from the start.
- Numbers count the 6 blocks that touch a hole, not 26: that is what keeps them readable. Only steel counts 26, and it lights them.
- As in Planet Sweeper: no screen shake, the dwarf never hides a number for long, a hold never turns into a dig, short UI text, only Kenney's sounds, and the dwarf's lines are Vicente's own (ask before adding new ones).
