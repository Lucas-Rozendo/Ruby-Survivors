import type { EquipmentId } from './equipment'

// Original 14-pixel silhouettes with a one-pixel transparent margin.
// The palette follows the art direction: slate, bronze, ivory, ruby and violet.
const palette: Record<string, string> = {
  K: '#17101d', S: '#485263', M: '#8292a0', H: '#e4dbca', B: '#654132',
  G: '#bb9157', Y: '#f0ca83', R: '#a62949', F: '#f46b79', V: '#69417f', L: '#b19be0', N: '#8ab394', P: '#d3e4b8',
}
const sprites: Record<EquipmentId, string[]> = {
  'crimson-seal': [
    '.....KKKK.....','...KKGYGKK....','..KGYGRGYGK...','..KGFRRRFGK...','.KGFRHRRFGK...','.KGRRHFRRGK...','.KGRRFRRRGK...','..KGFRRFGK....','...KKGGKK.....','....KRRK......','...KRGGRK.....','...KRGGRK.....','....K..K......','..............',
  ],
  'abyssal-fang': [
    '......KKKK....','.....KFRFK....','....KFRRRFK...','...KFRRRMK....','...KRRRMK.....','..KRRMSK......','..KRMSK.......',
    '..KMSK........','..KMSK........','...KSMK.......','...KMSMK......','....KMSMK.....','.....KKKK.....','..............',
  ],
  'heartseed': [
    '......K.......','..K..KNK..K...','..KNKKNKKNK...','...KNPBPNK....',
    '....KFBFK.....','...KFRHRFK....','..KBRRRRRBK...','..KBBRFRBBK...',
    '...KGBRBGK....','...KBBBBBK....','....KBNBK.....','....KNKNK.....','...KK.K.KK....','..............',
  ],
  'ossuary-crook': [
    '.........KKKK.','........KNPPK.','.......KNPMPK.','.......KNPPPK.',
    '.......KKNKK.','......KLVK....','.....KLVK.....','....KLVK......',
    '...KLVK.......','..KLVK........','.KLVK.........','KLVK..........',
    'KVK...........','.K............',
  ],
  'veil-bow': [
    '.........KKK..','.......KKGGK..','......KGGYK...','.....KGYKK....',
    '....KGBK.K....','...KGBK..K....','...KGBK.K.....','...KBBKK......',
    '...KGGK.......','....KGYK......','.....KGBK.....','......KGBK....',
    '.......KKGK...','.........KK...',
  ],
  'cinder-rod': [
    '..........KK..','.........KRFK.','........KFRFK.','.......KRRRK..',
    '.......KYGK...','......KGBK....','.....KGBK.....','....KGBK......',
    '...KGBK.......','..KGBK........','.KGBK.........','KGBK..........',
    'KBK...........','.K............',
  ],
  'oath-blade': [
    '...........KK.','..........KHK.','.........KHMMK','........KHMMK.',
    '.......KHMSK..','......KHMSK...','.....KHMSK....','..K.KHMSK.....',
    '..KGYMSK......','...KRGKGK.....','..KGBKGK......','.KGBK..K......',
    'KGBK..........','.KK...........',
  ],
  'slate-mail': [
    '...KK...KK....','..KMSKKKSMK...','.KHMSSMMSMHK..','KMMSSHHSSMMMK.',
    'KSSSSMMSSSSSK.','.KMSMMMMMSMK..','..KSMGGMSSK...','..KSSGGSSSK...',
    '..KMSRRMMSK...','..KSMRRMSSK...','..KBBGGBBBK...','..KSMSSMSSK...',
    '..KSSKKSSSK...','...KK..KKK....',
  ],
  'nightstep': [
    '..KKK...KKK...','.KMSMK.KMSMK..','.KHSSK.KHSSK..','.KSSSK.KSSSK..',
    '.KSGSK.KSGSK..','.KSSSK.KSSSK..','.KMSSK.KMSSK..','.KMSMK.KMSMK..',
    '.KMSMK.KMSMK..','KMSMBK.KMSMBK.','KMMMMMKMMMMMK.','KSSSSSKSSSSSK.',
    '.KKKKK.KKKKK..','..............',
  ],
  'ember-band': [
    '.....KKKK.....','....KRFYRK....','...KFRRRFFK...','....KYGYYK....',
    '...KGGGGBK....','..KYGKKKBGK...','.KYGK...KBGK..','.KGK.....KGK..',
    '.KGK.....KBK..','.KBGK...KGBK..','..KBGKKKGBK...','...KBGGGGK....',
    '....KKKKK.....','..............',
  ],
  'pale-eye': [
    '.....KKKK.....','....KMHHMK....','...KHLLLLMK...','...KLLKLLSK...',
    '....KMLMSK....','...KMMSSMK....','..KHMKKKMSK...','.KMK.....KSK..',
    '.KMK.....KSK..','.KSMK...KMSK..','..KSMKKKMMK...','...KSSMMMK....',
    '....KKKKK.....','..............',
  ],
  'hollow-bell': [
    '.....KKK......','....KGYGK.....','.....KBK......','....KGGGK.....',
    '...KYGGBBK....','...KYGGBBK....','...KYGGBBK....','..KYYGGGBBK...',
    '.KYYGGGGGBBK..','.KGGGGGGGGGK..','..KKKRGKKKK...',
    '.....KFK......','......K.......','..............',
  ],
  'crimson-anchor': [
    '.....KKK......','....KFRFK.....','...KFRHRFK....','....KRFRK.....',
    '.....KVK......','..KKKLVKKKK...','.KSVGLLGSVSK..','..KKKLVKKKK...',
    '.....KVK......','.KK..KVK..KK..','KLVK.KVK.KVLK.','KLLVKLVKVLVMK.',
    '.KLLLVLVLLLK..','..KKKKKKKKK...',
  ],
  'violet-spire': [
    '..........K...', '.........KLK..', '........KLVLK.', '.......KLVVLK.',
    '.......KLVLK..', '......KYGKK...', '.....KGBK.....', '....KGBK......',
    '...KGBK.......', '..KGBK........', '.KGBK.........', 'KGBK..........',
    'KBK...........', '.K............',
  ],
  'crypt-edge': [
    '...........KK.', '..........KHK.', '.........KHMK.', '........KHMK..',
    '.......KHMSK..', '......KMRSK...', '.....KMRRK....', '..K.KMRRK.....',
    '..KGGMRK......', '...KYGKK......', '..KBGKGK......', '.KBGK..K......',
    'KBGK..........', '.KK...........',
  ],
  'husk-coat': [
    '....KKKK......', '...KGBBGK.....', '..KGGKKGGK....', '.KGBBHHBBGK...',
    'KGBBMMSSBBGK..', 'KGBBMMSSBBGK..', '.KKGMMSSGKK...',
    '...KGBKBGK....', '..KGBBKBBGK...', '..KGBBKBBGK...', '..KGBBKBBGK...',
    '..KGBBKBBGK...', '.KGBBKKBBBGK..', '..KKK..KKKK...',
  ],
  'ash-treads': [
    '..KKK...KKK...', '.KHMK..KHMK...', '.KMMK..KMMK...', '.KBSK..KBSK...',
    '.KGMK..KGMK...', '.KBSK..KBSK...', '.KMSK..KMSK...', '.KMSK..KMSK...',
    'KMMBK.KMMBK...', 'KMMMKKKMMMK...', 'KSSSSKSSSSK...', '.KKKK.KKKK....',
    '..............', '..............',
  ],
  'garnet-loop': [
    '......K.......', '.....KFK......', '....KFRFK.....', '...KFRHRFK....',
    '....KFRFK.....', '.....KFK......', '...KGYGYGK....', '..KGYKKKGYK...',
    '.KGK.....KGK..', '.KGK.....KGK..', '..KGK...KGK...', '...KGKKKGK....',
    '....KKKKK.....', '..............',
  ],
  'iron-pendant': [
    '..K.......K...', '...K.....K....', '....K...K.....', '.....KGK......',
    '....KGMGK.....', '...KGMHMGK....', '..KGMHHMMGK...', '..KGMYHMMGK...',
    '..KGMHHMMGK...', '...KGMMMGK....', '....KGMGK.....', '.....KGK......',
    '......K.......', '..............',
  ],
}

export function drawEquipmentIcon(ctx: CanvasRenderingContext2D, id: EquipmentId, x = 0, y = 0, scale = 1) {
  const rows = sprites[id]
  for (let row = 0; row < rows.length; row++) for (let col = 0; col < rows[row].length; col++) {
    const color = palette[rows[row][col]]
    if (!color) continue
    ctx.fillStyle = color
    ctx.fillRect(x + (col + 1) * scale, y + (row + 1) * scale, scale, scale)
  }
}
