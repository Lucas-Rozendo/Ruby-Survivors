# Ruby Survivors · Direção artística

Marco 13.3 · 28/12/2026 · [GDD](GDD.md)

**A pedra recorda o golpe.** Os Lapidários guardavam as últimas lembranças dos mortos em veios de rubi. Desenhar a passagem de uma memória por três superfícies. Na entrada, uma estátua segura a gema partida. No piso, o corte acompanha o impacto. No peito do Golem, as metades voltam a se encontrar. Repetir o mesmo losango com uma fratura vertical, variando a escala.

![Estudo de composição do Claustro das Marcas](art/concepts/claustro-das-marcas.png)

Estudo de atmosfera e leitura de massas. A imagem não é uma captura do jogo nem uma folha pronta para recorte. Para produção, redesenhar na grade abaixo. O guia orienta novos desenhos e mantém os recursos atuais.

## Paleta de produção

| Rampa, do escuro ao claro | HEX | Aplicação |
|---|---|---|
| Abismo | `#0E0D19` `#1C192D` `#332741` | Recortes, cavidades e sombra violeta |
| Ardósia | `#25283C` `#393F55` `#555E73` | Piso, muralha e quinas gastas |
| Aço e marfim | `#68798F` `#A7B6BC` `#F5E8C9` | Elmo, capuz, foco e texto |
| Vinho e rubi | `#511931` `#97203F` `#E83A53` `#FF9980` | Tecido nos dois primeiros tons, memória ativa nos últimos |
| Bronze e âmbar | `#734231` `#CF803B` `#FFD489` | Abrigo, velas, metal antigo |
| Azul e violeta | `#478BC1` `#86D5E6` / `#81549F` `#C397ED` | Energia e distinções da interface |

Manter cerca de 70% do quadro em abismo e ardósia. Usar três valores por material e reservar um quarto para reflexos pontuais. Fazer dobras com blocos ligados, diagonais em degraus e borda de 1 px no lado escuro. Evitar aerógrafo, desfoque, contorno vetorial, ruído uniforme e antialiasing. Testar o volume sem textura antes de detalhar.

## Câmera e escala

Arena contínua de 1536 × 736, janela lógica de 738 × 303. Vista superior oblíqua ortográfica, com faces frontais visíveis, verticais paralelas e sem horizonte. Um quadrado horizontal de 32 unidades aparece como laje de 32 × 16. Não inclinar a malha de movimento. Alinhar pés e sombras ao chão, deixando aparecer o topo das ombreiras.

| Figura | Caixa de desenho no jogo | Leitura em preto sólido |
|---|---|---|
| Mago | 55 × 55 | Capuz em gota, manto bifurcado e cajado em forquilha separado do corpo |
| Cavaleiro | 55 × 55 | Elmo baixo, ombreiras horizontais, espada longa em diagonal e capa curta |
| Slime / morcego | 40 × 40 | Cúpula achatada com base larga / asas em dois ganchos com vazio sob elas |
| Guardião / cultista | 50 × 50 | Bloco de braços pesados / cone estreito de mangas abertas |
| Elite / minichefe | 56 × 56 / 64 × 64 | Crista assimétrica / arco quebrado acima dos ombros |
| Golem | 94 × 94 | Sem pescoço, antebraços de sino, fenda central e punhos abaixo do quadril |

Na célula de 96 × 96, projetar humanoides com 68–76 px de altura, cerca de cinco cabeças. Ombros de duas cabeças no mago, três no cavaleiro. Guardar ao menos 2 px de vazio entre arma e tronco onde possível. A caixa inclui transparência e não define colisão.

## Luz e cenários

