export const necromancerRule = {
  name: 'Umbral Necromancer', weapon: 'Cetro do Ossário',
  description: 'Marca inimigos com energia sombria e comanda sentinelas de ossos.',
  special: 'Cortejo do Abismo',
  specialDescription: 'Reúne e renova as invocações, ordenando um ataque à região da mira e retardando inimigos comuns.',
  health: 85, damage: 23, range: 225, attackInterval: .78,
  specialDamage: 52, specialRange: 112, specialLock: .45,
  excludedUpgrades: ['arc', 'double', 'pierce'],
} as const

export const necromancerCombat = {
  dodge: { durationTicks: 12, cooldownTicks: 90, speed: 310 },
  feedback: { recoil: 2, recoilSeconds: .2 },
  summonLimit: 4, lifetime: 14, summonCooldown: 1.8, speed: 128,
  reach: 25, leash: 240, targetInterval: .25, attackInterval: .85,
  damageScale: .42, slowSeconds: .75, slowScale: .72,
  commandDistance: 105, commandSeconds: 4, commandTargets: 12,
} as const
