# Ruby Survivors — progresso

## Objetivo
Desenvolver um survivor 2D top-down para competição acadêmica, inspirado em Vampire Survivors e Brotato, com partidas de até 3 minutos, ataques automáticos, hordas, XP, níveis, upgrades, chefões, pontuação, ranking global e painel para apresentação. Suporte a desktop e celular; pixel art refinado dark fantasy com cristais Ruby, conforme referências anexadas.

## Stack
React + TypeScript + Vite e Canvas 2D; Ruby + Sinatra com arrays e hashes temporários; Docker e Render em deploy único. Sem banco de dados e sem Ruby WASM.

## Estado atual
Marco 3 implementado. Ruby Mage se move por WASD e setas em uma arena Canvas 2D com câmera e limites. Passo fixo de 60 Hz, sprite PNG original e entrada vetorial preparada para joystick. Os dados do HUD continuam simulados.

## Marcos
| Marco | Escopo | Status |
| --- | --- | --- |
| 1 | Estrutura inicial e comunicação frontend/backend | Concluído |
| 2 | Interface visual responsiva com dados simulados | Implementado, validação pendente |
| 3 | Game engine, arena e movimentação | Concluído |
| 4 | A definir pelo usuário | Não iniciado |
| 5 | A definir pelo usuário | Não iniciado |
| 6 | A definir pelo usuário | Não iniciado |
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
- Próximo marco não iniciado; aguardar autorização.
