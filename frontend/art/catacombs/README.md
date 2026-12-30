# Catacumbas do Culto Rubro - arte original

`props.png` (256 × 128): alvenaria (0,0,80,48), coluna (80,0,32,32), sarcófago (112,0,32,48), em coordenadas x, y, largura, altura. Pintores determinísticos em `src/game/catacombArt.ts`, meia resolução (1 pixel de arte = 2 unidades do mundo). A arte dinâmica de feixes e selos usa as regras de combate, não o terreno estático.

Regenerar folha e prévias: `node test/catacombs-art.mjs --export` (em `frontend`).
