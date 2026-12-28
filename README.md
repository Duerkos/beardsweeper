# Block Sweeper

Minesweeper you dig into: a floating rock of cube blocks with gems inside, in the world of Astro Beards. The sister of Planet Sweeper. Open `index.html` in a browser: it is one file, with no server, install or network needed. Made for phones held upright; a mouse and wide screens work too.

## How to play
- **Tap** a block to dig, **hold** it (or right-click) to mark it as a gem, **drag** to turn the rock, **pinch** or scroll to zoom.
- A number on the wall of a hole counts the gem blocks that touch that hole: ahead, behind, left, right, above and below, so 6 at most. Rest your finger on the wall (or point at it) to see which blocks it counts; slide off to dig nothing.
- Dig all the rock off a gem and it **comes loose** by itself. Hit it before that and it **breaks**. Freed gems lower the numbers around them, and a hole that reaches 0 opens all it touches, so one gem can set off a chain.
- **LOOK IN** takes layers off the side you see, to read what is inside. **HINT** shows a move that the numbers prove, and why.
- Three stars: free the gems, break none, use no hint. After three broken gems you can dig on, without stars.

| Rock | Its rule |
|---|---|
| Riverdale | Loose gems of one block |
| Glacia | Long gems of two blocks that never touch each other |
| Ferrox | Steel sensors that count the gems in all 26 blocks around them |
| Prisma | Giant gems of 2 by 2 by 2 blocks |
| Onyx | Long gems and sensors in a big rock |

Three levels (Cadet, Miner, Foreman) change the size, the gems, and whether numbers must be combined. **No rock needs a guess.** A dig is kept when the page closes.

Keys: arrows turn, M mark mode, H hint, [ and ] take layers off, Esc menu.

## Working on it
```
npm install
npm run build       # src/ and assets/ into index.html
npm test            # the rules: the hints alone clear every kind of rock
npm run play-test   # plays the built game by touch in Edge, pictures in shots/
node tools/stats.mjs 30   # how long and how hard the rocks are, for tuning
```
- `src/rules.js` the rules, the fair rocks and the hints (no screen), `src/sites.js` the rocks and levels.
- `src/view.js` the 3D, `src/tiles.js` the block pictures, `src/dwarf.js` the dwarf out of boxes, `src/main.js` the screens and touch, `src/chatter.js` the dwarf's lines.

## Credits
Art and lines from Astro Beards (IronBeardCoffee), by way of Planet Sweeper. Sound effects and font by [Kenney](https://kenney.nl) (CC0). [three.js](https://threejs.org) (MIT).
