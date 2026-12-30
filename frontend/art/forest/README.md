# Floresta das Raízes Malditas — arte original

`props.png` (256 × 128): paletas de copa âmbar, verde e violeta nas células
de 80 × 64 (x 0, 80 e 160; y 0); raiz horizontal 96 × 32 em (0,64),
raiz vertical 32 × 64 em (96,64), espinheiro 48 × 32 em (128,64).
Arte em produção: `src/game/forestArt.ts`, pintor de terreno e obstáculos
determinístico, em meia resolução do mundo (1 pixel de arte = 2 unidades).
O retângulo de vegetação densa corresponde à colisão; os círculos de perigo
e totens são desenhados no renderer conforme a simulação, não gravados no terreno.

Regenerar a folha e as prévias: `node test/forest-art.mjs --export` (em `frontend`).