- **Claustro das Marcas.** Usar a leitura superior da cripta e o espaço livre da arena violeta das referências. Concentrar ogivas quebradas, hera vinho e velas nas bordas. No miolo, duas lajes entrelaçadas repetem a gema sem disputar atenção com a linha. Deixar as juntas mais próximas do valor do piso que da cor dos contornos dos atores.
- **Pátio da Vigília, futuro.** Levar da vila de referência os telhados irregulares, a fumaça em blocos e a luz nas janelas. Repetir a ogiva em portas baixas e o rubi partido na ferragem. Concentrar âmbar nas áreas de descanso. Preservar uma saída reconhecível pelo arco iluminado.
- **Luz.** Recortar os planos superiores à esquerda com luz fria. Projetar sombra curta à direita e abaixo, com núcleo escuro nos pés e uma faixa externa mais clara. Manter a sombra no chão quando o morcego sobe. Nas velas, pintar duas faixas de luz local sobre pedras vizinhas. No rubi, iluminar só a face adjacente. Sem halo difuso em tela cheia.

## Movimento e efeitos

Seguir a referência de poses da armadura para manter peso e comprimento dos membros. Fixar o pé de apoio. Alternar ombro e joelho opostos, com a capa atrasada um quadro. No repouso, limitar a respiração a 1 px de ombro. Na caminhada dos heróis usar quatro quadros a 10 FPS, contato, passagem, contato oposto e passagem oposta.

Separar preparação, impacto e recuperação. Alongar a pose de preparação dentro do tempo disponível e concentrar o clarão no contato. A simulação decide o instante do dano. Na morte, quebrar o contorno de cima para baixo em três quadros, sem esconder alertas.

**Prioridade visual** — perigo, herói, efeitos aliados, decoração. Perigo usa dentes voltados para dentro e perímetro que se fecha. A Ressonância Rubi planejada liga marcas diferentes com traço contínuo e losangos nas pontas, como no estudo. Para a mesma marca, usar um anel liso que se expande. Interromper partículas sobre os avisos. Preservar a distinção em cinza.

## Interface e equipamento

Painéis de ardósia escura, filete de bronze de 1 px e texto marfim. Reservar ornamento para cantos. Diferenciar vida, energia e XP com coração, raio e fragmento. Indicar seleção por cantos claros e deslocamento de 1 px. Em cartas, ordenar ícone, nome, efeito e condição. Manter números sobre fundo opaco.

Desenhar ícones em 16 × 16 com margem de 1 px, verificando também a exibição de coletáveis em 24 × 24. Poção tem gargalo, Fúria tem pontas, Agilidade tem asas, Proteção tem escudo e Energia tem corte em zigue-zague. Nas armas, repetir o desenho da ponta no ícone. Preservar a mão de apoio e a origem visual do golpe ao trocar de arma.

Para os dois espaços previstos no GDD, usar moldura alongada para arma e aro fechado para talismã. Comum recebe um entalhe marfim, raro dois azuis e épico três violetas. Isto orienta arte futura, sem introduzir inventário ou raridade no jogo.

**Marco 15.1:** arsenal permanente com sete espaços. Ícones exclusivos de 16 × 16 px, com margem de 1 px, silhueta opaca, paleta restrita e ampliação inteira sem suavização. Moldura e rótulo distinguem comum (marfim), incomum (verde acinzentado), rara (azul), épica (violeta) e lendária (âmbar). O nome da raridade permanece visível para não depender apenas de cor. Nesta etapa os sprites de personagem e arma na arena são preservados.

**Marco 15.2:** mochila agrupada por categoria e raridade, molduras de ardósia/bronze, ícones originais de 16 × 16 px, quantidade e atributos comparáveis em painéis opacos. Ganhos e perdas mostram sinal numérico além da cor. Os itens no chão têm moldura, silhueta de equipamento e pequeno marcador superior para distingui-los dos cristais. A interface e a arena compartilham a mesma arte, sem recortes das referências.

