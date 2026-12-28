// The pictures hidden in Onyx, seen from the front. A letter is a colour. Each is a
// few blocks deep, thicker in the middle (full: as deep everywhere).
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
  ],
  foreman: [
    { name: 'A butterfly', art: ['....K.....K....', '.....K...K.....', 'OOOO..K.K..OOOO', 'OYYOOO.K.OOOYYO', 'OYYYOOOKOOOYYYO', 'OOYYYOOKOOYYYOO', '.OOYYOOKOOYYOO.', '..OOOOOKOOOOO..', '...OOOOKOOOO...', '..OOVOOKOOVOO..', '.OOVVOOKOOVVOO.', '.OVVVO.K.OVVVO.', '.OOVOO.K.OOVOO.', '..OOO..K..OOO..', '...O.......O...'] },
    { name: 'A cat', art: ['..K...K........', '..KK.KK........', '..KKKKK........', '.KKYKYKK.......', '.KKKKKKK.......', '.KKKPKKK....KK.', '..KKKKK......KK', '...KKKKK.....KK', '...KKKKKKK...KK', '...KKKKKKKK..KK', '...KWKKKKKKK.KK', '...KWKKKKKKKKK.', '...KWKKKKKKKK..', '...KKKKKKKKKK..', '..WWK.WWWKKK...'] },
    { name: 'A miner', art: ['....BBBBB......', '...BBBYBBB.....', '..BBBBBBBBB.SS.', '...TTTTTTT.SSN.', '...TKTTTKT.S.N.', '...TTNNNTT.S.N.', '..WWWWWWWWW..N.', '.BWWWWWWWWWB.N.', 'BBBWWWWWWWBBBN.', 'BB.WWWWWWW.BTT.', 'TT.BWWWWWB...N.', '...YYYYYYY...N.', '...BBBBBBB...N.', '...NNN.NNN.....', '..NNNN.NNNN....'] },
    { name: 'A castle', art: ['.......RRR.....', '.......RR......', '.......N.......', '.....S.S.S.....', '.....SSSSS.....', 'S.S..SKSKS..S.S', 'SSS..SSSSS..SSS', 'SKS..SSSSS..SKS', 'SSSS.SSSSS.SSSS', 'SSSSSSSSSSSSSSS', 'SSSSSSSSSSSSSSS', 'SKSSSSNNNSSSSKS', 'SSSSSNNNNNSSSSS', 'SSSSSNNNNNSSSSS', 'SSSSSNNNNNSSSSS'] },
    { name: 'A ship', art: ['.......NR......', '.......NRR.....', '...WWW.N.......', '...WWWWNWWWW...', '..WWWWWNWWWWW..', '..WWWWWNWWWWWW.', '..WWWWWNWWWWWW.', '...WWWWNWWWWW..', '.......N.......', 'N......N......N', 'NN.....N.....NN', 'NNNNNNNNNNNNNNN', '.NYNNYNNYNNYNN.', '.NNNNNNNNNNNNN.', '..NNNNNNNNNNN..'] },
    { name: 'A long neck', art: ['.........GGGG..', '........GGKGGG.', '........GGGGGG.', '........GGG....', '........GGG....', '.......GGG.....', '.......GGG.....', '...GGGGGGG.....', '..GGGGGGGGG....', '.GGGGGGGGGG....', 'GGGGGGGGGGG....', 'GG.GGGGGGGG....', 'G..GGG..GGG....', '...GG....GG....', '...GG....GG....'] },
  ],
};
