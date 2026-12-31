# Minas do Rubi Abissal - arte original

`props.png` (256 × 128): parede de minério (0,0,80,48), rocha (80,0,64,48) e ponte (144,0,96,80), em coordenadas x, y, largura e altura.
Arte em produção: `src/game/mineArt.ts`, pintores determinísticos de terreno e elementos, em meia resolução (1 pixel de arte = 2 unidades do mundo). As fendas e pontes seguem a grade de colisão; cristais, núcleos e forja refletem o estado da simulação.

Regenerar folha e prévias: `node test/mines-art.mjs --export` (em `frontend`).

Marco 19.3: paredões com recortes estreitos no contorno e minérios menos saturados; estratos contínuos no lado não transitável da fenda e sombras curtas nas pontes. Folha atualizada pelo teste de cenários. Avisos e cristais interativos preservam cores de combate.
