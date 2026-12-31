import sheetUrl from '../assets/ruby-crystals-196.png'

export { sheetUrl as rareCrystalSheet }

export const crystalArt = {
  fury: { tile: 0, label: 'Fúria', color: '#f28a9e' },
  agility: { tile: 1, label: 'Agilidade', color: '#f1c37a' },
  protection: { tile: 2, label: 'Proteção', color: '#86cce4' },
  energy: { tile: 3, label: 'Energia', color: '#c8a0f8' },
}

export function loadRareCrystalArt() {
  const image = new Image()
  image.src = sheetUrl
  return image.decode().then(() => image)
}
