# Ruby Survivors — progresso

## Objetivo
Desenvolver um survivor 2D para competição acadêmica, com hordas, melhorias, chefões, ranking global competitivo e painel para apresentação. Priorizar desktop e manter suporte completo a smartphones.

## Stack
React + TypeScript + Vite e Canvas 2D; Ruby + Sinatra com arrays e hashes temporários; Docker e Render em deploy único. Sem banco de dados e sem Ruby WASM.

## Estado atual
Marco 9 implementado. Arena e HUD responsivos, joystick de oito direções, efeitos sonoros originais e ajustes de renderização. Validação em smartphones físicos pendente.
Submarco 9.1 implementado: desbloqueio do áudio por interação, volume/mute persistentes, teclado global, pausa por perda de foco e tela cheia opcional.
Submarco 9.2 implementado: arena de 1536 × 736, câmera com 30% a mais de área máxima, 480 s de gameplay e ondas progressivas até o chefão final.
Submarco 9.3 implementado: combate manual com mouse ou joystick de mira, alcance limitado e replay com direção e estado do disparo.
Submarco 9.4 implementado: seleção de Ruby Mage e Crimson Knight, ataques de longo e curto alcance, especiais carregados por abates e classe vinculada ao resultado oficial.
Submarco 9.5 implementado: XP mais lento, melhorias por classe e modal com navegação por teclado e ícones pixel art próprios.
Submarco 9.6 implementado: cripta reformulada, sprites PNG animados e relíquias ilustradas no modal de melhorias.
Submarco 9.6.1 implementado: progressão contínua, curva avançada e novos patamares de upgrades.
Submarco 9.6.2 implementado: seis armas, escolha permanente no nível 10 e evoluções nos níveis 20 e 30.
Submarco 9.6.3 implementado: especiais reforçados, efeitos de impacto e tremor de câmera opcional.
Submarco 9.6.4 implementado: Ruby Golem com três ataques telegrafados e fase de fúria.
Submarco 9.7 implementado: revisão competitiva, testes de integração e ajustes no início de partidas e no polling.

## Planejamento antes do Marco 10
- Sete submarcos (9.1 a 9.7) foram reservados. O escopo individual será definido pelo usuário antes de cada implementação.
- Gameplay planejado: até 480 segundos (8 minutos) por partida, dificuldade progressiva elevada, combate manual e direcional, classes Ruby Mage e Crimson Knight, especiais carregados por eliminações e XP mais lento e estratégico.
- Arte: Death Must Die como referência principal e imagens do usuário como orientação. Pixel art refinado, dark fantasy, personagens detalhados, cenários ricos, perspectiva top-down levemente inclinada e animações de combate fluidas. Identidade própria, sem cópia de assets protegidos.
- Manter o ranking global competitivo, a compatibilidade TypeScript/Ruby e as funcionalidades existentes. Registrar testes relevantes após cada submarco.

## Marcos
| Marco | Escopo | Status |
| --- | --- | --- |
| 1 | Estrutura inicial e comunicação frontend/backend | Concluído |
| 2 | Interface visual responsiva com dados simulados | Implementado, validação pendente |
| 3 | Game engine, arena e movimentação | Concluído |
| 4 | Inimigos e sobrevivência | Concluído |
| 5 | Combate e progressão | Concluído |
| 6 | Ondas, chefões e conteúdo | Concluído |
| 7 | Backend, partidas e pontuação oficial | Concluído |
| 8 | Ranking e competição | Concluído |
| 9 | Polimento e responsividade | Implementado, validação física pendente |
| 9.1 | Correções de áudio, foco e controles | Implementado |
| 9.2 | Mapa, câmera e dificuldade | Implementado |
| 9.3 | Combate manual e controles | Implementado |
| 9.4 | Classes e ataques especiais | Implementado |
| 9.5 | Progressão e upgrades | Implementado |
| 9.6 | Reformulação artística, sprites, cenário e animações | Implementado |
| 9.6.1 | Progressão avançada | Implementado |
| 9.6.2 | Armas e evoluções permanentes | Implementado |
| 9.6.3 | Ataques especiais e sensação de poder | Implementado |
| 9.6.4 | Ruby Golem avançado | Implementado |
| 9.7 | Revisão competitiva e integração final | Implementado, testes físicos pendentes |
| 9.9 | Ajustes finais pré-publicação | Implementado |
| 10 | Publicação e finalização | Preparado localmente |
| 10.1 | Otimização de desempenho e concorrência | Validado localmente |
| 10.2 | Menu de pausa e inventário | Publicado |
| 10.3 | Preservação dos buffs nas evoluções | Validado localmente |
| 10.4 | Drops especiais e buffs temporários | Validado localmente |
| 10 | A definir pelo usuário | Não iniciado |

