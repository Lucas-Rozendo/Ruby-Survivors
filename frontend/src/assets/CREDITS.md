# Créditos de arte

- `ruby-mark.png`: ícone original em pixel art criado para o Ruby Survivors. Usado na aba do navegador e na interface.

## Marco 9.6

- `crypt-actors.png`: arte original produzida para Ruby Survivors com desenho vetorial rasterizado sem suavização em `frontend/art/draw-sprites.cjs`. Folha RGBA de 12 colunas por 11 linhas, células de 96 × 96 px. A linha 9 inclui seis poses do Ruby Golem criadas no Marco 9.6.4; a linha 10 contém o arqueiro original do Marco 16.2. O projeto pode usar e adaptar a folha e seu código-fonte.
- `crypt-upgrades.png`: relíquias originais geradas com OpenAI ImageGen para Ruby Survivors, selecionadas e preparadas para o atlas RGBA de 4 × 4. Inclui ícones reutilizados no HUD e variações de cor para reservas. O projeto pode usar e adaptar as imagens.
- Cenário da cripta, arma e efeitos: arte original desenhada para o jogo. As imagens do usuário e Death Must Die serviram de referência para a direção artística. Nenhuma imagem de referência ou sprite de terceiros foi incorporado.

## Arte de versões anteriores

- `ruby-mage.png`: pixel art original criada para Ruby Survivors no Marco 3. A folha tem seis quadros de 48 × 48 px, com dois de repouso e quatro de caminhada. O espelhamento horizontal acontece no Canvas.
- Cenário `src/game/paintArena.ts`: arte procedural original do projeto, adaptada a partir da cripta do Marco 2.
- Ruby Slime, Shadow Bat e Skeleton Guardian: pixel art original do Marco 4. Crimson Cultist e Ruby Golem: pixel art original do Marco 6.
- Ícones de melhorias: pixel art original dos Marcos 5 e 9.5.
- O projeto pode usar e adaptar esses recursos. Nenhum sprite de terceiros foi incorporado.

- Crimson Knight: sprites e espada originais desenhados em Canvas no Marco 9.4.

- `rare-crystals.png`: folha original de pixel art de Ruby Survivors, com quatro cristais de 16 × 16 px criados para o Marco 10.4. Uso e adaptação pelo projeto.

## Marco 15.1

- `src/components/EquipmentIcon.tsx`: oito ícones de equipamento originais, desenhados pixel a pixel em Canvas para Ruby Survivors. As imagens conceituais fornecidas orientaram materiais, silhuetas e contraste, sem reaproveitamento de sprites.

## Marco 15.2

- `src/game/equipmentArt.ts`: quatorze ícones de equipamento originais (oito do Marco 15.1 e seis novos), em matrizes de pixel art e desenho compartilhado entre mochila e drops no chão.

## Efeitos sonoros

Os efeitos sonoros são originais, sintetizados em tempo real com Web Audio em `src/game/audio.ts`.

## Marco 16.1

- Novos sprites originais de Ruby Mage e Crimson Knight, desenhados em grade de 96 x 96 px no gerador `frontend/art/draw-sprites.cjs`. As linhas 7 e 8 de `crypt-actors.png` foram redesenhadas; os inimigos e Golem preservam exatamente os pixels antigos. As armas continuam separadas dos corpos para manter empunhadura e animações do jogo. As referências fornecidas orientaram contraste, materiais e silhuetas, sem copiar seus sprites.

## Marco 16.2

- Arqueiro original: 12 quadros de 96 × 96 px na linha 10 (índice base zero) de `crypt-actors.png`, gerados por `frontend/art/draw-sprites.cjs`. Capuz verde, gola assimétrica, couro e aljava em diagonal distinguem o personagem dos demais. Repouso, passada, preparação, soltura, recuperação e queda foram desenhados separadamente. A arte não contém recortes da referência; o arco permanece separado do corpo.


## Marco 19.2

- `hero-actors.png`: atlas original de 288 poses pixel art para Mago, Cavaleiro, Arqueiro e Necromante; fonte em `frontend/art/heroes/draw-heroes.cjs`. As folhas enviadas orientaram a mecânica visual das poses, sem recorte, traçado ou cópia de sprites de terceiros.
- Golem de obsidiana: refinamento original do pintor existente `src/game/obsidianGolemArt.ts`, com paleta e punhos revisados e atlas de referência regenerado.

## Marco 19.3

- Cenários das seis arenas: pixel art procedural original feita para Ruby Survivors em src/game/sceneryArt.ts, mapArt.ts, cemeteryArt.ts, forestArt.ts, mineArt.ts e catacombArt.ts. Inclui pavimentação, ruínas, vegetação, luzes animadas, estratos, transições, decoração e sombras. Folhas de referência em art/cemetery, art/forest, art/mines e art/catacombs; geradas a partir dos pintores do projeto. As imagens conceituais serviram apenas à direção artística. Nenhum recorte, download, tileset, imagem ou licença de terceiros foi incorporado. O projeto pode usar, adaptar e distribuir comercialmente estes recursos próprios.

## Marco 19.4

- Iluminação, sombras, névoa, partículas e flashes originais, produzidos proceduralmente no Canvas em src/game/graphicsArt.ts. Referências visuais orientaram a hierarquia e os valores de luz; nenhum sprite ou efeito externo foi incorporado. Recursos próprios para uso comercial e adaptação pelo projeto.

## Marco 19.6

- `ruby-upgrades-196.png` e `ruby-crystals-196.png`: pixel art original gerada pelo ImageGen para Ruby Survivors, sem reproduzir sprites de terceiros. Fontes `frontend/art/interface/upgrade-source.png` e `crystal-source.png`; normalização de recorte e escala em `normalize-atlas.ps1`, validação em `validate-atlas.ps1`. Os atlas anteriores ficam preservados no projeto.