**Marco 16.1:** os heróis originais mantêm as linhas 7–8. O mago tem capuz vinho em ponta e manto bifurcado; o cavaleiro tem elmo fechado, ombreiras largas em aço/bronze e tabardo. A empunhadura continua independente do corpo. Cada especialização tem ícone, nome, pequeno selo de chão com silhueta própria e acento cromático no especial: brasa, geada, violeta arcano, ouro de vigília, cobre pesado ou jade de mobilidade. O acento não substitui os avisos hostis nem as marcas de rubi.

**Marco 16.2:** arqueiro original com capuz verde cinzento, couro, aljava assimétrica e arco recurvo desenhado separadamente; silhueta mais leve que as outras classes. Flechas de madeira, ponta clara e penas visíveis na trajetória; a salva usa um arco direcional de luz, sem preencher a tela. Acentos âmbar, verde e azul acinzentado distinguem as especializações, também por selos e ícones. A linha 10 acrescenta 12 quadros, sem alterar os demais atores.

**Marco 16.3:** necromante original com mortalha bifurcada em ardósia/violeta, gola de ossos assimétrica, olhos verdes e cajado independente. Invocação aliada de marfim com lanterna verde nas costelas e ombreira violeta: o formato de esqueleto leve diferencia-a dos guardiões hostis. As linhas 11 e 12 acrescentam 24 quadros originais de repouso, deslocamento, conjuração/golpe, recuperação e morte, preservando integralmente as linhas anteriores. Invocações e energia sombria têm acentos verdes e violetas, sem substituir os avisos hostis ou as marcas rubi.

## Contrato das spritesheets

**Marco 18.3 - Malachar:** sumo sacerdote com mitra bifurcada, auréola de bronze, máscara de marfim, vestes vinho, cetro e livro ritual. Feixes e cruzes âmbar delimitam o perigo anunciado; impactos rubros seguem a geometria indicada. Círculos de invocação e marcas violetas distinguem acólitos e proteção. A gema marfim-rubra fica exposta na recuperação. [Atlas e contrato](frontend/art/malachar/README.md).

**Marco 18.3 - Varkh:** serpente enrolada de placas obsidianas, coroa rubra facetada, fendas luminosas e mandíbula mineral com presas claras. Ao mergulhar, somente a crista emerge do solo; na recuperação, as placas separam-se e revelam o cristal luminoso. Faixa âmbar com setas sinaliza percurso fixo, círculo anuncia emboscada e cristais anunciam detonações. O impacto rubro diferencia perigo ativo. [Atlas e contrato](frontend/art/varkh/README.md).

**Marco 18.3 - Tharok:** tronco de madeira antiga com galhos partidos em forma de coroa, membros alongados em raízes, musgo e fungos violeta. O âmago rubro expande-se e torna-se luminoso quando exposto; a morte desmancha o corpo em raiz e madeira. Círculos âmbar anunciam raízes sequenciais e espinhos; o preenchimento rubro e espinhos emergentes sinalizam perigo ativo. [Atlas e contrato](frontend/art/tharok/README.md).

**Marco 18.3 - Carrasco das Almas:** silhueta alta de mortalha violeta, capuz pontudo, máscara de marfim, foice assimétrica e lanterna espectral. Selo rubro no peito torna-se verde-marfinado durante a guarda aberta. Arco, corredor da corrente e anel ritual usam avisos âmbar tracejados e impactos violeta-rosados. O colapso deixa tecido, ossos e lanterna apagada. [Atlas e contrato](frontend/art/executioner/README.md).

**Marco 18.2 - Golem:** colosso original de obsidiana com placas facetadas, punhos pesados, cristais rubros assimétricos e núcleo incandescente entre placas móveis. A preparação sísmica eleva os braços; a erupção abre a postura; o arremesso ergue um bloco. A recuperação abre o peito e expõe o núcleo marfim-rubro. Impactos mostram ondas expansivas com bordas âmbar; a morte desmonta a criatura em escombros. [Atlas e contrato](frontend/art/golem/README.md).

