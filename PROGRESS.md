# Ruby Survivors - progresso

## Objetivo
Desenvolver um survivor 2D top-down para competi��o acad�mica, inspirado em Vampire Survivors e Brotato, com partidas de at� 3 minutos, ataques autom�ticos, hordas, XP, n�veis, upgrades, chef�es, pontua��o, ranking global e painel para apresenta��o. Suporte a desktop e celular; pixel art refinado dark fantasy com cristais Ruby, conforme refer�ncias anexadas.

## Stack
React + TypeScript + Vite e Canvas 2D; Ruby + Sinatra com arrays e hashes tempor�rios; Docker e Render em deploy �nico. Sem banco de dados e sem Ruby WASM.

## Estado atual
Marco 5 implementado. Ruby Mage ataca automaticamente, coleta cristais de XP e sobe de n�vel. A partida pausa para escolher uma de tr�s melhorias sorteadas com seed. O HUD mostra vida, tempo, XP, n�vel e abates.

## Marcos
| Marco | Escopo | Status |
| --- | --- | --- |
| 1 | Estrutura inicial e comunica��o frontend/backend | Conclu�do |
| 2 | Interface visual responsiva com dados simulados | Implementado, valida��o pendente |
| 3 | Game engine, arena e movimenta��o | Conclu�do |
| 4 | Inimigos e sobreviv�ncia | Conclu�do |
| 5 | Combate e progress�o | Conclu�do |
| 6 | A definir pelo usu�rio | N�o iniciado |
| 7 | A definir pelo usu�rio | N�o iniciado |
| 8 | A definir pelo usu�rio | N�o iniciado |
| 9 | A definir pelo usu�rio | N�o iniciado |
| 10 | A definir pelo usu�rio | N�o iniciado |

## Valida��es e pend�ncias
- Estrutura e configura��es verificadas localmente.
- Marco 1: execu��o da API pendente neste ambiente por aus�ncia de Ruby/Bundler.
- Marco 2: o build do frontend passou no Marco 3 usando depend�ncias da instala��o local. A navega��o completa do Marco 2 n�o foi revalidada.
- Marco 3: `npm run build` passou com TypeScript e Vite. O teste de movimento confirmou normaliza��o diagonal, limites e entrada anal�gica.
- Marco 3: Edge confirmou WASD, setas, anima��o, c�mera, limite do mapa, layout a 390 px e cancelamento do loop ao sair. Na amostra local, o intervalo m�dio foi de 16,6 ms por quadro.
- Marco 4: build passou. Testes cobriram spawn, seed, persegui��o, colis�es, vida, invulnerabilidade e encerramento. Com 60 inimigos, a simula��o rodou 10 mil passos com m�dia local de 0,016 ms por passo.
- Marco 4: no Edge, com rel�gio acelerado, a partida chegou ao game over a 0 HP, registrou o tempo, parou o loop e reiniciou com 100 HP.
- Marco 5: build e testes de alvo mais pr�ximo, dano, abates, coleta, sele��o por seed, limites e efeitos das melhorias passaram.
- Marco 5: Edge confirmou o level up durante uma partida, as tr�s op��es, a pausa do cron�metro e da renderiza��o, a retomada ap�s escolha e o modal a 390 px.
- Pr�ximo marco n�o iniciado; aguardar autoriza��o.
