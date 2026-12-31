# Golem de obsidiana - arte original

`obsidian.png`: 576 × 384, 6 colunas × 4 linhas, células de 96 × 96, apoio (48,83). Índices em ordem de leitura: 0 repouso, 1–4 marcha, 5–6 preparação sísmica, 7 impacto, 8 recuperação, 9–11 erupção, 12–14 arremesso, 15–16 núcleo exposto, 17 dano, 18–21 morte. Duas células finais vazias. Pintor determinístico em `src/game/obsidianGolemArt.ts`, rasterizado uma vez e desenhado sem suavização. Ondas, sinais e rochas em voo são camadas do renderer; não fazem parte da folha.

Regenerar atlas e prévias: `node test/golem-enhanced-art.mjs --export` (em `frontend`). Nenhum recurso externo incorporado.


Marco 19.2: punhos alongados e alargados, rampa de ardósia/rubi alinhada ao guia, contrapeso discreto dos braços durante a marcha. Os índices, pivô, escala e avisos do encontro continuam os mesmos. Atlas de referência regenerado em Canvas, RGBA sem alfa intermediário.