**Marco 18.1 - Inimigos táticos:** oito silhuetas originais de pixel art com quadros de locomoção, preparação e ataque. Slime facetado, morcego de asas em gancho, guardião de escudo grande azul-bronze, cultista de cajado, elite de chifres e ombreira rubra (investida), elite de capuz ósseo e incensário verde (invocação), elite de coroa tripla e foco violeta (zona), servo espectral pequeno. Elites têm insígnia dourada e barra de vida. Faixas e círculos âmbar tracejados anunciam golpes; áreas rubras contínuas indicam perigo; marca azul-esverdeada identifica proteção. [Sprites](frontend/art/enemies/README.md).

**Marco 17.3 - Catacumbas do Culto Rubro:** pedra violeta envelhecida, sarcófagos de bronze e ardósia, bandeiras vinho, ossos, velas âmbar e mosaicos geométricos. A nave usa uma passadeira rubra de contraste moderado; as câmaras distinguem feixes alternados por contorno tracejado âmbar (aviso) e faixa contínua rubra (descarga). Selos despertos brilham em dourado. [Elementos reutilizáveis](frontend/art/catacombs/README.md).

**Marco 17.3 - Minas do Rubi Abissal:** ardósia fria, minério rubro, madeira gasta, trilhos e lanternas âmbar. Fendas com bordas estratificadas escuras delimitam colisões; as pontes têm tábuas e corrimãos legíveis. Cristais instáveis exibem círculo dentado âmbar antes da explosão rubra e luz verde-azulada ao serem estabilizados. A forja e os núcleos têm silhuetas próprias. Arte procedural original em meia resolução, com elementos reutilizáveis.

**Marco 17.3 — Floresta das Raízes Malditas:** chão de terra violeta com clareiras
sinuosas, copas verde-escuras, âmbar e vinho, fungos luminosos e raízes de casca
rachada. O contorno da vegetação densa sinaliza a colisão; círculo âmbar com
dentes prepara o perigo, espinhos rubros assinalam o pulso e verde dessaturado
marca a purificação. [Folha de elementos](frontend/art/forest/README.md).

**Marco 17.2 — Cemitério dos Condenados:** necrópole de ardósia violeta e relva fria,
com criptas de telhas escalonadas, teixos assimétricos, lápides desgastadas e velas
âmbar. As fraturas rubras nos telhados e o rastro de memória ligam a exploração à
identidade do jogo. Caminhos gastos mantêm contraste moderado; baús e altares usam
metal e rubi como acentos legíveis. [Tilesets e contrato](frontend/art/cemetery/README.md).

Usar [crypt-actors.png](frontend/src/assets/crypt-actors.png) como referência. Exportar PNG RGBA sem perdas, fundo transparente, sem recorte automático, espaçamento ou rotação de células. Origem superior esquerda, índices a partir de zero. Em cada célula de 96 × 96 alinhar o apoio em (48, 83). Espelhar horizontalmente pelo eixo central e conferir os pontos de empunhadura e ponta da arma.

| Linha | Conteúdo |
|---|---|
| 0–3 | Slime, morcego, guardião, cultista |
| 4–6 | Elite, minichefe, Golem |
| 7–8 | Mago, cavaleiro |
| 9 | Extensão do Golem, quadros lógicos 12–17 nas colunas 0–5 |
| 10 | Arqueiro: repouso 0/8, caminhada 1–4, preparação 5, soltura 6, recuperação 7, morte 9–11 |
| 11 | Necromante: repouso 0/8, caminhada 1-4, preparação 5, conjuração 6, recuperação 7, morte 9-11 |
| 12 | Sentinela de medula: repouso 0/8, caminhada 1-4, preparação 5, golpe 6, recuperação 7, morte 9-11 |

Repouso em 0, deslocamento em 1–4, ações conforme a classe em 5–7, recuperação do Golem em 8 e morte em 9–11. No Golem, reservar 5–6 → 7 → 8 para o abalo, 12–13 → 14 → 8 para a erupção no peito e 15–16 → 17 → 8 para o arremesso.

