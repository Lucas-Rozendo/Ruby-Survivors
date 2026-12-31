# Cemitério dos Condenados — tilesets originais

PNG RGBA, pixels inteiros, ampliação por vizinho mais próximo. A arte em produção é
recriada deterministicamente em `src/game/cemeteryArt.ts`; as folhas abaixo permitem
reutilização fora do renderer. Sem imagens de terceiros.

- `ground.png`: 128 × 64, grade 16 × 16, oito variantes por linha. Linhas 0–3:
  relva, terra, laje e borda deteriorada. Um tile corresponde a 32 × 32 unidades de mundo.
- `props.png`: 192 × 96; lápide (0,0,16,16), teixo (16,0,32,32), muralha
  (48,0,16,32), cripta (64,0,128,64). Os pintores também aceitam dimensões de
  retângulos sólidos diferentes. A colisão fica em `maps.ts`, não no PNG.

Regenerar a partir de `frontend`: `node test/cemetery-art.mjs --export`.

Marco 19.3: laje contínua em coordenadas de mundo, borda aplicada no renderer pelos quatro lados conforme a vizinhança e sombra dos volumes antes dos props. A linha de borda do atlas representa uma amostra à esquerda; o pintor em produção calcula as demais orientações. Folha de chão atualizada pelo teste de cenários.
