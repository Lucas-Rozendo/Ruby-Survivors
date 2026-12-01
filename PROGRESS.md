# Ruby Survivors — progresso

## Objetivo
Desenvolver um survivor 2D top-down para competição acadêmica, inspirado em Vampire Survivors e Brotato, com partidas de até 3 minutos, ataques automáticos, hordas, XP, níveis, upgrades, chefões, pontuação, ranking global e painel para apresentação. Suporte a desktop e celular; pixel art refinado dark fantasy com cristais Ruby, conforme referências anexadas.

## Stack
React + TypeScript + Vite e Canvas 2D; Ruby + Sinatra com arrays e hashes temporários; Docker e Render em deploy único. Sem banco de dados e sem Ruby WASM.

## Estado atual
Marco 6 implementado. Ondas determinísticas incluem Crimson Cultist, Ruby Golem Menor aos 60 s e Ruby Golem aos 150 s. Chefões exibem vida e sinalizam ataques em área. A partida termina por morte ou aos 180 s de gameplay. A escolha de melhoria pausa a simulação por até 8 s e, no fim do prazo, aplica a primeira opção.

## Marcos
| Marco | Escopo | Status |
| --- | --- | --- |
| 1 | Estrutura inicial e comunicação frontend/backend | Concluído |
| 2 | Interface visual responsiva com dados simulados | Implementado, validação pendente |
| 3 | Game engine, arena e movimentação | Concluído |
| 4 | Inimigos e sobrevivência | Concluído |
| 5 | Combate e progressão | Concluído |
| 6 | Ondas, chefões e conteúdo | Concluído |
| 7 | A definir pelo usuário | Não iniciado |
| 8 | A definir pelo usuário | Não iniciado |
| 9 | A definir pelo usuário | Não iniciado |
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
- Próximo marco não iniciado; aguardar autorização.