Revisar em 1× e 3× por vizinho mais próximo e depois na escala fracionária real do Canvas. Antes de integrar arte nova, conferir transparência sem franjas, estabilidade dos pés, ausência de vazamento entre células e leitura com 96 inimigos, em celular, em cinza e com brilho reduzido. Esses testes de integração ficam para os sprites de produção.


## Marco 19.2 — heróis direcionais e Golem

O atlas de heróis da arena passa a ter 24 colunas × 12 linhas, com 288 poses desenhadas em células RGBA de 96 × 96 e apoio em (48,83). Frente, costas e perfil são desenhados separadamente; o perfil é espelhado para oeste. Manter a caixa de 55 unidades, armas independentes, material por rampa, marcha a 10 FPS, poses de preparação/impacto/recuperação inclusive em movimento, esquiva, dano e morte. Diagonais usam a vista cardinal mais próxima; ataques instantâneos não recebem atraso artificial. O atlas histórico permanece para as demais categorias. [Contrato e regeneração](frontend/art/heroes/README.md).

O Golem de obsidiana preserva os 22 quadros e a escala de 108 unidades. Punhos mais largos e baixos, antebraços alongados, núcleo e coroa rubra, nova rampa de ardósia e recorte lateral mais distinto. Outros inimigos e chefes permanecem inalterados.

## Marco 19.3 - Cenários

A camada de terreno continua em meia resolução (1 pixel = 2 unidades de mundo), com raster integral e ampliação sem suavização. O novo pintor de cenários compartilha lajes de 16 × 8 px com juntas contínuas, rampa ardósia/violeta, sombras curtas e de contato para baixo/direita, e pontos de luz âmbar. As variantes são determinísticas e independentes da simulação. O cenário estático é armazenado em cache; as chamas de 2 px de largura oscilam a 7 Hz, com recorte pelo campo de visão, antes de eventos, atores e efeitos. Sem luz de tela cheia, sem brilho rubro decorativo na área central e sem oclusão dos combatentes.

- Cripta Rubra: corte gótico no perímetro, piso de ardósia gasto, selo de rubi partido gravado e pequenos nichos votivos rasos. A capa histórica do menu permanece separada.
- Claustro: materiais de cinza, pedra e musgo ligados por bordas desgastadas; frentes de ruínas e pilares com sombra.
- Cemitério: lajes escalonadas contínuas nas curvas e cruzamentos, bordas de terra/relva deterioradas em quatro lados, criptas, teixos e túmulos ancorados ao solo.
- Floresta: margens graduais dos trilhos, copas e raízes com contornos escalonados, fetos, fungos e sombras orgânicas.
- Minas: estratos do abismo no lado não transitável, cascalho nas margens, apoios de ponte e minérios dessaturados.
- Catacumbas: ardósia, bronze envelhecido e passadeira violeta acastanhada, subordinada aos avisos rubros do ritual.

Nenhuma mudança na grade de colisão, pontos de interesse, câmera ou lógica de perigo. Contornos irregulares se restringem ao retângulo de colisão original, com pequenos recortes de canto; sombras e objetos rasos não representam novos bloqueios. Fontes próprias: sceneryArt.ts, mapArt.ts, cemeteryArt.ts, forestArt.ts, mineArt.ts e catacombArt.ts; créditos em frontend/src/assets/CREDITS.md. Conferência e folhas: node test/scenery-art.mjs --export (em frontend).

## Marco 19.4 - Efeitos gráficos

Canvas 2D continua sendo o renderer de produção. As fontes de cenário e as magias confirmadas projetam luz localizada no piso; sombras de contato e projeção curta precedem os avisos regionais e inimigos. O atlas procedural de 768 × 64 guarda luzes cromáticas, sombra e quatro névoas regionais: uma única textura RGBA (192 KiB de pixels, sem buffers de tela cheia). Luzes são amostradas com vizinho mais próximo e recortadas pelo campo de visão. Misturas locais de opacidade não escurecem nem tingem globalmente personagens ou HUD. A névoa deriva da posição no mundo e do tempo já simulado.

