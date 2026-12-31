# Beardsweeper

Minesweeper you dig into: a floating rock of cube blocks with gems inside, in the world of Astro Beards. The sister of Planet Sweeper. Open `index.html` in a browser: it is one file, with no server, install or network needed (opened that way it has no music, which is fetched from `music/`). Made for phones held upright; a mouse and wide screens work too.

## How to play
- **Tap** a block to dig, **hold** it (or right-click) to mark it as a gem, **drag** to turn the rock, **pinch** or scroll to zoom.
- A dug block leaves a **number** that always faces you: the gem blocks hidden in the 26 blocks around it, corners too, as in minesweeper. A 0 opens all of them.
- **Tap a number** to see just the blocks it counts, and tap outside to go back. When all its gems are marked, a tap digs the rest. A tap that just misses a number still counts as a tap on it.
- **No silly breaks:** a block that a single number already proves to be a gem does not dig on a tap.
- A marked block turns completely **ruby red**, and nothing else in the game is red.
- Dig the rock at all sides of a gem and it **comes loose** by itself. Hit it before that and it **breaks**. Freed gems lower the numbers around them, and a number that reaches 0 opens all around it, so one gem can set off a chain.
- **LOOK IN** takes layers off the side you see, to read what is inside. **HINT** shows a move that the numbers prove, and why.
- Three stars: free the gems, break none, use no hint. After three broken gems you can dig on, without stars.

| Rock | Its rule |
|---|---|
| Ferrox | Surface numbers: every side of the cube is a normal minesweeper board, and a number counts the 8 blocks around it on that side. Open all the safe blocks and the shell comes off, with the next cube under it |
| Prisma | Colour count: the classic numbers, and each of the six colours hides the same number of gems. The coloured buttons count them, and show one colour alone |
| Riverdale | The classic: a number counts the gems in the 26 blocks around it |
| Onyx | A nonogram in 3D: a picture hides in the rock. A number counts its blocks in the line behind it: plain is one piece, in a circle two pieces, in a square three or more. Tap a number to clear a line whose blocks are marked, to mark a line that is all picture, or, on a plain number with one end marked, to mark all its blocks from there; hold and slide to mark many. A picture block that is dug cracks. A line without a number shows a ?: no clue, though picture can be behind it. The i button explains it all with pictures |
| Glacia | Straight lines: a number counts the gems along the six straight lines from it, all the way through the ice |

Onyx has 1500 pictures, all models in 3D: 200 for Cadet (5 blocks on the longest side, at least 3 on the others), 300 for Miner (10, at least 4) and 1000 for Foreman (15, at least 5). They come in order, but PUZZLES in the menu lists them all by number, with a word as a small hint until one is found, and the stats of each level. Any of them can be dug.

Three levels (Cadet, Miner, Foreman) change the size, the gems, and whether numbers must be combined. **No rock needs a guess:** every shell of Ferrox starts with an opening made for you. Every rock and every nonogram keeps its own dig when the page closes. The browser keeps the save for each site apart, so BACKUP in the menu exports it as text, and joins an imported one with the save that is there: the best of both.

OPTIONS, in the menu and during a dig, has sliders for the volume, the music and the effects, the sound, full screen and, on Android, which way up the game stands: portrait unless another is chosen. The browser only holds it in full screen.

Keys: arrows turn, M mark mode, H hint, [ and ] take layers off, Esc menu.

## Working on it
```
npm install
npm run build       # src/ and assets/ into index.html
npm test            # the rules: the hints alone clear every kind of rock
npm run play-test   # plays the built game by touch in Edge (or the browser at BROWSER_PATH), pictures in shots/
node tools/stats.mjs 30   # how long and how hard the rocks are, for tuning
```
- `src/rules.js` the rules, the fair rocks and the hints (no screen), `src/shells.js` Ferrox, `src/kinds.js` Glacia and Prisma, `src/picross.js` Onyx, `src/pictures.js` its pictures and `tools/models/` the 3D models they are, each with its word, made of solids (`text.mjs` and `kit.mjs` say how). Run `node tools/pictures.mjs` after a change: it checks them, chooses which numbers show and writes `src/models.js`. `src/drawings.js` has the flat drawings that Foreman had before, for digs that began on them, `src/sites.js` the rocks and levels.
- `src/view.js` the 3D, `src/tiles.js` the block pictures, `src/dwarf.js` the three dwarves out of boxes, `src/main.js` the screens and touch, `src/chatter.js` what each dwarf says, `src/transfer.js` the save as text, `src/phone.js` which way up on phones, `src/audio.js` the sounds and the music.

## Publishing
Every push to `main` puts `index.html` and `music/` on GitHub Pages (`static.yml`) and on itch.io (`deploy-itch.yml`, page `ironbeardcoffee/beardsweeper`). The itch.io one needs the repository secret `BUTLER_API_KEY`, and does nothing without it.

## Credits
The game shows them under CREDITS in the menu, with the studio's logo and handles (`credits` in `src/main.js`). Art and lines from Astro Beards (IronBeardCoffee), by way of Planet Sweeper. Music by Clement Panchout ([www.clementpanchout.com](https://www.clementpanchout.com)), from his [Free Music Pack](https://clement-panchout.itch.io/yet-another-free-music-pack) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), cut to loop, evened out in volume and compressed by `tools/music.sh`: menu RPG Music Ice Lands, Ferrox Whispering Shadows Dungeon, Prisma Tiny World Insects (Layer Exploration), Riverdale Forest Of A Thousand Masks, Onyx Space Horror Exploration (Layer Ambient), Glacia A look at what has been lost. Sound effects and font by [Kenney](https://kenney.nl) (CC0). [three.js](https://threejs.org) (MIT).
