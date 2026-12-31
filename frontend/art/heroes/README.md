# Heróis direcionais — Marco 19.2

Arte original de Ruby Survivors. As referências do usuário orientaram a leitura da marcha, antecipação, impacto, esquiva, reação e queda. Nenhum pixel das referências foi incorporado.

- **Atlas:** `../../src/assets/hero-actors.png` — RGBA, 2304 × 1152, 24 colunas × 12 linhas, célula de 96 × 96, pivô (48,83), 55 unidades de desenho na arena. Não recortar células.
- **Linhas:** Mago 0–2, Cavaleiro 3–5, Arqueiro 6–8, Necromante 9–11. Em cada trio: frente/sul, perfil/leste, costas/norte. Oeste espelha o perfil. As diagonais usam a vista cardinal mais próxima. A mira continua independente do deslocamento.
- **Quadros:** repouso 0–1; marcha 2–5 a 10 FPS; preparação 6, impacto 7, recuperação 8; esquiva 9–11 distribuída pelo tempo real de esquiva; dano 12–13; morte 14–17 (480 ms na apresentação da Aventura); preparação, impacto e recuperação em movimento 18–23 (dois apoios por etapa). Ataques instantâneos entram no impacto confirmado; a animação não acrescenta windup à simulação.
- Silhuetas próprias, borda de abismo, luz superior esquerda, contraste de materiais, torso inclinado e tecido com arrasto. Braços e pernas são redesenhados por pose. Os pés mantêm o plano de apoio. Dano e queda têm poses específicas sem efeito de desfoque.
- Armas continuam em camada independente, com o mesmo ponto de origem de golpes e projéteis. Nenhum atributo, colisão ou dado do replay é alterado. A folha anterior permanece para inimigos, aliados e usos existentes fora da arena.

Regenerar a partir da raiz: `node frontend/art/heroes/draw-heroes.cjs`.
Validar em `frontend`: `node test/hero-art.mjs` (margens, alfa binário, apoios, unicidade dos quadros e seleção direcional).