Paleta e formas: fogo com brasas ascendentes âmbar/laranja; gelo com estilhaços ciano; físico com lascas de aço; arcano violeta; necromancia verde fria; rubi rosa/vermelho. Posição, fase e dispersão de partículas derivam apenas dos efeitos confirmados; nenhuma entidade nova ou RNG de simulação. Flashes de contato de poucos pixels duram até 110 ms. Nada imita um novo aviso de perigo. Em multidões, reduzir preenchimento aliado, ecos de esquiva, anéis de impactos menores e números não prioritários sem suprimir o núcleo dos ataques, projéteis hostis, avisos dos chefes, círculos regionais ou indicadores de estado.

Intensidade em jogo: Baixo (sem luz, névoa, partículas e flashes suplementares), Médio (padrão) e Alto. A partir de 96 inimigos, Médio limita a 4 luzes de cenário + 6 de magia, 48 partículas, 2 névoas e 4 flashes; Alto a 6 + 8 luzes, 72 partículas, 2 névoas e 6 flashes. Contatos de sombra e chama base continuam legíveis. Preferência por dispositivo salva localmente, sem reiniciar a partida ou alterar o save v7/replay. Tremor permanece controle independente. Fonte original em frontend/src/game/graphicsArt.ts.

Os efeitos de área aliados são desenhados no chão, antes dos avisos e atores; cortes, estocadas, runas direcionais e salvas preservam seu desenho em primeiro plano. Com 96 inimigos ou 36 efeitos simultâneos, áreas menores conservam centro, alcance e forma elemental em contornos simples, sem preenchimentos múltiplos. O contorno de avisos hostis circulares existentes pode ser reforçado sobre a horda, sem repetir o preenchimento. Números críticos têm prioridade; números ordinários junto ao herói são reduzidos quando a horda está densa.

## Marco 19.5 - Interface

- Linguagem própria de ardósia, bronze, marfim e rubi partido: painéis opacos, cantos em degraus, contornos de foco, cores de classe e raridade acompanhadas de texto. Retratos e capa reaproveitam o atlas original de heróis; ícones de combate e equipamento permanecem pixelados. A arma equipada aparece na barra de ação.
- HUD compacto em duas configurações responsivas, com vida, ímpeto/XP, energia, tempo e abates separados; recargas próximas dos comandos. Controles e combo recolhidos em painel expansível. Intensidade gráfica e tremor continuam acessíveis durante a partida. Não foram alteradas regras, estatísticas ou avisos de perigo.
- Seleção nativa por rádio, foco marfim e navegação por setas; cartas de melhoria mantêm ordem ícone/nome/efeito/condição e seleção por WASD/setas/Enter. Arsenal organizado em espaços equipados e mochila com comparação numérica, filtros e feedback de equipar; resultados distinguem derrota e vitória e evidenciam progresso.

## Marco 19.6 - Polimento visual

- HUD e barra de ações em modos compactos para telas estreitas e paisagem baixa; controles e opções gráficas mantidos, ajuda rolável, foco sem encobrir a arena. Retratos e armas usam os sprites existentes, com enquadramento padronizado.
- Dois atlas originais gerados por ImageGen: 16 ícones de melhoria (4 × 4, células de 48 × 48) e quatro cristais especiais (4 × 1, células de 16 × 16). Fontes preservadas em frontend/art/interface; normalização apenas por recorte alfa, centralização e vizinho mais próximo, sem redesenho procedural. Transparência binária e margens internas. Os heróis animados do 19.2 mantêm seus pivôs e temporização.
- Menor opacidade de luzes aliadas e rastros; herói mais visível durante imunidade. Números de dano têm contorno, recorte na área visível e prioridade para impactos relevantes/críticos; evitar sobreposições, sem alterar indicadores de perigo ou dano simulado.
