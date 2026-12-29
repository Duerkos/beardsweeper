# Block Sweeper
Volumetric minesweeper with cube blocks, three.js, one self-contained `index.html`. See README.md for the rules and layout.

- `index.html` is built: edit `src/`, run `npm run build`, and commit both.
- Run `npm test` after any change to the rules or rocks, and `npm run play-test` after any change to the screens. Look at the pictures in `shots/`.
- Asked for by Vicente (2026-12-28): Minecraft-like cubes, digging in, gems that break if taken out too early, and above all accessible. No incremental parts: every rock is open from the start.
- A number belongs to the block that was dug and counts all 26 blocks around it, like standard minesweeper. Vicente did not understand the first version, with numbers on walls that counted the 6 touching blocks (2026-12-28). It is one slightly see-through number facing the player, with no block or square around it: that was too much clutter (Vicente, 2026-12-28).
- One rock, Ferrox (`src/shells.js`), has surface numbers to compare: each side of the cube is a normal minesweeper board of rows and columns, played shell by shell. Vicente did not understand numbers on the walls of holes.
- Riverdale and Ferrox are good as they are (Vicente, 2026-12-28). The other rocks must be puzzles of another kind, not only bigger gems (`src/kinds.js`): Glacia counts in straight lines, Prisma has a count per colour, Onyx is Picross 3D (Vicente's idea: real pictures, the real rules, 5x5, 10x10 and 15x15). All five rocks stay (Vicente, 2026-12-28).
- Onyx pictures are in `src/pictures.js`. After a change run `node tools/pictures.mjs`, which writes `src/clues.js`; every picture must be solvable one line at a time. The rules must be explained clearly in the game itself, not only by hints (Vicente, 2026-12-29): `RULES` in `src/main.js`.
- A marked block changes colour completely, to one used nowhere else, and red gems must be easy to tell from reddish blocks (Vicente, 2026-12-28). Done as: all gems are rubies, a mark is a ruby red block, and no rock, number or light is red.
- Every rock must be solvable from what is on screen, with no guess (Vicente, 2026-12-28).
- As in Planet Sweeper: no screen shake, the dwarf never hides a number for long, a hold never turns into a dig, short UI text, only Kenney's sounds, and the dwarf's lines are Vicente's own (ask before adding new ones).
