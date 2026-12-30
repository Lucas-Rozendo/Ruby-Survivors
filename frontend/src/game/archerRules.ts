// Adventure data stays separate from the shared, competitive v16 contract.
export const archerRule = {
  name: 'Verdant Archer', weapon: 'Arco do Véu',
  description: 'Mire em fileiras de inimigos, prepare disparos precisos e atravesse a horda à distância.',
  special: 'Salva do Eclipse',
  specialDescription: 'Sete flechas perfurantes em leque direcionado; cada inimigo recebe no máximo um acerto por salva.',
  health: 90, damage: 26, range: 265, attackInterval: .68,
  specialDamage: 68, specialRange: 350, specialShots: 7, specialLifetime: 1.1,
  specialLock: .48, excludedUpgrades: ['arc', 'double'],
} as const
export const archerCombat = {
  critBonus: .12, speed: 440, windup: .16, sweep: .12, pierce: 1,
  muzzleForward: 15, specialSpeed: 480, specialArcDegrees: 48,
  dodge: { durationTicks: 13, cooldownTicks: 84, speed: 325 },
  feedback: { recoil: 3, recoilSeconds: .18 },
} as const
