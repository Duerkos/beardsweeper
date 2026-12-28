# Block Sweeper

Minesweeper you dig into: a floating rock of cube blocks with gems inside, in the world of Astro Beards. The sister of Planet Sweeper. Open `index.html` in a browser: it is one file, with no server, install or network needed. Made for phones held upright; a mouse and wide screens work too.

## How to play
- **Tap** a block to dig, **hold** it (or right-click) to mark it as a gem, **drag** to turn the rock, **pinch** or scroll to zoom.
- A dug block turns into a **glass block with a number** that always faces you: the gem blocks hidden in the 26 blocks around it, corners too, as in minesweeper. A 0 opens all of them.
- **Tap a number** to see just the blocks it counts, and tap outside to go back. When all its gems are marked, a tap digs the rest.
- Dig the rock at all sides of a gem and it **comes loose** by itself. Hit it before that and it **breaks**. Freed gems lower the numbers around them, and a number that reaches 0 opens all around it, so one gem can set off a chain.
- **LOOK IN** takes layers off the side you see, to read what is inside. **HINT** shows a move that the numbers prove, and why.
- Three stars: free the gems, break none, use no hint. After three broken gems you can dig on, without stars.

| Rock | Its rule |
|---|---|
| Riverdale | Loose gems of one block |
| Glacia | Long gems of two blocks that never touch each other |
| Ferrox | Surface numbers: every side of the cube is a normal minesweeper board, and a number counts the 8 blocks around it on that side. Open all the safe blocks and the shell comes off, with the next cube under it |
| Prisma | Giant gems of 2 by 2 by 2 blocks |
| Onyx | Gems of three blocks in a row, in a big rock |

Three levels (Cadet, Miner, Foreman) change the size, the gems, and whether numbers must be combined. **No rock needs a guess:** every shell of Ferrox starts with an opening made for you. A dig is kept when the page closes.

Keys: arrows turn, M mark mode, H hint, [ and ] take layers off, Esc menu.

## Working on it
```
npm install
npm run build       # src/ and assets/ into index.html
npm test            # the rules: the hints alone clear every kind of rock
npm run play-test   # plays the built game by touch in Edge, pictures in shots/
node tools/stats.mjs 30   # how long and how hard the rocks are, for tuning
```
- `src/rules.js` the rules, the fair rocks and the hints (no screen), `src/shells.js` the rock with surface numbers, `src/sites.js` the rocks and levels.
- `src/view.js` the 3D, `src/tiles.js` the block pictures, `src/dwarf.js` the dwarf out of boxes, `src/main.js` the screens and touch, `src/chatter.js` the dwarf's lines.

## Credits
Art and lines from Astro Beards (IronBeardCoffee), by way of Planet Sweeper. Sound effects and font by [Kenney](https://kenney.nl) (CC0). [three.js](https://threejs.org) (MIT).
