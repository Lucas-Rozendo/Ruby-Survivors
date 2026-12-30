# Inimigos táticos - sprites originais

`tactics.png`: atlas RGBA 384 × 384, oito linhas × oito colunas de 48 × 48. Origem superior esquerda; apoio em (24,42). Linhas: perseguidor, flanqueador, guardião, cultista, aríete, cantor, hierofante, servo espectral. Colunas: repouso, quatro fases de movimento, preparação, ataque, recuperação. A arte em produção é o mesmo pintor determinístico em `src/game/tacticalArt.ts`, rasterizado uma vez e reutilizado em Canvas sem suavização; os avisos e selos são desenhados à parte.

Regenerar atlas e prévias: `node test/tactics-art.mjs --export` (em `frontend`). Nenhum recurso externo utilizado.
