# Tharok — O Devorador de Raízes

Atlas original de pixel art (`actors.png`, RGBA 576 × 288; 18 células de 96 × 96, apoio em 48,83). Madeira retorcida, copa de galhos partidos, raízes de sustentação, musgos, fungos e âmago rubro entre placas de casca. Sem recursos externos.

| Quadros | Estado |
|---|---|
| 0 | Repouso |
| 1–4 | Marcha |
| 5–6 | Raízes: preparação / emergência |
| 7–8 | Galho: preparação / varredura |
| 9–10 | Espinhos: preparação / descarga |
| 11–12 | Âmago exposto |
| 13 | Dano |
| 14–17 | Colapso em madeira e raízes |

Fonte reutilizável: `src/game/tharokArt.ts`. Regenerar o atlas e as prévias com `node test/tharok-art.mjs --export` dentro de `frontend`. Avisos âmbar tracejados, preenchimento rubro e espinhos visíveis durante perigo ativo. A Semente do Âmago possui ícone original em `equipmentArt.ts`.
