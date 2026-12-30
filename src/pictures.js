// The pictures hidden in Onyx. Those of Cadet and Miner are drawings, seen from the front:
// a letter is a colour, and each is a few blocks deep, thicker in the middle (full: as
// deep everywhere). Those of Foreman are models in 3D, built in tools/models/. They are
// played in this order and saves keep their positions: add new ones at the end, never
// move one.
import { MODELS } from './models.js';
export const PAINT = {
  K: '#3a4052', W: '#f4f6ff', R: '#f03a52', O: '#ff9a3c', Y: '#ffd447', G: '#56c24e', B: '#3f7be0', C: '#7fe3ff',
  P: '#ff9ad0', V: '#a45ae8', N: '#94613c', T: '#e6bd86', S: '#aab6cc',
};
export const PICTURES = {
  cadet: [
    { name: 'A heart', art: ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'], full: true },
    { name: 'A mushroom', art: ['.RRR.', 'RWRWR', 'RRRRR', '..T..', '.TTT.'], full: true },
    { name: 'A tree', art: ['..G..', '.GGG.', 'GGGGG', '..N..', '..N..'] },
    { name: 'A pickaxe', art: ['SSSS.', '...NS', '..N.S', '.N..S', 'N...S'] },
    { name: 'A duck', art: ['.YY..', 'OKY..', '.Y..Y', '.YYYY', '.YYY.'] },
    { name: 'A house', art: ['..R..', '.RRR.', 'RRRRR', '.TNT.', '.TNT.'], full: true },
    { name: 'A fish', art: ['..O..', '.OO.O', 'OKOOO', '.OO.O', '..O..'] },
    { name: 'A mug', art: ['CCC..', 'CCCCC', 'CCC.C', 'CCCCC', 'CCC..'], full: true },
    { name: 'An umbrella', art: ['.VVV.', 'VVVVV', 'V.S.V', '..S..', '.SS..'] },
    { name: 'A key', art: ['.YYY.', '.Y.Y.', '.YYY.', '..Y..', '..YY.'] },
    { name: 'A cat', art: ['K...K', 'KKKKK', 'KYKYK', 'KKPKK', '.KKK.'] },
    { name: 'A skull', art: ['WWWWW', 'WKWKW', 'WWWWW', '.WWW.', '.W.W.'] },
  ],
  miner: [
    { name: 'A rocket', art: ['....RR....', '...RRRR...', '...WWWW...', '...WCCW...', '...WCCW...', '...WWWW...', '..RWWWWR..', '.RRWWWWRR.', '.R..OO..R.', '....YY....'] },
    { name: 'A dwarf', art: ['..BBBBBB..', '.BBBYYBBB.', '..TTTTTT..', '..TKTTKT..', '..TTNNTT..', '.WWWWWWWW.', '.WWWWWWWW.', '..WWWWWW..', '...WWWW...', '....WW....'] },
    { name: 'An apple', art: ['.....NN...', '....NGGG..', '.RRRNRRR..', 'RRRRRRRRR.', 'RWRRRRRRR.', 'RWRRRRRRR.', 'RRRRRRRRR.', '.RRRRRRR..', '.RRRRRRR..', '..RR.RR...'] },
    { name: 'A whale', art: ['..C.C.....', '...C......', '...C...B.B', '.BBBBB.BBB', 'BBBBBBB.B.', 'BBKBBBBBB.', 'BBBBBBBBB.', 'BBBBBBBBB.', 'WWWWBBBB..', '.WWWWBB...'] },
    { name: 'A sailing boat', art: ['....N.....', '....NW....', '...WNWW...', '..WWNWWW..', '.WWWNWWWW.', 'WWWWNWWWWW', '....N.....', 'RRRRRRRRRR', '.RRRRRRRR.', '..RRRRRR..'] },
    { name: 'A cactus', art: ['....GG....', '...GGGG...', 'GG.GGGG...', 'GG.GGGG.GG', 'GG.GGGG.GG', 'GGGGGGG.GG', '.GGGGGGGGG', '...GGGGGG.', '..OOOOOO..', '...OOOO...'] },
    { name: 'A penguin', art: ['...KKKK...', '..KKKKKK..', '..KWKKWK..', '..KKOOKK..', '.KKWWWWKK.', 'KKWWWWWWKK', 'K.WWWWWW.K', '..WWWWWW..', '..KWWWWK..', '..OO..OO..'] },
    { name: 'A pickaxe', art: ['..SSSSS...', '....SSSS..', '......NSS.', '.....NNNSS', '....NNN.SS', '...NNN..SS', '..NNN...SS', '.NNN....S.', 'NNN.......', 'NN........'] },
    { name: 'A dinosaur', art: ['.....GGGG.', '.....GKGGG', '.....GGGGG', '.....GGG..', 'G...GGGG..', 'GG.GGGGGG.', 'GGGGGGG.G.', '.GGGGGG...', '..GG.GG...', '..G...G...'] },
    { name: 'A snowman', art: ['...KKKK...', '..KKKKKK..', '...WWWW...', '...KWWK...', '...WOOW...', 'N.RRRRRR.N', '.NWWWWWWN.', '.WWWKKWWW.', '.WWWWWWWW.', '..WWWWWW..'] },
    { name: 'A gem', art: ['..........', '..VVVVVV..', '.VVPVVPVV.', 'VVPVVVVPVV', 'VVVVVVVVVV', 'VVVVVVVVVV', '.VVVVVVVV.', '..VVVVVV..', '...VVVV...', '....VV....'] },
    { name: 'A magic potion', art: ['...NNN....', '...WWW....', '....W.....', '....W.....', '...WWW....', '..WGGGW...', '.WGGGGGW..', '.WGWGGGW..', '.WGGGGGW..', '..WWWWW...'] },
    { name: 'A little ghost', art: ['..PPPPPP..', '.PPPPPPPP.', 'PPPPPPPPPP', 'PWWPPPPWWP', 'PWKPPPPKWP', 'PPPPPPPPPP', 'PPPPPPPPPP', 'PPPPPPPPPP', 'PP.PPPP.PP', 'P...PP...P'] },
    { name: 'A dagger', art: ['........SS', '.......SSS', '......SSS.', '.....SSS..', '.Y..SSS...', '.YYSSS....', '..YYS.....', '..NYY.....', '.NN.YY....', 'NN........'] },
    { name: 'A controller', art: ['..........', '.KKK..KKK.', 'KKKKKKKKKK', 'KKSKKKKSKK', 'KSSSKKSSSK', 'KKSKKKKSKK', 'KKKKKKKKKK', 'KKKKKKKKKK', 'KK......KK', 'K........K'] },
    { name: 'A bunny', art: ['.WW....WW.', '.WP....PW.', '.WP....PW.', '.WWWWWWWW.', 'WWWWWWWWWW', 'WWKWWWWKWW', 'WWKWWWWKWW', 'WPWWPPWWPW', 'WWWWWWWWWW', '.WWWWWWWW.'] },
    { name: 'A star', art: ['....YY....', '....YY....', '...YYYY...', 'YYYYYYYYYY', '.YYKYYKYY.', '..YKYYKY..', '..YYYYYY..', '.YYYYYYYY.', '.YYY..YYY.', 'YY......YY'] },
    { name: 'A small alien', art: ['.C......C.', '..C....C..', '.CCCCCCCC.', 'CCKCCCCKCC', 'CCKCCCCKCC', 'CCCCCCCCCC', '.CCCCCCCC.', '..C.CC.C..', '.C..CC..C.', 'C........C'] },
    { name: 'A lollipop', art: ['...RRRR...', '..RWWWWR..', '.RWRRRRWR.', '.RWRWWRWR.', '.RWRWRRWR.', '.RWRRWWRR.', '..RWWRRR..', '...RRRR...', '....NN....', '....NN....'] },
    { name: 'A tank', art: ['..........', '...GGGG...', '..GGGGGGGG', '..GGGGG...', '.GGGGGGGG.', 'GGGGGGGGGG', 'GGGGGGGGGG', 'KKKKKKKKKK', 'KSKSKSKSKK', '.KKKKKKKK.'] },
  ],
  foreman: MODELS,
};