## Validações e pendências
- Estrutura e configurações verificadas localmente.
- Marco 1: execução da API pendente neste ambiente por ausência de Ruby/Bundler.
- Marco 2: o build do frontend passou no Marco 3 usando dependências da instalação local. A navegação completa do Marco 2 não foi revalidada.
- Marco 3: `npm run build` passou com TypeScript e Vite. O teste de movimento confirmou normalização diagonal, limites e entrada analógica.
- Marco 3: Edge confirmou WASD, setas, animação, câmera, limite do mapa, layout a 390 px e cancelamento do loop ao sair. Na amostra local, o intervalo médio foi de 16,6 ms por quadro.
- Marco 4: build passou. Testes cobriram spawn, seed, perseguição, colisões, vida, invulnerabilidade e encerramento. Com 60 inimigos, a simulação rodou 10 mil passos com média local de 0,016 ms por passo.
- Marco 4: no Edge, com relógio acelerado, a partida chegou ao game over a 0 HP, registrou o tempo, parou o loop e reiniciou com 100 HP.
- Marco 5: build e testes de alvo mais próximo, dano, abates, coleta, seleção por seed, limites e efeitos das melhorias passaram.
- Marco 5: Edge confirmou o level up durante uma partida, as três opções, a pausa do cronômetro e da renderização, a retomada após escolha e o modal a 390 px.
- Marco 6: build passou. A simulação validou morte, partida de 180 s com proteção de teste, horários dos chefões, projéteis do cultista, dano em área, abates e limites de entidades. Os arquivos locais foram verificados em UTF-8.
- Marco 6: no Edge, o cronômetro e a renderização pausaram durante a escolha. Ao fim dos 8 s, a primeira melhoria foi aplicada e o jogo retomou com foco na arena. Modal validado a 390 px.
- Marco 7: build e replays compartilhados de morte (79 s) e vitória (180 s) passaram em Node, incluindo rejeição de ticks e escolhas inconsistentes. A suíte HTTP cobre fórmula, expiração, sessão desconhecida, adulteração e duplicatas; execução pendente por ausência de Ruby/Bundler no ambiente.
- Limite: Ruby reproduz movimento e sorteios e calcula os pontos; o combate usa o motor TypeScript no servidor. O replay não distingue comandos humanos de automação nem comprova a duração individual das pausas.
- Marco 8: ranking e limite de requisições protegidos por Mutex; testes cobrem concorrência, pontuação decrescente, desempates, melhor resultado por token, CSV seguro, exportação e reinício administrativos. Polling de 5 s é cancelado ao desmontar a tela.
- Marco 9: build TypeScript/Vite e replays de morte e vitória passaram. As suítes Ruby de sessões e ranking passaram. Rack confirmou a página, os assets e o endpoint de saúde.
- Marco 9: teste com APIs do navegador simuladas cobriu joystick (zona neutra, oito direções, multitoque, cancelamento e perda de captura), teclado (soltura e perda de foco), volume/mute, redimensionamento do Canvas, level up automático, suspensão e descarte de listeners, temporizadores e renderização. O navegador headless não ficou acessível neste ambiente.
- Marco 9: testar em Chrome Android e Safari iOS físicos. Conferir retrato/paisagem, áreas seguras e barra do navegador, gesto de arrastar para fora do joystick, multitoque, pinch/scroll e retorno após trocar de app ou bloquear a tela. Testar volume, mute e retomada do som, e avaliar FPS e memória durante hordas e partidas consecutivas em aparelho de entrada.
- Marco 9.1: sons sintetizados, sem arquivos externos. O fluxo anterior descartava efeitos com o AudioContext suspenso e usava ganho baixo. O teste simulado cobriu nova tentativa após rejeição, limite do mix, volume/mute e os sete efeitos. Validou também campos, teclas presas, cancelamento de toque e pausa do cronômetro de level up. Build, replays e teste Ruby de sessões passaram.
- Marco 9.1: Edge headless mediu sinal Web Audio (pico 0,080), silêncio em mute e retorno do som. Confirmou persistência após recarregar, teclado fora do Canvas e pausa/retomada ao trocar de aba. A tela cheia nativa foi recusada no headless; mensagem de recusa e alternância de estado foram verificadas. Validar tela cheia em janela visível e saída de áudio nos aparelhos físicos.
- Marco 9.1: o relógio do gameplay pausa ao sair da janela ou aba; o prazo de expiração do servidor continua correndo.
- Marco 9.2: regras compartilhadas incluem ondas, limites, 28.800 ticks e sessão de 692 s. Spawn determinístico fora da maior câmera, até 96 inimigos e 48 projéteis hostis. Cultistas sinalizam o disparo, elites entram aos 180 s e o chefão final aos 420 s. O solo reutiliza a arte existente e fica pronto para detalhamento no 9.6. Referência de enquadramento: [Death Must Die](https://store.steampowered.com/app/2334730/Death_Must_Die/).
- Marco 9.2: Edge renderizou a arena em 1600 × 900 e 390 × 844 sem distorção. Testes cobriram câmera, spawn nos limites, todas as fases, esquiva e encerramento em 08:00. Simulação local: 0,44 ms/tick no cenário com pico de 96 inimigos. Uma de 15 rotas-sementes automatizadas chegou ao fim sem invulnerabilidade. Falta playtest humano e medição de FPS em aparelhos físicos.
- Marco 9.3: mouse e toque usam 64 direções, mesmas regras de cooldown e mesmo alcance. Sem mira automática. Projéteis acertam o primeiro alvo cruzado e expiram por alcance, tempo ou borda. O móvel tem dois joysticks, botão de ataque com última mira e espaço para o especial. Ruby valida formato, direção e disparo; o motor determinístico reproduz o combate.
- Marco 9.3: build, mira/câmera, alcance, colisão, cooldown e regressão de balanceamento passaram. Edge confirmou WASD com mouse e multitouch em 390 × 844, incluindo botão e cancelamento. Ruby validou os replays de morte e de vitória aos 08:00 (20 HP), e rejeitou disparos e miras inválidos e um replay com a direção adulterada. Falta testar os controles em aparelhos físicos.
- Marco 9.4: Ruby Storm espalha 12 projéteis, com até um acerto por alvo; Crimson Whirlwind cobre um círculo. Abates carregam 1 ponto (elite: 3, chefe: 5), com 25 para ativar. Os especiais não geram a própria carga. O cavaleiro tem 140 HP e golpe em arco com preparação e recuperação. Projéteis extras são exclusivos do mago; alcance melhora a arma de cada classe.
- Marco 9.4: build, hitboxes, carga, upgrades, replays de ambas as classes, partida de 08:00 e ranking/CSV passaram. Edge validou retratos, seleção, HUD, Espaço sem repetição e botão por toque. Na amostra roteirizada sem movimento, mago e cavaleiro sobreviveram 85 s e 87 s; em rotas móveis o mago completou 480 s e o cavaleiro chegou a 469 s. Falta playtest humano de balanceamento e toque em aparelhos físicos.
- Marco 9.5: inimigos comuns têm 60% de chance de soltar XP. Elites e chefões continuam com drops garantidos. Curva crescente e sorteio compartilhado por classe, com três escolhas distintas, limites de nível e recompensas de reserva.
- Marco 9.5: build, progressão, efeitos, limites, níveis consecutivos, replays TypeScript e validação HTTP Ruby passaram. No Edge a 390 × 844, o modal passou com WASD, setas, Enter, foco e toque emulado. Uma rota automatizada completou 08:00 no nível 6. Pendentes playtest humano do ritmo de XP e toque em Android/iOS físicos.
- Marco 9.6: cripta com caminhos de lajes, ruínas, vegetação e cristais, cenário pré-renderizado e sprites PNG originais. Golem de 96 × 96 px por quadro com quatro passadas distintas, preparação, impacto e queda. Relíquias ilustradas nos cards e no especial. Arena, câmera, hitboxes e regras competitivas preservadas.
- Marco 9.6: build, progressão, replay TypeScript e validação HTTP Ruby passaram. Partida real abriu no Edge a 1366 × 820. Capturas de cenário, golem e inimigos em cena de teste e cards em desktop e 390 × 844 foram inspecionadas. Desempenho em aparelhos físicos e leitura visual em uma partida completa com hordas continuam pendentes.
- Marco 9.6.1: XP inicial preservado e curva avançada com custos de 44, 72 e 117 XP nos níveis 20, 30 e 40. Cinco upgrades recebem patamares adicionais a partir do 21. Regeneração, roubo de vida, armadura e velocidades mantêm seus tetos. Recompensas de reserva continuam disponíveis. Marcos de evolução de armas registrados em 10, 20 e 30.
- Marco 9.6.1: regras v6 compartilhadas pelo frontend e backend. O Ruby calcula o limite de escolhas e o prazo de sessão pelo teto de XP das ondas (53 escolhas, 964 s com pausas e margem), valida progressão contra o replay e pontua níveis acima de 20. Permanecem 480 s de gameplay e as mesmas ondas.
- Marco 9.6.1: build, combate, classes, balanceamento, replays e sessões Ruby passaram. Testes controlados cobriram níveis acima de 30 e paridade das curvas e sorteios. Edge confirmou 21–23 com setas/Enter, mouse e toque emulado. Pendente avaliar o ritmo avançado em partidas humanas.
- Marco 9.6.2: escolha definitiva entre três armas da classe no nível 10 e evoluções de impacto, alcance ou cadência nos níveis 20 e 30. A escolha ocupa o upgrade do nível. Armas têm sprites, efeitos e hitboxes próprios. O cajado pode alcançar seis projéteis em leque; melhorias incompatíveis ficam inativas e saem do sorteio. Regras v7 e escolhas de armas no replay, com pontuação oficial no Ruby.
- Marco 9.6.2: build, combate, classes, progressão, replays e sessões Ruby passaram. Testes controlados cobriram as seis armas, os três marcos, alcance, cadência, compatibilidade e limite de projéteis. O Edge executou as seis animações e confirmou seleção por teclado, mouse e toque emulado a 390 × 844. Pendente playtest humano de equilíbrio e toque em Android/iOS físicos.
- Marco 9.6.3: Ruby Storm dispara 24 estilhaços com perfuração por projétil e alcance de 320. Crimson Whirlwind aplica três pulsos com alcance crescente e repulsão de inimigos comuns. Elites e chefes têm resistência própria, inclusive a sobreposições da Tempestade. Abates do especial não recarregam a habilidade. Regras v8, sem alteração das ondas ou dos 480 s.
- Marco 9.6.3: build e testes de combate, classes, armas, progressão e ondas passaram. Na horda controlada com 94 alvos e build avançada, cada especial eliminou 92 comuns sem gerar carga. Elite e chefe sobreviveram. Capturas no Edge orientaram a redução de números de dano e partículas sobre os golpes. Teclado, toque emulado, reprodução de sons e tremor opcional de até 3 px verificados. Pendente playtest humano e validação de áudio e toque em aparelho físico.
- Marco 9.6.3: replays atualizados para as regras v8, incluindo uma vitória do cavaleiro aos 480 s. TypeScript e API Ruby reproduziram os resultados. A API validou expiração, pontuação oficial e rejeição de replays adulterados e duplicados.
- Marco 9.6.4: impacto sísmico, erupção à distância e rocha com trajetória aérea e dano na aterrissagem. A IA determinística alterna ataques conforme alcance e intervalo. Aos 30% de vida, a fúria acelera o Golem em 19%, encurta o intervalo em 22% e pode marcar uma segunda erupção. Seis poses novas preservam o atlas original. Ondas e duração de 480 s preservadas.
- Marco 9.6.4: as seis armas venceram o chefe em testes controlados. Avisos, dano e esquiva validados com ambas as classes a 48–505 px. Build, replays v9 e API Ruby passaram. O replay de 480 s passou pelos três tipos de ataque. Capturas no Edge verificaram poses e efeitos em desktop e tela móvel emulada, com Web Audio ativo. Pendente playtest humano com hordas em aparelhos físicos.
- Marco 9.7: token de jogador compatível com HTTP em rede local, comparação de regras tolerante à ordem de campos JSON fora das tabelas de sorteio, API sem cache e limites de 1 KiB para abertura e 768 KiB para replay. Limpeza de janelas vencidas e limites por IP de 720 leituras e 120 escritas por minuto para rede compartilhada. As regras mantêm 28.800 ticks, até 19 escolhas e 692 s de sessão.
- Marco 9.7: 12 simulações roteirizadas sem invulnerabilidade, com uma chegada aos 480 s pelo Mage e duas pelo Knight após aproximar para atacar. Pontuação de 2.630 a 18.000; a última fase elevou a pressão e causou mortes nas duas classes. A amostra não justificou reajustar atributos antes do playtest humano.
- Marco 9.7: build e testes de combate, classes, progressão, limites, replay, sessões, ranking concorrente, desempates e CSV passaram. Edge confirmou abertura das duas classes, áudio Web Audio, mouse, movimento fora do Canvas, navegação por setas e Enter, perda de foco, retomada, partidas consecutivas, encerramento do loop, polling, joysticks duplos e especial por toque. Comparação de capturas com 96 inimigos manteve silhuetas e aviso do golem legíveis. Referência local de 59–60 FPS em desktop e tela móvel emulada, em amostras curtas.
- Marco 9.7: pendentes playtest humano com ambas as classes, teste concorrente na rede da competição, FPS sustentado, memória, áudio audível e toque em Android/iOS físicos.
- Marco 9.9: armas retocadas em pixel art, feixe e projéteis alinhados ao cajado e golpes alinhados à altura e à animação da lâmina. Campo vertical máximo de 283 para 303, com largura máxima e região de spawn preservadas.
- Marco 9.9: Pacto de Sangue cura 0,65% da vida máxima por nível por abate, com intervalo compartilhado de 0,65 s. A cura por contato continua ausente. Regras v10 e fixtures atualizadas, incluindo vitória roteirizada do cavaleiro aos 480 s.
- Marco 9.9: build, testes das seis armas, cura, combate, especiais, progressão, ondas, Golem, replays e API Ruby passaram. Edge confirmou o campo vertical de 303 e o alinhamento do feixe em desktop e da lança em tela móvel emulada. Pendente playtest humano de equilíbrio.
- Marco 10: Dockerfile multi-stage com build Vite, motor de replay Node e Sinatra/Puma em um único processo com até cinco threads. Lock de gems portável e contexto sem credenciais. README com publicação, configuração do Render e preparação da rodada.
- Marco 10: build, oito suítes da simulação e testes Ruby passaram, incluindo replay de vitória aos 480 s, concorrência e CSV. Smoke local em modo produção confirmou fallback da SPA, assets, 12 leituras simultâneas, exportação autenticada e dois ciclos de polling no Edge. Docker indisponível neste ambiente. Pendentes build da imagem, deploy autorizado e ensaio na rede da competição.
- Acabamento visual pré-deploy: favicon original de rubi, abertura com sprites do Golem e das classes na cripta, e identidade compartilhada entre menu, ranking, resultados e ajuda. Build e navegação no Edge verificados em 1366 e 390 px.
- Marco 10.1: arena e atlas de relíquias sob demanda, gzip para texto, cache imutável de assets com hash e polling do ranking suspenso em abas ocultas. JS inicial de 301,72 para 260,79 kB (gzip de 99,48 para 84,38 kB). Atlas de 238,79 kB retirado do carregamento inicial, sem alterar a arte ou o áudio sintetizado.
- Marco 10.1: fila de 64 registros e 16 MiB, um validador Node reutilizável e um processo Puma com até cinco threads. Separação de inimigos usa buffers reutilizáveis na mesma ordem determinística. Ruby calcula a pontuação e guarda o recibo para reenvio, sem duplicar o ranking.
- Marco 10.1: carga local via `node backend/test/load.cjs`, sem tráfego de produção. Todos os jogadores usaram um replay legítimo de 480 s e finalizaram em rajada. Antes, apenas um por rodada foi aceito. Os demais receberam 503.

| Jogadores | Aceitos antes → depois | p95 acesso inicial antes → depois | p95 entrada na fila | p95 recibo depois |
| --- | --- | --- | --- | --- |
| 10 | 1 → 10 | 213 → 246 ms | 142 ms | 16,5 s |
| 30 | 1 → 30 | 1.048 → 566 ms | 303 ms | 45,4 s |
| 50 | 1 → 50 | 1.325 → 909 ms | 300 ms | 73,0 s |

- Marco 10.1: na rodada de 50, mediana da validação de 21,44 s para 1,47 s e do trace Ruby de 90 para 30 ms. A rodada depois usou 9,1 s de CPU Ruby e 72,8 s de CPU Node, com picos amostrados de 62,2 e 123,3 MiB, respectivamente. Build, oito suítes da simulação, testes Ruby, idempotência e CSV passaram. As cotas Free, Starter e Standard não foram simuladas neste Windows sem Docker. Standard recomendado para 50 como margem de operação, sujeito a ensaio autorizado no plano escolhido. O Free hiberna após inatividade e perde o placar em memória quando o processo é reiniciado. [Render](https://render.com/docs/free)
- Marco 10.1: Rack confirmou gzip e cache imutável para JavaScript e revalidação do HTML. Edge confirmou que a abertura não solicita o módulo de arena ou as relíquias e que um resultado salvo pode ser recuperado após recarregar a aba.
- Marco 10.1, ajuste adicional: a simulação estabiliza a estrutura dos inimigos e descarta pares distantes antes de resolver contato. Os três replays mantiveram posições, vida e inimigos idênticos nos checkpoints. Mediana do replay de 480 s em processo Node de 1,27 s para 0,56 s. A consulta de resultado mostra partidas à frente e usa intervalos adaptativos de 1 a 3 s.
- Marco 10.1, novo ensaio local de 30 finalizações simultâneas de 480 s: 30/30 aceitas, posição de fila monotônica, p95 de recibo de 45,4 para 23,8 s e mediana do validador de 1,47 para 0,77 s. CPU amostrada de 3,7 s Ruby e 20,5 s Node, com picos de RAM de 58,8 e 89,5 MiB. No Edge, a tela mostrou a fila, a validação e a confirmação. Build e testes Ruby/TypeScript passaram. O tempo e a estabilidade do Render Free seguem pendentes de ensaio autorizado.
- Os dados do ranking são temporários e são apagados ao reiniciar o servidor.
- Poção de vida: 4% de chance por abate de inimigos que não são chefes, cura 15% da vida máxima, dura 18 s no chão e há até duas na arena. Sorteio determinístico separado do XP. Regras v11.
- Marco 10.2: pausa por ESC ou HUD congela ticks e efeitos. Inventário mostra classe, arma, evoluções, atributos efetivos e melhorias adquiridas a partir das escolhas do replay. A saída exige confirmação. A pausa não estende o prazo da sessão nem o tempo de escolha de melhorias. Build e replay passaram. Edge confirmou pausa com melhoria adquirida, tick congelado durante a confirmação, cancelamento, retomada e saída pelo botão.
- Marco 10.3: perda parcial confirmada. As melhorias gerais já eram preservadas, mas Double Shot, Ponta Perfurante e Meia-Lua Rubra podiam perder efeito ao trocar de arma. Por nível adquirido, Double Shot dá +1 px lateral ao Crimson Ray ou +2 px ao raio base do Cataclysm. Ponta Perfurante dá +5% de alcance base a ambos. Meia-Lua Rubra dá +1 px lateral à Ruby Spear. O nível original permanece e a conversão é calculada uma vez a partir dele. Regras v12.
- Marco 10.3: modal e inventário exibem conversões e atributos efetivos. Build, oito suítes do motor, sessões e ranking Ruby passaram. Testes comparam as seis armas nos níveis 10, 20 e 30 e as 54 combinações de caminhos, verificam dano crítico e novas áreas de acerto. Renderização local dos componentes conferida. Replays de referência e pontuação oficial preservados. Pendente playtest humano das conversões.
- Marco 10.4: cura de 4% preservada. Cristais raros para abates de não chefes, com sorteio independente e no máximo um cristal raro por abate. Fúria (0,5%, +50% de dano por 15 s), Agilidade (0,5%, +30% de movimento e cadência por 15 s), Proteção (0,3%, −50% do dano após armadura por 10 s) e Energia (0,5%, +40% da barra). Até dois cristais raros no chão por 20 s. Buff igual renova a duração. Arte original, HUD e inventário com contagem regressiva.
- Marco 10.4: regras v13. Replay do servidor recalcula loot e buffs, e Ruby usa as transições de Agilidade desse replay para verificar a posição. Build, nove suítes do motor e validação Ruby passaram, incluindo replay com Agilidade, rejeição de adulterações e limite de 480 s. Pausa, retomada e expiração verificadas no loop da arena com relógio controlado. Render de HUD e inventário conferido. Ensaio local com 96 inimigos e 254 coletáveis teve média de 0,119 ms por tick de simulação. Pendente teste visual interativo em navegador e playtest de equilíbrio.

## Evolução comercial — preparação em 26/12/2026

- Criada a branch local `commercial` a partir de `main` (6fad284). Mantidas as alterações locais preexistentes, inclusive as já preparadas para commit.
- Regras comerciais acrescentadas ao AGENTS.md. GDD.md ausente. Conferidos a branch ativa e o conteúdo anterior dos dois documentos. Sem alterações no jogo ou testes de execução nesta etapa documental.
- Aguardando o primeiro marco comercial. Nenhum marco iniciado.

## Marco 11.0 — Game Design Document · 26/12/2026

- Concluída somente a documentação. GDD.md distingue a base local v13, a demo proposta e as ideias futuras a partir do código e das duas pranchas conceituais.
- Proposta para avaliação — aventura de 8 minutos no Claustro das Marcas, Ressonância Rubi entre dois impactos manuais, quatro especializações e três talismãs. Competitivo v13 preservado. Vila, modo infinito e Steam ficam fora da demo.
- Conferidos estrutura e tabelas do GDD, classes, armas, frequência, duração, limite de inimigos, custo do especial e horários dos chefes contra rules.json. Sem mudanças de código ou assets. Build e suítes do jogo não executados nesta etapa documental.
- Pendente revisão do design e autorização do próximo marco. Nenhuma mecânica implementada.

## Marco 11.1 — Auditoria arquitetural · 26/12/2026

- Três agentes revisaram arquitetura, modularidade, dependências, motor e renderização. ARCHITECTURE.md reúne os fluxos, as evidências, as recomendações e o plano incremental. Sem alterações de código.
- A cópia de trabalho usa regras v13, enquanto dfcb138 contém v1. Recomenda-se verificar uma base v13 reproduzível e isolar a aventura do competitivo. Manter Ruby e Canvas 2D. Condicionar um experimento com PixiJS/WebGL a medições gráficas.
- Os 10 artefatos de replay conferem com a compilação em memória. Passaram nove suítes Node e duas Ruby. Quatro replays repetidos cinco vezes produziram 20 comparações idênticas. Ensaio de simulação com pico de 96 inimigos e 254 coletáveis registrou 0,148 ms/tick em média. Mediana de 537 ms para reproduzir 480 s no Node local, sem fila.
- Sem build completo da interface, Docker, perfil gráfico ou novo ensaio de carga. Aguardando aprovação para o próximo marco.

## Marco 11.1.1 — Consolidação da versão · 26/12/2026

- A main do GitHub em a59b8ef contém os 21 commits acadêmicos após 6fad284. A referência origin/main desta máquina estava desatualizada. O HEAD comercial dfcb138 acrescenta apenas documentação à base v1.
- A v13 da pasta local corresponde à main remota nos 68 arquivos técnicos alterados e na remoção de enemySprites.ts. Preservar GDD.md, ARCHITECTURE.md e os acréscimos de AGENTS.md e PROGRESS.md.
- Na primeira tentativa, nove suítes Node e quatro replays passaram em cópia isolada com o mesmo conteúdo do motor local. Na retomada, os 21 commits foram verificados e origin/main foi sincronizada em a59b8ef. A main local permaneceu intacta.
- Integração preparada na árvore separada .rs-1111-dfcb138/integracao, ao lado do repositório. Conflito em PROGRESS.md resolvido mantendo ambos os históricos. Revisão confirmou apenas quatro documentos diferentes de a59b8ef.
- Passaram o build do frontend e do replay, nove suítes Node, duas Ruby e as três rodadas de carga local (10/10, 30/30 e 50/50). O p95 do recibo na última rodada foi de 43,54 s.
- Após aprovação, integração por commit de merge local na commercial, com dfcb138 e a59b8ef como pais. Sem reset ou push. A main local continua em 6fad284. A cópia de segurança preserva os arquivos e o índice anteriores.

## Marco 11.2 — Baseline técnico · 26/12/2026

- Referência v13 no commit 499c773. Cenários, método, limitações e reprodução em [benchmarks/README.md](benchmarks/README.md). Dados por rodada em benchmarks/engine-v13.json, canvas-v13.json e load-v13.json.
- Build, nove suítes Node, sessões e ranking Ruby passaram. Quatro cenas de 300 ticks com sementes 2 e 12345, três rodadas cada. Os campos finais conferidos coincidiram entre Node e Edge. Pico amostrado de RSS do Node de 59,36 MiB.
- Golem com 96 inimigos, 4.560 pares por tick e até 113 entidades. Medianas dos p95 de avanço, separação de inimigos e desenho de 0,0574, 0,0417 e 1,48 ms. Edge headless registrou 60,00, 43,73 e 59,99 FPS nessa cena. Sem medição da interface completa ou de celular físico.
- Carga local com 90/90 recibos válidos. P95 de 8,25 s, 19,63 s e 35,10 s em lotes de 10, 30 e 50 finalizações. Nenhuma otimização ou alteração no jogo. Aguardando aprovação do próximo marco.

## Marco 11.3 — Arquitetura modular · 28/12/2026

- Sessão e persistência. Contrato competitivo v13 com versão do motor 1, recuperação legada, isolamento do fluxo local e leitura de preferências separada do áudio. Sem novo modo na interface. Build do cliente e replay sem DOM, testes de módulos, nove suítes Node, sessões e ranking Ruby aprovados. Contratos incompletos e classes divergentes cobertos em nova rodada.
- Simulação. IA, colisões e gerador pseudoaleatório extraídos. Sondas do baseline adaptadas à nova localização das colisões. Regressão aprovada e contagens idênticas nas quatro cenas do 11.2.
- Combate e progressão. Coleta, efeitos, órbita, escolhas e projeção do HUD isolados. Inventário sem dependência do replay. Build e suítes aprovados novamente, incluindo seis armas, conversões, reservas e expiração de bônus. Nas três etapas, as assinaturas de 43.892 ticks das quatro partidas coincidiram com b985427.
- Apresentação. Laço, câmera, Canvas somente leitura, controles e eventos de áudio separados. Build, módulos e suítes Node e Ruby aprovados após a extração. [Testes da arena](frontend/test/arena.mjs) confirmaram mira com tremor e bordas, teclado, toque simulado, redimensionamento, pausa, áudio e retomada. A partida de 480 s com quadros irregulares regravou 2.215 comandos e 15 escolhas idênticos e o mesmo resultado. As assinaturas de 43.892 ticks coincidiram com e sem desenho em contexto simulado.
- Conferência do baseline. As quatro cenas em três rodadas no Node e no Edge headless (Canvas 738 × 303) repetiram os estados finais do 11.2. Contagens de entidades e colisões idênticas. O Edge encerrou a primeira tentativa e completou as três rodadas com novos perfis no diretório temporário do Windows. Ruby e Node validaram 90/90 recibos em lotes de 10, 30 e 50. O relatório de conferência passou. As coletas de carga e navegador se sobrepuseram, portanto os tempos desta verificação não substituem o baseline.
- Concluído na commercial. [Mapa e reprodução na seção 10](ARCHITECTURE.md). JSON de regras v13, fixtures, resultados do 11.2 e dependências preservados. Sem teste em celular físico ou acionamento nativo de tela cheia. Commit local autorizado. Sem push ou deploy. Aguardando aprovação do próximo marco.

## Atualização das instruções de trabalho — 28/12/2026

- AGENTS.md atualizado para priorizar um agente por padrão, leituras e testes proporcionais, reutilização de evidências e minimarcos quando necessários. Regras anteriores preservadas.
- Alteração exclusivamente documental. Verificação do diff e preservação das instruções anteriores; testes do jogo dispensados. Commit local autorizado. Sem push ou deploy.

## Marco 12.1 — Gameplay offline · 28/12/2026

- Concluído na commercial. Menu, arena, pausa e resumo passam a distinguir aventura offline e competitivo online. Aventura inicia sem nome obrigatório nem sessão remota, repete no mesmo modo e não acessa pontuação ou recuperação competitiva. O menu permite retomar uma pendência oficial anterior. Sem mudanças na simulação, rules.json v13, backend de produção, dependências ou benchmarks.
- Build de produção prepara cache local e versionado do HTML e assets, incluindo a arena. O service worker exclui a API e conserva HTML e chunks da mesma versão durante a atualização. Primeiro carregamento e preparação em localhost ou HTTPS são necessários; sem PWA instalável nem conteúdo novo de aventura.
- Validações aprovadas: build TypeScript/Vite/replay; módulos (incluindo partida offline com fetch indisponível e pendência preservada); replays e assinatura dos 43.892 ticks; sessões e ranking Ruby (incluindo tentativa sem ID oficial); entrega do worker por Sinatra com MIME JavaScript.
- Edge headless em perfil novo com servidor exclusivamente estático: após preparação, servidor desligado e rede desabilitada, recarga, início, pausa, retomada e finalização local aprovados, sem chamadas à API. Repetição local, restauração de recibo legado e falha explícita do competitivo sem API aprovadas. Teste repetido após ajustes finais; sem teste em celular físico. Reprodução na seção 11 de ARCHITECTURE.md.
- Sem commit, push ou deploy. Aguardando aprovação.

## Marco 12.2 - Sistema de salvamento — 28/12/2026

- Save local v1 modular: estatísticas acumuladas, histórico de partidas concluídas, áudio migrado, classes inicialmente disponíveis e estrutura vazia de inventário futuro. Aventura registrada localmente; competitivo somente após validação oficial. IDs impedem duplicação em recuperação/reenvio. Sem equipamentos, novas regras de progressão ou alteração do motor v13.
- Validação de esquema, cópia bruta de save inválido antes da recuperação, proteção de versão futura e mapa de migrações consecutivas. Falhas de armazenamento são informadas sem interromper o jogo. Limitações e contrato na seção 12 de ARCHITECTURE.md.
- Build TypeScript/Vite/replay aprovado. Testes de save, módulos, arena, nove suítes do motor, determinismo (43.892 ticks, também com renderer), sessões e ranking Ruby aprovados. Edge headless confirmou conclusão offline, persistência de histórico e áudio após recarga sem servidor, abandono sem registro adicional e preservação de pendência competitiva. Sem teste em aparelho físico.
- Sem commit, push ou deploy. Aguardando aprovação.

## Marco 13.1 - Otimização da simulação - 28/12/2026

- Comparação direta de distância ao quadrado em ordem original, buffers reutilizáveis com crescimento sob demanda, raio reaproveitado, limites compartilhados e câmera de spawn sob demanda. Grade descartada por regressão em grupos densos. Sem pool de entidades por identidade dos alvos. Teto de 96 e regras v13 intactos.
- [Método e resultados](benchmarks/simulation-13.1.md). Estresse pareado com 100/300/500 inimigos, 1.800 ticks conferidos. Com 500, p95 de avanço caiu 35,6% no disperso e 43,9% no concentrado. Variação nas cenas leves e no avanço do Golem entre execuções. Sem inferência sobre FPS.
- Build, módulos, arena, nove suítes do motor, 43.892 ticks com e sem desenho simulado e duas suítes Ruby aprovados. Alterações locais anteriores do 12.2 preservadas. Sem commit, push ou deploy.

## Marco 13.2 - Renderização - 28/12/2026

- [Comparação e reprodução](benchmarks/render-13.2.md). WebView2, quatro estados finais do 11.2 conferidos. Canvas atual a 59,99 FPS no Golem. Em cena sintética com 500 atores, 1.500 partículas e oito luzes, Canvas 57,61 FPS e PixiJS 60,00 FPS. Heap JS compartilhado, sem medição de VRAM ou celular.
- Mantido Canvas 2D. Protótipo PixiJS 7.4.2/WebGL isolado em benchmarks. Sem alterações no Game Core, no jogo ou nas dependências de produção. Sem commit, push ou deploy.

## Marco 13.3 - Direção artística - 28/12/2026

- Marco 13.2 publicado antes desta etapa na commercial em 07850ea, mesma árvore do commit local 6070124.
- [Guia de arte](ART_DIRECTION.md) e [estudo do Claustro das Marcas](art/concepts/claustro-das-marcas.png) com base no GDD e nas cinco referências. PNG de 1672 × 941 inspecionado e links locais conferidos.
- Sem troca de assets de produção, mudanças de código, commit ou publicação do Marco 13.3.

## Marco 14.1 - Combate manual - 29/12/2026

- Esquiva direcional com Shift ou botão de toque, invulnerabilidade limitada, recarga por ticks e HUD. Mago: 14/100 ticks; cavaleiro: 12/90 ticks; velocidade 300 unidades/s. Direção travada, limites da arena, mira baseada na posição renderizada e controles isolados em pausas.
- Impactos e críticos confirmados têm som, partículas e destaque visual; recuo parametrizado das seis armas, disparo alinhado à ponta, raio na direção confirmada, estocada e rastro de esquiva. Dano, cadência, hitboxes, críticos anteriores, classes e especiais preservados. Regras v14 e sétima coluna opcional no replay; trace Ruby atualizado. Recibos competitivos explicitamente v13 são incompatíveis com a nova versão.
- Build TypeScript/Vite/replay, 11 suítes Node do motor, arena, módulos, save, sessões e ranking Ruby aprovados. Assinaturas dos 43.892 ticks v13 idênticas com e sem desenho quando a esquiva não é usada. Edge headless confirmou esquiva por Shift com foco em botão, recarga, pausa, conclusão e persistência offline. Revisão independente da paridade e do replay aprovada após correção do foco.
- [Contrato e parâmetros](ARCHITECTURE.md#13-combate-manual---marco-141). Sem playtest humano de peso/balanceamento ou teste em celular físico. Concluído localmente em `commercial-recovered`, sem commit, push ou deploy.

## Marco 14.2 - Sistema de habilidades - 29/12/2026

- Dois espaços de secundárias automáticas: Crystal Orbit preservada, Estilhaço Rúnico e Selo de Cinzas. Uma relíquia passiva entre Coração de Rubi e Sigilo de Ferro. Especial original de cada classe manual, equipado desde o início e evoluível até nível 3; arma principal permanece manual. Escolhas de nível equipam/evoluem; melhorias maximizadas ou incompatíveis com slots ocupados saem da oferta. Conversões de arma continuam válidas e elegíveis até o limite. Espaços ocupados até o fim da partida, sem troca manual ou equipamento persistente.
- Efeitos e timers independentes, parâmetros em rules.json v15. Inventário de pausa mostra espaços vazios/equipados, níveis e atributos. Ruby reproduz os sorteios e valida o replay. Fixtures v13 preservados como históricos, novos fixtures v15 com script de geração; recibos explicitamente v14 incompatíveis com o novo contrato. Save local v1 inalterado.
- Build aprovado; 12 suítes Node do motor, módulos/inventário, save, arena e sessões/ranking Ruby aprovados. Quatro replays totalizando 41.865 ticks com assinaturas iguais com/sem renderer; partida natural de 480 s, 13.263 comandos e 37 escolhas reproduzida integralmente. Edge headless confirmou os quatro espaços na pausa e a conclusão offline. Revisão independente conferiu slots, RNG e paridade Ruby/TS.
- [Contrato e parâmetros](ARCHITECTURE.md#14-sistema-de-habilidades---marco-142). Sem playtest humano de balanceamento, teste em celular físico ou benchmarks novos. Concluído localmente em `commercial-recovered`, sem commit, push ou deploy.

## Marco 14.3 - Ressonância Rubi - 29/12/2026

- Marcas por inimigo, com duração de 2,5 s e consumo por secundárias automáticas. Selo de Cinzas encadeia até quatro explosões, Estilhaço Rúnico estilhaça em oito direções e Crystal Orbit repele inimigos comuns. Efeitos visuais e sons distintos, descrição nas cartas e na pausa. Reações sem recursão. Regras v16 com parâmetros e limites documentados em ARCHITECTURE.md. Recibos explícitos v15 incompatíveis.
- Build, 13 suítes Node do motor, módulos, inventário, arena, save, navegador offline, sessões e ranking Ruby aprovados. As 18 combinações de seis armas e três secundárias passaram. Horda de 96 alvos sem dano duplicado por cadeia. Quatro replays com 41.865 ticks idênticos com e sem renderer simulado, incluindo 480 s com 13.057 comandos e 37 escolhas. Revisão independente concluída.
- Sem avaliação humana de legibilidade e balanceamento ou teste em celular físico. Alterações locais em commercial-recovered, sem commit, push ou deploy.

## Marco 15.1 - Equipamentos - 29/12/2026

- Arsenal acessível pelo menu, sete espaços por classe (arma, armadura, botas, dois anéis, amuleto e relíquia permanente). Oito peças originais com cinco raridades, atributos de combate e oito ícones pixel art. A lendária Âncora da Fenda Rubra marca até três inimigos a 80 px na esquiva, com custo de 30 ticks de recarga adicional, sem dano recursivo. Armas persistentes modificam os atributos das armas manuais existentes, preservando a evolução e os sprites de combate.
- Save v2 migra v1 sem perder histórico, progresso, configurações, desbloqueios ou itens anteriores. Arsenal inicial concedido diretamente, desequipado; valida posse, classe, slot e duplicidade. Trocas antes da partida, cópia imutável do carregamento na aventura, leitura na pausa. Competitivo continua sem bônus persistentes, regras/fixtures v16 intactos. Sem drops de equipamentos, loja ou crafting.
- Build TypeScript/Vite/replay, 14 suítes Node, módulos, save, arena, sessões/ranking Ruby e Edge headless aprovados. Seis variantes de arma conferidas; duas partidas equipadas reproduzidas (6.999 e 6.235 ticks), 41.865 ticks v16 idênticos com e sem renderer simulado. Worker competitivo ignora equipamento injetado. Navegador sem servidor confirmou equipar, remover, recarregar, HP real, inventário de pausa, conclusão e layout em 375 px; nenhuma chamada API na aventura. Revisão independente aprovada.
- [Contrato, catálogo e testes](ARCHITECTURE.md#16-equipamentos-persistentes---marco-151). Sem playtest humano de balanceamento ou celular físico. Concluído localmente em commercial-recovered, sem commit, push ou deploy.

## Marco 15.2 - Loot e inventário - 29/12/2026

- Na aventura, inimigos comuns têm 2% de chance de deixar equipamento (coleta por proximidade de 22 px, duração de 45 s e limite de 32 no chão). Elites dão recompensa garantida rara/épica/lendária diretamente aos espólios. RNG independente, sem alterações em cura, XP, chefes, atributos durante a partida ou competitivo v16. Seis novas peças exclusivas de loot, catálogo de 14, 14 ícones originais compartilhados entre mochila e arena.
- Mochila por categoria/raridade com quantidades, comparação de atributos e efeitos, compatibilidade, equipar/desequipar e navegação por setas, Tab e ações nativas de teclado/mouse. Informações de espólios no HUD, pausa e resultado. Save v3 migra v1/v2; conclusão da aventura, mesmo derrota, grava itens e histórico atomicamente por ID. Abandono perde loot; falha de gravação permite nova tentativa no resultado, sem garantia de recuperação após fechar ou recarregar a página.
- Build, 15 suítes Node, módulos, save, arena, sessões e ranking Ruby aprovados. Quatro replays v16 (41.865 ticks) com gameplay idêntico e loot reproduzível (306 peças coletadas no conjunto); assinaturas competitivas idênticas com e sem renderer. Testes cobrem sorteios, coleta real, elite garantida, limite, expiração, migração, duplicidade e retry após falha. Edge headless offline confirmou filtros, comparação, equipar pelo teclado, foco por setas, recarga, 375 px, pausa e resultado; sem chamadas API na aventura. Revisão independente concluída.
- [Regras, decisões e reprodução](ARCHITECTURE.md#17-loot-e-inventário---marco-152). Sem loja, crafting, balanceamento validado por playtest humano ou teste em celular físico. Concluído localmente em commercial-recovered, sem commit, push ou deploy.

## Marco 16.1 - Classes existentes - 29/12/2026

- Especialização exclusiva da aventura no nível 5 (escolha fixa até o fim da partida). Mago: Piroclasta/fogo, Tecelão de Geada/gelo, Lapidário Arcano/cadência. Cavaleiro: Guardião da Vigília/defesa, Quebra-Muralhas/peso, Passo Carmesim/mobilidade. Modificadores configuráveis em `specializations.ts`, contrapartidas, atributos reais na pausa, tempestades elementais com reações limitadas, evolução das seis armas e especiais manuais preservados. Competitivo v16 e save v3 inalterados.
- Dois heróis originais em 24 células de 96 × 96, no atlas RGBA 1152 × 960. Empunhadura independente, transparência binária, pés alinhados, todas as oito outras linhas idênticas ao atlas anterior e geração repetível byte a byte. Selos com silhuetas e cores próprias e acentos dos especiais; prévia inspecionada a 2× e na escala de 55 px.
- Build, 16 suítes Node do motor, módulos, save, arena e testes Ruby aprovados. Seis aventuras naturais com seed 2 (151.620 ticks somados, três até 480 s), replays reproduzidos sem divergências, 18 combinações de especialização/arma, imunidade da esquiva e reações verificadas. Replays competitivos v16 com 41.865 ticks idênticos com/sem renderer. Interface de cartas e pausa renderizada para as duas classes; renderer das seis especializações sem alterar estado. Revisão independente concluída.
- Edge headless confirmou funcionamento offline, pausa com aviso de especialização no nível 5, conclusão, save, inventário e layout a 375 px, sem chamadas API na aventura. [Parâmetros e reprodução](ARCHITECTURE.md#18-classes-existentes---marco-161). Sem playtest humano de balanceamento, teste visual em horda real ou celular físico. Concluído localmente em commercial-recovered, sem commit, push ou deploy.

## Marco 16.2 - Arqueiro - 29/12/2026

- Verdant Archer exclusivo da Aventura. Arco do Véu manual com mira travada na preparação (0,16 s), 17% de chance crítica base, dois alvos por flecha antes de melhorias, sete flechas direcionadas na Salva do Eclipse (um acerto por inimigo, sem recarregar o especial). Especializações Olho de Âmbar, Fende-Véu e Batedor do Ocaso no nível 5; três caminhos de evolução do arco nos níveis 10/20/30. Reutiliza colisão, RNG, marcas, reações, esquiva, habilidades, progressão e efeitos existentes; regras competitivas v16 intactas.
- Save v4 migra v1–v3, desbloqueia a classe e adiciona seus sete espaços independentes; preserva inventário, cargas anteriores, configurações e histórico. Arco da Folha Oca (raro, loot-only) e ícone original adicionados; mesmas restrições de classe e raridade. Seleção, retrato, pausa, evolução e resultado integrados.
- Atlas RGBA 1152 × 1056, doze quadros novos de capuz verde, couro e aljava; outras dez linhas pixel a pixel idênticas. Transparência, base y=83, margem, regeneração determinística e leitura a 55 px verificadas. Arco e flechas originais desenhados separadamente.
- Build, 17 suítes Node do motor, save, módulos, arena e testes Ruby aprovados. Três aventuras naturais do arqueiro reproduzidas integralmente (53.693 ticks), mais seis aventuras anteriores. 41.865 ticks oficiais v16 idênticos com/sem renderer; teste de horda de 96 alvos sem dano duplicado por salva, seis alvos de perfuração máxima, crítico, mira, reações e equipamento. Revisão independente concluída. Edge headless confirmou retrato, seleção, bloqueio competitivo, layout a 375 px, arco equipável, arena, atributos na pausa e zero chamadas API na aventura.
- [Parâmetros e reprodução](ARCHITECTURE.md#19-arqueiro---marco-162). Sem playtest humano de balanceamento, avaliação de visual em horda real ou celular físico; alterações locais em commercial-recovered, sem commit, push ou deploy.

## Marco 16.3 - Necromante - 29/12/2026

- Cetro manual, até quatro sentinelas temporárias (seis com Guardião do Ossário), Cortejo do Abismo, Ceifador de Almas e Carcereiro do Véu, Ressonância Rubi, lentidão limitada, nova arma rara de loot, save v5, HUD e pausa. Exclusivo da Aventura; competitivo v16 inalterado.
- 24 quadros originais no atlas 1152 × 1248, linhas anteriores intactas. Build, 18 suítes Node, módulos, save, arena, Ruby e Edge headless aprovados; três aventuras reproduzidas (70.053 ticks), 41.865 ticks competitivos preservados. Hordas sintéticas de 100/300/500 com seis criaturas: 54,14/224,11/449,51 ms por 600 ticks completos; estados repetidos idênticos. Revisão independente concluída e correções testadas. Sem playtest humano, FPS em horda real ou celular físico. [Contrato e testes](ARCHITECTURE.md#20-necromante--marco-163).

## Marco 17.1 - Sistema de mapas - 29/12/2026

- Registro modular com tilesets, dimensões, regiões conectadas, obstáculos, colisão varrida, limites de câmera, POIs, inimigos, ondas e chefes. Cripta Rubra clássica inalterada; Claustro das Cinzas (1792 × 896, três regiões e três POIs) selecionável na Aventura, renderização procedural com cache próprio. Navegação compartilhada entre inimigos por campo de distância; spawns, esquiva, separação, projéteis e empurrões respeitam paredes. Áreas mágicas e invocações etéreas preservadas. POIs apenas referenciais.
- ID opcional de mapa em sessão, replay e histórico v5, retry no mapa selecionado e bloqueio competitivo de mapas alternativos. Build, testes específicos de mapa, regressão do motor, módulos, save e renderer aprovados; 96 inimigos/600 ticks, replay do Claustro de 1.737 ticks reproduzido, 400 rotas na revisão independente, 41.865 ticks competitivos idênticos com/sem renderer. Edge headless confirmou seleção, renderização, pausa, saída e zero API na aventura.
- [Contrato e expansão](ARCHITECTURE.md#21-sistema-de-mapas--marco-171). Sem interação com POIs, novos inimigos, playtest humano ou arte de cenário final. Concluído localmente em commercial-recovered, sem commit, push ou deploy.

## Marco 17.2 - Cemitério dos Condenados - 30/12/2026

- Região exclusiva da Aventura (2048 × 1152, três setores). Criptas, pavimentos gastos, túmulos, teixos, ruínas, velas e vegetação originais; obstáculos registrados na mesma grade da navegação. Dois tilesets PNG reutilizáveis e pintores determinísticos, cache de terreno preservado. [Arte e regeneração](frontend/art/cemetery/README.md).
- Dois baús únicos por partida: Pingente da Última Hora e Anel do Granizo Rubro. Altar da Última Memória exige vigília contínua de 5 s, cura 30% e proteção de 15 s; revela o rastro para o ossuário secreto. Altar da Brasa Fúnebre concede fúria de 15 s uma vez. Interação por proximidade com linha livre, HUD contextual. Save v5 mantém recompensa por partida concluída; somente os dois itens dos baús têm tolerância adicional de uma unidade no cemitério. Sem alteração das regras competitivas v16 ou dependências.
- Build, teste de mapas, alcance dos quatro POIs, vigília interrompida, recompensas únicas, save e replay de 2.026 ticks aprovados; 41.865 ticks competitivos idênticos. Edge headless rasterizou cenário, personagem, altar, segredo e folhas; prévias inspecionadas e arte refinada. Pendente playtest humano, balanceamento de exploração e avaliação visual em horda real e dispositivo físico. Sem commit, push ou deploy; concluído localmente em commercial-recovered.

## Marco 17.3 - Floresta das Raízes Malditas - 30/12/2026

- Região exclusiva da Aventura (2048 × 1152, três setores). Trilhas sinuosas, copas verde/vinho/âmbar, fungos, samambaias, raízes e espinheiros originais; obstáculos e navegação reaproveitam a grade do sistema de mapas. Pintor determinístico com cache de terreno e [folha de elementos PNG](frontend/art/forest/README.md).
- Três círculos de raízes com ciclo de 8 s: repouso 4,5 s, aviso 1,5 s e espinhos 2 s. 14 de dano base por contato por pulso, respeitando esquiva, imunidade, armadura e proteção. Dois totens exigem 2 s contínuos durante o repouso; desativam seu círculo e dão agilidade/proteção por 15 s. Fonte cura 35% uma vez quando ferido; raiz central permanece ativa. HUD contextual, ondas iniciais com maior presença de morcegos. Sem alterações em save, competitivo v16 ou outros mapas.
- Build, alcance dos quatro POIs, dano/esquiva, interrupção de purificação, recompensas, fonte e replay de 1.424 ticks aprovados; regressão de mapas e 41.865 ticks oficiais idênticos. Edge headless confirmou renderização dos estados de aviso, perigo e purificação; prévias inspecionadas. Pendente playtest humano, balanceamento e teste visual em horda/dispositivo físico. Sem commit, push ou deploy. Somente esta região implementada.

## Marco 17.3 - Minas do Rubi Abissal - 30/12/2026

- Região exclusiva da Aventura (2048 × 1152, três setores), duas fendas intransponíveis e quatro pontes navegáveis. Ardósia, minério rubro, trilhos, lanternas, rochas e pontes originais; terreno em cache e [folha de elementos reutilizáveis](frontend/art/mines/README.md).
- Quatro cristais instáveis acionados por proximidade: aviso de 1,4 s, explosão de 20 de dano base em área por pulso, efeito de 0,35 s e recarga de 7 s; respeitam esquiva, imunidade e armadura. Dois núcleos liberam a forja central, que cura 25%, concede proteção por 15 s e desativa os perigos até o fim da partida. HUD contextual; sem alterações em save ou competitivo.
- Build, rotas pelas quatro pontes (inclusive Golem), colisão das fendas, aviso, recuo, esquiva, núcleos/forja e replay de 1.297 ticks aprovados; 41.865 ticks competitivos idênticos. Edge headless rasterizou aviso, explosão, estabilização e forja; folha PNG exportada. Pendente playtest humano, balanceamento e avaliação visual em horda e dispositivo físico. Sem commit, push ou deploy; somente esta região implementada nesta etapa.

## Marco 17.3 - Catacumbas do Culto Rubro - 30/12/2026

- Região exclusiva da Aventura (2048 × 1152, três setores). Nave processional, duas câmaras rituais, sarcófagos, colunas, paredes, mosaicos, bandeiras, ossos e velas originais com colisões na grade modular. Rotas alternativas e cultistas presentes nas ondas iniciais. [Arte reutilizável](frontend/art/catacombs/README.md).
- Dois rituais em ciclo de 6 s, defasados em 3 s: repouso 3 s, aviso 1,5 s e descarga 1,5 s; alternam feixes horizontais/verticais, com 22 de dano base por contato por pulso, respeitando esquiva e proteção. Selos nos cantos seguros só podem ser recolhidos durante a descarga; os dois liberam o relicário ao norte, cura de 30% e fúria por 20 s uma vez. Rituais continuam ativos; HUD contextual. Sem alteração em save ou competitivo.
- Build, alcance dos POIs por jogador e Golem, fases, dano, esquiva, cantos seguros, selos, recompensa única e replay de 1.438 ticks aprovados; 41.865 ticks competitivos idênticos. Edge headless rasterizou feixes horizontal/vertical, aviso e relicário; PNG exportado e arte inspecionada. Pendente playtest humano, balanceamento e avaliação visual em horda e dispositivo físico. Sem commit, push ou deploy; apenas esta região implementada nesta etapa.

## Marco 18.1 - Inimigos e elites - 30/12/2026

- Aventura: slime perseguidor, morcego com cerco pelos flancos, cultista que recua e fixa a mira antes do disparo, guardião que intercepta e protege aliados em 84 unidades (30% de redução, sem acúmulo, sem proteção através de paredes ou para chefes). Elites: aríete rubro (aviso de 0,8 s, investida de até 145 unidades e recuperação), cantor do ossuário (aviso de 1,1 s, até dois servos por chamado, quatro por elite, seis globais, expiração 12 s, sem XP/abates/carga/loot), hierofante do eclipse (aviso de 1,15 s, zona de 43 unidades por 2,5 s, 12 de dano base por pulso, três zonas simultâneas). Colisões, esquiva e armadura reaproveitadas.
- Elites desde a onda de 90 s, máximo quatro simultâneas; sem aumento de HP dos inimigos existentes. Equipamento raro ou superior garantido conforme sistema anterior, mais cristal de Fúria/ Energia/ Proteção por variante (prioridade dentro do limite existente de dois cristais). Atlas PNG original com oito linhas e oito quadros de 48 × 48, renderização em cache e avisos distintos. [Arte](frontend/art/enemies/README.md). Replays novos da Aventura usam tacticsVersion=1; replays antigos e competitivo v16 preservados. Sem alterações nas regras Ruby, save ou mapas.
- Build e testes direcionados aprovados: perseguição/cerco, mira fixa, proteção sem acúmulo, paredes, esquiva, área, limite/expiração das invocações, ausência de loot dos servos, recompensas e replay tático de 12.137 ticks. Comparação sintética da mesma semente/personagem/política: 202 s táticos versus 190 s legados (não substitui playtest humano). 41.865 ticks competitivos idênticos; regressões de combate, loot, necromante, especializações, mapas e quatro regiões aprovadas. Edge headless rasterizou sprites e estados de aviso/ataque, prévias inspecionadas. Pendente balanceamento humano em builds e dispositivos físicos. Sem commit, push ou deploy.

## Marco 18.2 - Golem - 30/12/2026

- Golem final da Aventura redesenhado em obsidiana, cristais rubi e núcleo luminoso: atlas original de 22 quadros de 96 × 96, marcha, preparação, abalo, erupção, arremesso, exposição, dano e colapso. Renderização em cache; instância e colisão existentes preservadas. [Arte](frontend/art/golem/README.md).
- Três fases (100–70%, 70–35%, abaixo de 35%). Abalo produz onda expansiva real de 98/108/118 unidades, dois pulsos na fase final; erupções têm 1/2/3 áreas telegrafadas quando houver espaço livre; rochas mantêm alvo fixo e aviso durante voo. Ataques respeitam paredes e esquiva. Núcleo protegido recebe 85% do dano e fica exposto após o último impacto por 1,35/1,25/1,15 s (+55% de dano), com fase e estado no HUD. Sem aumento de HP; perigo e recuperação ajustados por fase. Morte encerra ondas e rochas ainda pendentes. Replays da Aventura usam golemVersion=1; anteriores, minichefes e competitivo preservados.
- Build e testes específicos aprovados (fases, avisos, ondas, erupções, rocha, cobertura, esquiva, multiplicador real, morte e replay versionado). Simulações isoladas com Mago/Cavaleiro derrotaram o chefe em 16,8/24,2 s; seis armas legadas aprovadas e 41.865 ticks competitivos idênticos. Edge headless rasterizou atlas, avisos, ondas, erupção, rocha, núcleo e morte; arte inspecionada. Pendente playtest humano em horda real, balanceamento final e dispositivo físico. Sem commit, push ou deploy; alterações anteriores do 18.1 preservadas.

## Marco 18.3 - Carrasco das Almas (Cemitério dos Condenados) - 30/12/2026

- Chefão regional exclusivo do Cemitério na Aventura, substitui o Golem final aos 420 s (660 HP). Três fases (100–65%, 65–30%, abaixo de 30%); foice em arco de 150°, corrente direcional interrompida por paredes, sino ritual com anel perigoso e centro seguro. Na última fase, a foice tem segunda varredura oposta com aviso próprio. Guarda fechada recebe 90% do dano; aberta após o último golpe por 1,45/1,35/1,25 s recebe +45%. Respeita colisões e esquiva. HUD indica fase e vulnerabilidade. Recompensa garantida: Sino do Limiar épico, cura de 25% da vida máxima e recompensas normais de chefe.
- Atlas RGBA original de 18 células de 96 × 96 com movimentação, preparação, ataque, guarda aberta, dano e morte; avisos e impactos de geometria correspondente. [Arte](frontend/art/executioner/README.md). Replays novos do Cemitério usam regionalBossVersion=1; demais mapas, Golem, replays antigos e competitivo preservados.
- Build, testes direcionados de spawn real, fases, ataques, esquiva, cobertura, vulnerabilidade, recompensa e replay de 1.183 ticks aprovados. Simulações isoladas com Mago/Cavaleiro derrotaram o Carrasco em 14,4/13,2 s, sem dano; regressão do Golem aprovado e 41.865 ticks competitivos idênticos. Edge headless rasterizou atlas, avisos, impacto, guarda aberta e morte; atlas e cena inspecionados. Pendente playtest humano no Cemitério com hordas e balanceamento final. Sem commit, push ou deploy.

## Marco 18.3 - Tharok, O Devorador de Raízes (Floresta das Raízes Malditas)

- Chefão exclusivo da Floresta na Aventura, substitui o Golem aos 420 s (740 HP). Três fases (100–65%, 65–30%, abaixo de 30%): raízes em sequência de 3/5 pontos fixos (quando houver espaço), varredura de galhos em semicírculo e espinhos persistentes por 1,55 s em 2/3 posições a partir da fase 2. Na última fase, avisos 0,12 s mais curtos e recuperação de 1,25 s. Ataques respeitam paredes e esquiva e causam no máximo um dano por cast. Casca fechada recebe 85% de dano; âmago exposto após o último perigo recebe +50% durante 1,6/1,4/1,25 s. HUD de fase e vulnerabilidade.
- Atlas original de 18 células de 96 × 96, marcha, preparação, ataque, dano, abertura e colapso; efeitos correspondentes à geometria. [Arte](frontend/art/tharok/README.md). Recompensa garantida: Semente do Âmago lendária (movimento +8%, redução de dano +5 p.p., cadência -4%), cura de 25% e recompensas normais de chefe. Relíquia excluída de loot aleatório e starter. Replays novos da Floresta usam regionalBossVersion=1; anteriores, Cemitério, demais mapas e competitivo preservados.
- Build, spawn regional, fases, ataques, esquiva, cobertura, multiplicador, morte, relíquia e replay (1.098 ticks) aprovados. Mago/Cavaleiro derrotaram Tharok isolado em 16,2/17,1 s sem dano. Regressões do Carrasco, equipamentos e 41.865 ticks competitivos aprovadas. Atlas e estados rasterizados em Edge headless; atlas e cenário inspecionados. Pendente playtest humano com hordas e balanceamento final. Sem commit, push ou deploy.

## Marco 18.3 - Varkh, A Serpente Abissal (Minas do Rubi Abissal)

- Chefão exclusivo das Minas na Aventura, substitui o Golem aos 420 s (760 HP). Três fases (100–70%, 70–35%, abaixo de 35%): investida subterrânea por trajetória travada de até 270 unidades com colisão contínua, emboscada com emergência em raio de 60 unidades e fragmentos detonados em 3/5 pontos fixos (quando livres) desde a fase 2. Na última fase, segunda investida quando houver percurso válido, com novo aviso de 0,85 s; avisos normais 0,12 s mais curtos. Deslocamento não cruza fenda ou parede; esquiva e cobertura preservadas. Placas fechadas recebem 80%, subsolo 45%, placas abertas após o último perigo recebem +55% por 1,55/1,4/1,3 s. HUD de fase e vulnerabilidade.
- Atlas original de 20 células de 96 × 96, marcha, preparação, subsolo, emergência, fragmentos, abertura, dano e colapso; avisos correspondentes à geometria. [Arte](frontend/art/varkh/README.md). Recompensa exclusiva: relíquia lendária Presa Abissal (+12% dano manual, +4 p.p. chance crítica, -6% movimento), cura de 25% e recompensas normais de chefe. Excluída de loot aleatório e starter. Replays novos das Minas usam regionalBossVersion=1; legados, outros chefões e competitivo preservados.
- Build, spawn, percurso real na ponte, bloqueio por parede, investida/emboscada/fragmentos, esquiva, fases, abertura, morte, recompensa e replay de 1.711 ticks aprovados. Simulações isoladas Mago/Cavaleiro derrotaram Varkh em 18,7/19,0 s sem dano; regressões Carrasco, Tharok, equipamento e 41.865 ticks competitivos aprovadas. Edge headless rasterizou atlas e estados; atlas e cenário inspecionados. Pendente playtest humano com hordas e balanceamento final. Sem commit, push ou deploy.

## Marco 18.3 - Malachar, O Sumo Sacerdote (Catacumbas do Culto Rubro)

- Chefão exclusivo das Catacumbas na Aventura, substitui o Golem aos 420 s (780 HP). Três fases (100-65%, 65-30%, abaixo de 30%): edito com 1/3 feixes de direção travada, eclipse em cruz fixado no jogador e segunda cruz girada na fase final com aviso próprio. Telegráficos, paredes e esquiva preservados. Ritual a partir da fase 2 interrompível com 45 de dano efetivo durante 1,55 s; se concluído, invoca 2/3 acólitos quando houver vaga (máximo três simultâneos, seis no encontro, duração 9 s, sem XP/abates/carga/loot). Guarda recebe 85% do dano; proteção dos acólitos 55%; vulnerável após ataques ou quebra do ritual/escudo recebe +50% (1,5/1,35/1,2 s ou 2,1 s na interrupção). HUD indica fase, proteção e abertura.
- Atlas original de 20 células de 96 × 96, marcha, preparação, ataque, canalização, proteção, dano, abertura e colapso; avisos correspondentes à geometria. [Arte](frontend/art/malachar/README.md). Recompensa exclusiva: relíquia lendária Selo da Liturgia Rubra (+14% cadência, +12 vida, -3 p.p. redução de dano), cura de 25% e recompensas normais de chefe. Excluída de loot aleatório e starter. Replays novos das Catacumbas usam regionalBossVersion=1; legados, demais chefões e competitivo preservados.
- Build, spawn, feixes, eclipse duplo, paredes, esquiva, invocação, interrupção por dano real, expiração, vulnerabilidade, morte, recompensa e replay de 1.464 ticks aprovados. Regressões Node de chefões, táticas, mapas, equipamentos/loot, combate, classes, habilidades, progressão e 41.865 ticks competitivos aprovadas. Edge headless rasterizou atlas e estados; atlas e aviso de eclipse inspecionados. Quatro chefões regionais implementados; pendente playtest humano com hordas e balanceamento final. Sem commit, push ou deploy.

## Marco 18.4 - Revisão do design de combate

- [GDD.md](GDD.md#direção-vigente-survival-action-rpg) revisado: progressão permanente independente por classe no save local, XP temporário com 3–5 ofertas por expedição de referência, árvore com ramos combináveis da mesma classe, dois ativos equipáveis com recarga, especial por energia, combos pela Ressonância Rubi e transições de ataque/esquiva responsivas. Valores iniciais sujeitos a playtest. Aventura versionada isolada do competitivo clássico v16; GDD anterior mantido como registro histórico.
- Análise documental dos sistemas atuais: save v5, arsenal, loot, progressão, armas, especializações, habilidades, Ressonância, inputs, esquiva, colisões, renderer, mapas, chefes e replays. Identificadas extensões necessárias sem duplicar sistemas. Apenas documentação; sem alterações de código, build, testes de execução, commit, push ou deploy. Validação por revisão de escopo e diff. Aguardar próximo marco.

## Marco 18.5 - Movimentação e fluidez

- Aventura com `flowVersion=1`: oito direções normalizadas, aceleração em três ticks, frenagem em dois, inversão imediata e mobilidade por arma (leve/pesada) durante preparação e recuperação. Esquiva e colisões existentes: cancelar preparação sem impacto, respeitar janelas pós-impacto por arma sem resetar cadência; bloquear novos ataques/especiais na esquiva. Buffer de seis ticks para ataque, especial e esquiva, com descarte em pausa/escolhas/morte e reset registrado no replay. Competitivo v16 e replays antigos preservados.
- Renderização: ciclo de marcha contínuo, retorno de pose de ataque, hitstop apenas visual de três ticks em impacto forte (intervalo mínimo de seis ticks após a pausa visual), até cinco rastros de posições reais de esquiva, tremor existente configurável e reforçado em impacto forte. Sem novos sprites ou alteração de tempo da simulação. Parâmetros iniciais sujeitos a playtest humano e medição de FPS real.
- Build e testes de combate/fluxo, regressão manual e 41.865 ticks competitivos aprovados; validação adicional de renderer e controles em contexto simulado. Sem commit, push ou deploy.

## Marco 18.6 - Habilidades ativas

- Aventura: três escolhas por classe, dois slots equipáveis antes da expedição (Q/E e botões de toque), nove habilidades originais no total com recargas individuais de 5–8 s, ataque manual, especial por energia e esquiva mantidos. Mago: Estilhaço Rúnico/Selo de Cinzas/Lança Rubra; Cavaleiro: Corte de Ferro/Estocada Rubra/Selo; Arqueiro: Flecha Invernal/Leque de Brasas/Estilhaço; Necromante: Onda do Ossuário/Fenda do Véu/Selo. Kit congelado na sessão, seleção por classe mantida no menu durante a execução do app; persistência/árvore ainda não implementadas neste marco.
- Reutiliza impactos, geometria, efeitos, Ressonância, limites e buffer de seis ticks de 18.5. Passivas, relíquias, invocações e secundárias preservadas; Estilhaço/Selo equipados como ativos não disparam automaticamente nem ocupam slot passivo; ranks dão +12% do dano base por ponto. Barra funcional com ícones reutilizados, recargas e estado no inventário; sem redesenho definitivo. Replays `activeVersion=1` guardam kit validado e máscara de Q/E; competitivo v16 e replays legados isolados.
- Build, testes de nove habilidades, recargas, paredes, reações, slots, buffer e replay de 2.501 ticks, regressões de habilidades/fluidez, 41.865 ticks competitivos, controles e UI simulada aprovados. Pendente playtest humano, balanceamento e avaliação física de toque; gamepad não implementado no sistema anterior. Sem commit, push ou deploy.

## Marco 18.7 - Combos de combate

- Aventura (`comboVersion=1`): sequências confirmadas no mesmo alvo em janelas de 2,5 s. Mago: Estilhaço (congelamento de comuns por 0,65 s), ataque marcante e Selo/Lança; Cavaleiro: esquiva direcional seguida de Estocada em até 1,1 s, quebra de defesa e Corte/machado; Arqueiro: marca, perfuração de gelo e disparo consecutivo ou Leque; Necromante: Fenda com maldição/lentidão, criação ou acerto de sentinela e Onda/Selo. Kit padrão permite os quatro combos; alternativas exigem as habilidades correspondentes.
- Vulnerabilidade não acumulável por 2 s (+20% em comuns, +10% em elites/chefes); finalizador consome a janela (+40%/+18%, sem somar os dois bônus). Reutiliza impacto, marca, Ressonância e seus cooldowns, invocações, resistências e hitstop; sem novos comandos, RNG ou ciclos de dano. Indicadores de etapas/tempo no alvo, gelo, ruptura luminosa, som original de conclusão e instrução junto à barra. Competitivo v16 e replays anteriores preservados.
- Build, testes dos quatro combos (ordem, alvo, expiração, vulnerabilidade, imunidade, direção, projéteis e efeitos), replay de 6.658 ticks com dois finalizadores, regressões de ativos/Ressonância/fluidez, 41.865 ticks competitivos e renderer/áudio simulado aprovados. Balanceamento, legibilidade em hordas, FPS e áudio em playtest humano pendentes. Sem commit, push ou deploy.

## Marco 18.8 - Progressão híbrida

- Concluído após o 18.9, reaproveitando XP/nível/pontos por classe e histórico de recibos únicos. Save v7 migra v1-v6, preservando talentos, kit, arsenal e desbloqueios. Mantida a curva anterior (100 XP/nível, teto 30); novos recibos de aventura somam 15 XP por elite, 25 por objetivo e 50 pela conclusão dos objetivos regionais. Primeira conclusão de cada uma das quatro regiões desbloqueia uma recompensa de equipamento compartilhada pelo perfil, sem duplicar recibos ou recompensas. Abandono não concede progresso.
- Aventura `hybridVersion=1`: ímpeto com limiares 8/14/20/26/34, intervalo mínimo de 60 s e até cinco escolhas por expedição. Cristais de elites/chefes concedem ímpeto dobrado; baús, altares e objetivos concedem 4–8 pontos sem perder recompensas originais. XP excedente permanece acumulado durante a espera; sem especialização/troca de arma temporária. Evoluções da arma configuráveis fora da arena nos níveis permanentes 10/20/30. UI provisória no menu, HUD e resultado; snapshot de arma/talentos no replay. Competitivo v16 e replays anteriores preservados.
- Typecheck, compilação de replay, testes de save/migrações, módulos, talentos, combos, objetivos nas quatro regiões, cadência/teto, recompensa única, evolução e replay de 7.699 ticks aprovados; parity competitiva de 41.865 ticks aprovada. Curva e dificuldade ainda precisam de playtest humano de oito minutos, incluindo UI no navegador. Sem commit, push ou deploy.

## Marco 18.9 - Árvore de habilidades

- 12 ramos (três por classe), 24 nós originais, custos de 1/2 pontos, pré-requisitos, núcleo principal existente no nível permanente 5 e segundo ramo combinável no nível 15. Passivas e modificadores de ativos, flechas e sentinelas calculados no fluxo de combate existente; apenas um pacote de especialização completo por build. Dois ativos iniciais preservados, terceira opção desbloqueada por talento. Seleção e redistribuição gratuita fora da arena, com retorno ao kit básico caso uma habilidade seja bloqueada. Interface provisória no menu.
- Save v6 migra v1–v5 sem perder dados; pontos por classe derivados dos recibos únicos de Aventura existentes: 5 XP/abate, 1 XP/12 s, 80 XP/chefe e 100 XP/vitória, 100 XP/nível, teto 30. Sem XP competitivo ou duplicação de recibos. Integração mínima necessária à árvore; não executado o marco 18.8 nem alteradas as ofertas temporárias além da remoção da especialização temporária no novo modo. Kit e talentos persistidos; snapshot congelado em `talentVersion=1`, sem consulta ao save durante a simulação. Replays antigos e competitivo v16 mantidos.
- Build/typecheck, testes dos 24 nós e atributos, kit bloqueado/desbloqueado, redistribuição, migrações e isolamento, UI renderizada em teste, replay de 2.393 ticks, combos de 6.658 ticks e 41.865 ticks competitivos aprovados. Curva de XP, custos/níveis e balanceamento iniciais sujeitos a playtest; interface definitiva e validação visual em navegador pendentes. Sem commit, push ou deploy.

## Marco 18.10 - Refinamento do combate

- Correções pontuais: buffer de esquiva preserva direção solicitada, recuperação da arma parte do impacto real e tolerância numérica evita atraso residual de recarga. Botões de aventura respondem ao pressionar e aceitam o buffer existente; Espaço continua acionando o especial mesmo com foco na barra. HUD distingue energia, recarga e prontidão, considerando agilidade na recarga primária. Sem mudanças nos valores de dano, custos ou novas mecânicas.
- Troca direta dos slots Q/E e preservação das evoluções posteriores ao editar uma escolha anterior; instrução de combo compatível com arma/kit, arcos ativos alinhados à área real e prioridade aos efeitos de combo. Resultado indica XP efetivamente creditado, nível e pontos ganhos, respeitando o teto e o recibo único; corrigido arredondamento do temporizador de ímpeto. Save v7 mantido.
- Aventura `refinementVersion=1` isola mudanças de simulação e preserva replays anteriores e competitivo v16. Build completo, integração de fluxo/ativos/combos/talentos/híbrida, saves, módulos, controles, renderer e áudio simulados aprovados; replay refinado de 6.795 ticks e paridade v16 de 41.865 ticks aprovados. Pendentes: playtest humano de oito minutos, ajuste fino de dificuldade, legibilidade em hordas, desempenho real e toque físico. Sem commit, push ou deploy.
