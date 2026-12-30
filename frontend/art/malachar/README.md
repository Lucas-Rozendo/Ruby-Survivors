# Malachar - O Sumo Sacerdote

Atlas original RGBA `actors.png` (480 × 384; 20 células de 96 × 96, apoio em 48,83). Mitra bifurcada, auréola de bronze, máscara de marfim, vestes vinho, cetro e livro ritual. Sem recursos externos.

| Quadros | Estado |
|---|---|
| 0 | Repouso |
| 1-4 | Deslocamento |
| 5-6 | Edito: preparação e descarga |
| 7-8 | Eclipse: preparação e impacto |
| 9-10 | Invocação: canalização e abertura dos portais |
| 11 | Proteção dos acólitos |
| 12-13 | Vulnerabilidade |
| 14-15 | Dano |
| 16-19 | Colapso |

Fonte reutilizável: `src/game/malacharArt.ts`; regenerar atlas e prévias com `node test/malachar-art.mjs --export` dentro de `frontend`. Faixas e círculos âmbar anunciam perigos, feixes rubros indicam impacto e o vínculo violeta sinaliza proteção. O Selo da Liturgia Rubra tem ícone original em `equipmentArt.ts`.
