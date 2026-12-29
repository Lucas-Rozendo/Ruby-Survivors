import { useEffect, useRef } from 'react'
import type { EquipmentId } from '../game/equipment'

// Original 14-pixel silhouettes with a one-pixel transparent margin.
// The palette follows the art direction: slate, bronze, ivory, ruby and violet.
const palette: Record<string, string> = {
  K: '#17101d', S: '#485263', M: '#8292a0', H: '#e4dbca', B: '#654132',
  G: '#bb9157', Y: '#f0ca83', R: '#a62949', F: '#f46b79', V: '#69417f', L: '#b19be0',
}
const sprites: Record<EquipmentId, string[]> = {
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
}

export function EquipmentIcon({ id }: { id: EquipmentId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 16, 16)
    sprites[id].forEach((row, y) => [...row].forEach((pixel, x) => {
      if (!palette[pixel]) return
      ctx.fillStyle = palette[pixel]
      ctx.fillRect(x + 1, y + 1, 1, 1)
    }))
  }, [id])
  return <canvas ref={canvas} width={16} height={16} className="equipment-icon" aria-hidden="true" />
}
