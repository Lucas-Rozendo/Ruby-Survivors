# Carrasco das Almas

Atlas original em pixel art (`actors.png`, RGBA 576 × 288; 18 células de 96 × 96, apoio em 48,83). Mortalha violeta, máscara de marfim, foice de aço envelhecido, selo rubro e lanterna espectral. Uso comercial no projeto; sem recursos externos.

| Quadros | Estado |
|---|---|
| 0 | Repouso |
| 1–4 | Marcha |
| 5–6 | Foice: aviso / golpe |
| 7–8 | Corrente: aviso / golpe |
| 9–10 | Sino: aviso / descarga |
| 11–12 | Guarda aberta |
| 13 | Dano |
| 14–17 | Colapso |

Fonte reutilizável: `src/game/executionerArt.ts`, atlas em cache; exportar novamente com `node test/executioner-art.mjs --export` a partir de `frontend`. Avisos âmbar tracejados e impactos violeta-rosados correspondem à geometria do combate.
