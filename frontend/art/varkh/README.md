# Varkh — A Serpente Abissal

Atlas original RGBA `actors.png` (480 × 384; 20 células de 96 × 96, apoio em 48,83). Serpente mineral enrolada, placas de obsidiana facetadas, coroa de cristais rubros, presas claras e fendas luminosas. Sem recursos externos.

| Quadros | Estado |
|---|---|
| 0 | Repouso |
| 1–4 | Deslocamento |
| 5–7 | Investida: preparação, subsolo e emergência |
| 8–10 | Emboscada: preparação, subsolo e golpe |
| 11–12 | Fragmentos: preparação e descarga |
| 13–14 | Placas abertas |
| 15 | Dano |
| 16–19 | Colapso mineral |

Fonte reutilizável: `src/game/varkhArt.ts`; regenerar atlas e prévias com `node test/varkh-art.mjs --export` dentro de `frontend`. A faixa âmbar indica a trajetória travada, o círculo indica a emboscada, cristais indicam fragmentos anunciados e preenchimento rubro sinaliza perigo ativo. A Presa Abissal tem ícone original em `equipmentArt.ts`.
