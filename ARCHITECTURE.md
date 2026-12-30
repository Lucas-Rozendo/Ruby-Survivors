# Ruby Survivors · Auditoria arquitetural

**Marco 11.1 · 26/12/2026 · commercial · regras locais v13**

**Decisão recomendada.** Manter o motor TypeScript compartilhado, o Canvas 2D e o servidor Ruby com Sinatra. A prioridade é tornar a base v13 reproduzível a partir do Git e separar a aventura do caminho que grava o ranking. Uma troca de renderizador depende de medições no navegador. A fila de replays merece atenção antes de qualquer troca de linguagem.

A seção 10 registra os módulos entregues no Marco 11.3. Esta auditoria descreve a cópia de trabalho do Marco 11.1. Os diagramas de proposta e o plano são recomendações sujeitas a aprovação. Nenhuma mudança de execução integra este marco.

## 1. Qual versão foi auditada

| Evidência local | Consequência |
| --- | --- |
| A ponta da branch, `dfcb138`, contém o GDD e ainda traz `version: 1` em `frontend/src/game/rules.json`. O arquivo em uso traz `version: 13`. | Um clone desse commit não reproduz a versão testada. O número da versão das regras é independente do número do marco. |
| Há mudanças preparadas, não preparadas e arquivos fora do índice, inclusive `Dockerfile`, `backend/replay_worker.rb` e `frontend/src/game/rareDrops.ts`. | Antes de refatorar, revisar a base acadêmica local e, mediante autorização, registrar uma referência completa na commercial. Verificar instalação, build e testes em cópia limpa. Preservar main e a seleção atual do índice. |

Foram consultados [AGENTS.md](AGENTS.md), [PROGRESS.md](PROGRESS.md) e [GDD.md](GDD.md). A análise combina revisão dos módulos de interface e dependências, revisão do motor e renderização e verificação do servidor, integração e testes pelo agente principal. Os caminhos de cliente abaixo partem de `frontend/src/` e os de servidor de `backend/`.

## 2. Arquitetura atual

O navegador simula a partida inteira. A API abre uma sessão e recebe o histórico ao final. Por isso, o pico de validação depende de quantas partidas terminam juntas, mesmo quando jogar simultaneamente custa pouco ao servidor.

```mermaid
flowchart TD
  UI["React · App e MatchPage"] --> Arena["GameArena e arenaEngine"]
  Arena -->|comandos| TS["match.ts · advance"]
  TS -->|estado| Arena
  Arena --> Canvas["Canvas 2D e áudio"]
  UI --> Servico["services/matches.ts"]
  Servico -->|abrir, finalizar, consultar| API["Sinatra · app.rb"]
  API --> Sessoes["Matches · memória e fila"]
  Sessoes --> Worker["ReplayWorker · processo Node"]
  TS -.->|compilação CommonJS| Worker
  Worker -->|resultado e Agilidade| Verifica["Ruby · trace e pontuação"]
  Verifica --> Ranking["Rankings · memória"]
```

- **Distribuição.** Vite produz a interface. O script de build também compila `game/match.ts` e seus módulos para `backend/build` via `frontend/tsconfig.replay.json`. O Dockerfile local reúne estáticos, Ruby 3.4, Node 22 e regras. A imagem não foi construída nesta auditoria.
- **Dependências.** O cliente declara React e React DOM em produção. O Gemfile lista Sinatra, Puma, Rackup e CSV. O replay carregou nove módulos JavaScript do jogo e o JSON de regras, sem precisar de React, Canvas ou DOM. Manter essa fronteira. O processo Node faz parte do ambiente de produção.
- **Relógios.** `game/arenaEngine.ts:493–579` controla quadros, pausas, escolhas e publicação condicional do HUD. O mundo avança em passos de 1/60 s. Uma escolha interrompe os ticks e usa um prazo próprio. O servidor mede a validade da sessão pelo relógio monotônico. Pausar o mundo não renova essa validade.

### Caminho de uma finalização

```mermaid
sequenceDiagram
  participant C as Cliente
  participant R as Ruby
  participant N as Node
  participant P as Placar
  C->>R: Criar partida com classe
  R-->>C: ID, semente e regras
  C->>C: Simular e gravar comandos e escolhas
  C->>R: Finalizar com histórico e resultado declarado
  R-->>C: Aceite para validação e posição na fila
  R->>N: Reproduzir com classe e semente da sessão
  N-->>R: Resultado, posição e transições de Agilidade
  R->>R: Conferir trace, XP, resultado e pontuar
  alt Partida válida
    R->>P: Registrar melhor resultado por token
  else Inconsistência
    R->>R: Guardar erro sem gravar no placar
  end
  C->>R: Consultar recibo até concluir
  R-->>C: Resultado ou erro
```

O aceite na fila é provisório. Consultas podem acontecer durante a validação. A sessão pendente não entra duas vezes na fila. O resultado já concluído pode ser recuperado, inclusive após recarregar a página enquanto o recibo ainda existir no servidor.

## 3. Acoplamento, duplicação e responsabilidades

| Prioridade e evidência | Risco | Mudança mínima recomendada |
| --- | --- | --- |
| Alta · `App.tsx:37–65,92–93`, `services/matches.ts:7–21,62–87`, `app.rb:80–95` e `matches.rb:69–105,148–155` | O único fluxo abre sessão, salva pendência, envia resultado e registra no ranking. O servidor não distingue modos. Reaproveitar esse fluxo para aventura misturaria resultados. | Separar início, conclusão e recuperação por modo. Vincular elegibilidade à sessão criada no servidor. |
| Alta · `game/survival.ts:81–88,219` e `game/arenaEngine.ts:255` | Uma fase visual de caminhada consome o mesmo gerador dos spawns. Retirar o sorteio para “limpar” a renderização mudaria as ondas seguintes. | Preservar a chamada e a ordem v13. Para novas regras, derivar a fase visual de um identificador estável ou gerador independente. |
| Média · `game/arenaEngine.ts:30–145,148–491,493–614` | Entrada, câmera, replay, relógio, desenho, som e HUD convivem no mesmo módulo. O tremor calculado no desenho volta à mira no próximo passo. | Extrair primeiro o desenho. Compartilhar com a entrada a transformação da câmera efetivamente exibida, incluindo tremor e escala. |
| Média · `components/GameArena.tsx:17–21,83`, `pages/MatchPage.tsx:117`, `components/PauseInventory.tsx:43–49` | A arena recebe a sessão HTTP inteira. A pausa reconstrói melhorias a partir das tuplas mutáveis do replay. Mudanças no transporte afetam a interface. | Entregar à arena dados de partida e gravador. Projetar inventário a partir do estado do jogo ao pausar, sem copiar a cena a cada quadro. |
| Média · `pages/MatchPage.tsx:21–27`, `components/PauseInventory.tsx:38,58`, `game/combat.ts:111–126,210–211` e `game/weapons.ts:78` | HUD inicial, limite de arco e fórmulas de crítico aparecem em mais de um lugar. Uma atualização de balanceamento pode deixar a descrição incorreta. | Reutilizar o produtor de status e cálculos puros de atributos. Comparar exibição e simulação nas seis armas. |
| Baixa · `pages/MatchPage.tsx:12` e `components/PauseInventory.tsx:12` | A formatação de tempo depende de uma página que também importa o ranking. | Quando esses arquivos forem alterados, mover a função para um utilitário de apresentação independente. |

**Duplicação intencional.** O Ruby recalcula limites de XP, ofertas e deslocamento em `matches.rb:29–51,178–199,217 em diante`. O Node reproduz o combate completo. Essa redundância oferece uma conferência independente parcial. Mudanças de progressão devem passar por testes cruzados. Remover o trace ou reimplementar o combate inteiro em Ruby aumentaria o risco sem benefício demonstrado.

## 4. Contrato de determinismo

Em `game/match.ts:11–74`, o histórico contém a duração em ticks, mudanças de comando e escolhas. O registro guarda direção, mira quantizada, ataque e especial. A semente e a classe vêm da sessão. Em 480 s, o limite é de 28.800 ticks.

1. Aplicar o comando do próximo tick. Movimento, mira e ataque persistem. Especial vale para o tick registrado.
2. Avançar movimento, sobrevivência e combate nessa ordem. A janela lógica de spawn é fixa, independente do tamanho do Canvas.
3. Resolver ofertas do tick em ordem, inclusive escolhas consecutivas. Preservar a ordem das tabelas de melhorias e reservas, explicitamente mantida em `services/matches.ts:50–60`.
4. Preservar os sorteios separados de melhorias, XP, cura, cristais raros e críticos em `game/combat.ts:66–74`. Não introduzir consumo por áudio, partículas ou taxa de quadros.
5. Conferir a reprodução até o encerramento, sem comandos ou escolhas excedentes. O Ruby compara posição por eixo com tolerância menor que 0,00001 e usa transições de Agilidade calculadas pelo replay do servidor.

**Limite da garantia.** O cliente compara as regras com a configuração recebida. `replay.cjs:2–5` compara o JSON compilado com o arquivo de origem. JSON idêntico não detecta uma implementação de combate desatualizada. Compilar interface e replay da mesma revisão e identificar também a versão do motor na sessão futura. Os testes locais abaixo não provam igualdade entre todos os navegadores, processadores e versões do Node.

## 5. Desempenho e escalabilidade

### Medições e alcance

| Origem | Resultado | Interpretação |
| --- | --- | --- |
| 11.1 · `test/balance.cjs`, Node 24.18.0 local | 0,148 ms por tick em média, pico de 96 inimigos, 254 coletáveis, 1.800 ticks | Últimos 30 s simulados, herói imóvel com imunidade renovada, sem desenho. Não representa o custo de combate intenso ou um quadro completo. |
| 11.1 · replay de 480 s, execução direta de `reproduce` após aquecimento | 639, 537, 556, 535 e 519 ms. Mediana de **537 ms**. | Tempo local de reprodução no Node, excluindo fila, processo Ruby, transporte e consulta de recibo. |
| 10.1 · histórico em PROGRESS.md | 30 finalizações simultâneas aceitas, p95 do recibo em 23,8 s. CPU amostrada de 20,5 s no Node e 3,7 s no Ruby. | Evidência histórica de concentração de custo no replay. Outra revisão e outra carga. Não usar como previsão de capacidade da v13 em produção. |

### Hipóteses a medir no cliente

- **Colisões.** `game/survival.ts:151–189` visita até 4.560 pares por tick com 96 inimigos. Já descarta pares distantes por eixo. Os deslocamentos afetam comparações seguintes. Uma grade espacial só compensa se o perfil mostrar custo relevante e a ordem de resolução permanecer equivalente.
- **Ataques.** `game/combat.ts:262–277,437–456` volta a procurar alvos após cada perfuração. Medir buscas por tick com leque, feixe e especial. Preservar o primeiro impacto e desempates antes de reduzir candidatos.
- **Efeitos.** `game/combat.ts:61,131–137,529–534` mantém até 64 efeitos mesmo sem tela. Medir alocações e coleta de lixo no replay. Se relevante, avaliar omitir apenas efeitos comprovadamente visuais, com comparação de estado por tick.
- **Quadros.** O Canvas já reaproveita o terreno, descarta elementos fora da câmera e limita atualizações do HUD. O laço em `game/arenaEngine.ts:533–554` limita o tempo acumulado por quadro a 100 ms. Travamentos mais longos podem atrasar o mundo em relação ao prazo da sessão.

### PixiJS com WebGL

**Viável como alternativa de apresentação.** A [documentação do PixiJS 8](https://pixijs.com/8.x/guides/components/renderers) recomenda WebGL e permite renderizar explicitamente uma cena. Isso permite manter um único relógio no jogo. Reaproveitar os atlas para sprites, testar agrupamento por textura e separar terreno, atores, avisos e efeitos. Caminhos, textos, brilhos e recortes do Canvas exigiriam adaptação. Avaliar memória de textura, carregamento, perda de contexto e nitidez da pixel art.

**Critério para experimentar.** Repetir comandos gravados na mesma máquina, resolução e escala, com aquecimento e pelo menos três execuções. Comparar abertura, horda e Golem em desktop e celular real. Medir p50, p95 e p99 de simulação, desenho e intervalo entre quadros, quadros acima de 16,7 ms e 100 ms, memória e pausas do coletor. Separar CPU e GPU quando o navegador permitir.

Se o desktop ficar sustentadamente abaixo de 60 FPS e o desenho dominar o custo, comparar o Canvas otimizado com um protótipo WebGL da mesma cena. Adotar somente com melhora repetível no p95, sem piora relevante de entrada, carregamento ou legibilidade, com resultados idênticos e opção de retorno ao Canvas atual. Se o custo estiver na simulação ou na fila, trocar o desenho não resolve o problema. Nenhum protótipo gráfico foi executado.

### Servidor e necessidade de substituir Ruby

**Manter Ruby.** O servidor faz HTTP, sessões, validação adicional e placar. A parte que repete todos os ticks já roda fora dele. Migrar para C# manteria o custo do replay se o processo Node fosse preservado. Reescrever também a simulação exigiria provar equivalência de cálculos, sorteios, ordem de contatos e resultados.

| Limite observado | Implicação e ação condicionada à demanda |
| --- | --- |
| `puma.rb` usa um processo com 1–5 threads. Sessões, ranking e limites por IP estão na memória do processo. | Reinícios perdem estado. Réplicas isoladas podem desconhecer sessões e divergir no ranking. Se houver requisito de durabilidade ou múltiplas instâncias, definir primeiro armazenamento compartilhado, expiração e gravação idempotente. |
| `matches.rb:51–66,80–105,148–169` limita a 2.048 sessões e 64 validações pendentes ou 16 MiB. Há um consumidor e um processo Node persistente com prazo de 25 s por chamada. | Mais threads HTTP não aumentam o número de replays simultâneos. Medir tempo de espera, processamento, p95 do recibo, CPU, RAM e respostas 503 em rajadas de 1, 10, 30 e 50 finais. |
| A posição da fila usa o último ticket concluído. `rankings.rb` atribui ordem de registro para desempate. | Se houver CPU livre e fila excessiva, experimentar dois consumidores com processos separados. Antes, corrigir a contagem para conclusões fora de ordem e definir desempate estável. Testar repetição de envio, erro e retomada. |

Reavaliar a linguagem somente se medições isolarem uma limitação persistente no Ruby após ajustes locais, com meta de latência ou custo definida e comparação equivalente. Qualquer mudança exige autorização.

## 6. Arquitetura proposta para a demo

```mermaid
flowchart TD
  UI["React · menu, HUD e pausa"] --> Fluxo["Ciclo da partida por modo"]
  Fluxo --> A["Aventura local"]
  Fluxo --> C["Competitivo v13"]
  A --> S["Motor TypeScript compartilhado"]
  C --> S
  S -->|estado somente leitura| V["Apresentação · Canvas e áudio"]
  S -->|status e inventário| UI
  A --> F["Resumo local"]
  C -->|sessão e replay| R["API Ruby e validador Node"]
  R -->|validação aprovada| P["Ranking competitivo"]
```

As caixas representam responsabilidades em módulos existentes. A demo pode continuar em um único serviço, sem novo framework ou banco de dados.

| Fronteira | Contrato proposto |
| --- | --- |
| Partida | O coordenador escolhe modo, versão das regras e do motor, classe e semente antes do primeiro tick. A aventura gera a semente localmente. O competitivo recebe os valores da sessão oficial. |
| Simulação | Manter `advance`, `choose` e `reproduce` como entradas do domínio. Novas regras de aventura ficam isoladas do conjunto v13. O domínio não importa React, HTTP, áudio ou bibliotecas de desenho. |
| Apresentação | O laço fornece estado somente para leitura e câmera comum à entrada e ao desenho. Publicar HUD apenas quando mudar e inventário ao pausar. Evitar cópia profunda por quadro. |
| Resultado | A aventura termina em resumo local, sem criar sessão remota, sobrescrever pendência competitiva ou enviar replay. Só o competitivo pode chamar finalização e recuperar recibo. |

**Limite de confiança.** O servidor deve aceitar somente sessões competitivas que ele emitiu, vincular modo e versões à sessão e rejeitar declarações incompatíveis antes da fila. Preservar o formato dos comandos v13. Para clientes antigos sem campo de modo, usar apenas o contrato competitivo legado e a reprodução pelas regras oficiais. Nunca confiar na tela de origem nem no total enviado. Um histórico indistinguível de comandos competitivos válidos só pode ser julgado pelo resultado da reprodução oficial.

## 7. Plano incremental sujeito a aprovação

| Ordem | Trabalho isolado | Critério para encerrar ou recuar |
| --- | --- | --- |
| 1 | Consolidar a referência v13 após revisar as mudanças locais. Registrar versões e medições de referência. | Cópia limpa compila cliente e replay e passa nas suítes atuais. Sem isso, suspender extrações. |
| 2 | Separar início e término por modo antes de adicionar conteúdo à aventura. | Aventura não envia resultados. API recusa incompatibilidades. Reenvio e recuperação competitivos continuam funcionando. |
| 3 | Centralizar atributos e separar inventário do histórico de transporte. | Comparar HUD e pausa das seis armas, evoluções e conversões com os valores do motor. |
| 4 | Extrair câmera e desenho Canvas mantendo o laço atual. | Conferir mira com tremor, tela cheia, toque e pausa. Comparar estados por tick com e sem desenho, incluindo ordem dos inimigos, vida, escolhas e drops. |
| 5 | Medir separadamente navegador e rajadas de finalização. Escolher uma intervenção por vez. | Se não houver gargalo demonstrado, manter a implementação. Reverter qualquer experimento com divergência de replay ou regressão de experiência. |

## 8. Validação executada no Marco 11.1

- Windows local, Node 24.18.0 e Ruby 3.4.13. Compilação TypeScript do replay em memória, sem gravar artefatos. Os 10 arquivos coincidiram com `backend/build` após normalização das quebras de linha.
- Passaram as nove suítes Node de replay, classes, combate, armas, progressão, drops, especiais, Golem e balanceamento. Passaram também `test/sessions.rb` e `test/rankings.rb` com Bundler em modo congelado.
- Quatro amostras repetidas cinco vezes cada. As 20 comparações coincidiram com a execução de referência local, incluindo posição final e transições de Agilidade. A suíte de replay também confronta resultados esperados e testa históricos inválidos.
- Não foram executados build completo da interface, Docker, comparação entre navegadores, perfil de GPU, ensaio de concorrência em produção ou migração de tecnologia. Os resultados numéricos deste marco se limitam ao ambiente e aos cenários descritos.

## 9. Consolidação da versão · Marco 11.1.1

**Diagnóstico atualizado.** A referência local do remoto estava desatualizada. O [histórico acadêmico no GitHub](https://github.com/Lucas-Rozendo/Ruby-Survivors/compare/6fad284...a59b8ef) já contém a v13. O risco descrito na seção 1 se aplica ao checkout isolado de `dfcb138`. Registrar novamente o código acadêmico como uma nova implementação duplicaria mudanças já publicadas.

| Ponto verificado | Regras e duração | Evidência |
| --- | --- | --- |
| `main` local e referência local `origin/main` | v1 · 180 s | `6fad284`, último avanço local pelo reflog em 01/12. |
| `commercial` local e HEAD | v1 · 180 s | `dfcb138`, um commit exclusivo com GDD.md e sete linhas de PROGRESS.md. |
| Índice | v1 · 180 s | 14 caminhos preparados. O conjunto de caminhos coincide com o Marco 9 em `cedc273`. O arquivo de regras ainda é o de HEAD. |
| Pasta local e [main consultada no GitHub](https://github.com/Lucas-Rozendo/Ruby-Survivors/commit/a59b8efab37bcb3775d34981f9cecb9a8f6d5606) | v13 · 480 s | Mesmo objeto Git de regras `b2796979445685791ac92c1b5ca35e3baa55986d`. A main remota avançou 21 commits depois de `6fad284`. Não foi encontrada commercial remota. |

A troca para commercial em 26/12 manteve as edições locais. O Git registra o histórico das referências, mas não indica por qual ferramenta cada arquivo pendente chegou à pasta. Os commits acadêmicos incluem fila de validação, poções, pausa, conversões de armas e cristais raros. O último commit comercial apenas documentou o GDD.

### Inventário e decisão

- Em relação a HEAD, 35 caminhos rastreados com diferenças (32 modificações, duas adições e uma remoção) e 37 arquivos não rastreados. Os 14 caminhos no índice também têm mudanças fora dele. Não somar os dois conjuntos como se fossem independentes.
- Dos 71 caminhos alterados entre `6fad284` e `a59b8ef`, 68 arquivos coincidem por identificador de objeto Git após os filtros locais, incluindo regras, cliente, API, validador, testes, arte e arquivos de distribuição. A exclusão de `frontend/src/game/enemySprites.ts` coincide. Os dois restantes, AGENTS.md e PROGRESS.md, contêm integralmente os textos remotos seguidos das adições comerciais, comparados com quebras de linha normalizadas.
- Preservar quatro documentos comerciais. GDD.md já está em `dfcb138`. ARCHITECTURE.md ainda é local. Manter as seções adicionais de AGENTS.md e PROGRESS.md, com uma única ocorrência do Marco 11.0. Os demais arquivos do jogo devem vir da história acadêmica existente.
- Não misturar versões. A v1 prevê 180 s e arena de 768 × 368. A v13 prevê 480 s e 1536 × 736. O cliente confere a configuração, o processo Node confere o JSON compilado e Ruby valida o resultado. Usar a mesma revisão para cliente, motor compilado, regras, servidor e amostras de teste. Não presumir que gravações v1 funcionam no motor v13.

### Procedimento recomendado, pendente de autorização

1. Preservar separadamente a árvore local, os não rastreados e a seleção do índice. Confirmar o estado remoto novamente e obter os objetos da revisão verificada sem alterar a main local.
2. Em uma árvore de trabalho limpa e separada, partir de `dfcb138` e integrar a ancestralidade de `a59b8ef` por merge. Resolver eventual sobreposição em PROGRESS.md mantendo a história acadêmica e as seções comerciais. Levar os quatro documentos à versão local revisada.
3. Conferir que a diferença final contra a main verificada se limita aos quatro documentos. Recompilar e executar as suítes com os artefatos dessa árvore. Somente após revisão e autorização concluir a integração na commercial. Não aplicar um pull sobre a pasta atual nem preparar todos os arquivos indiscriminadamente.

### Evidências de compatibilidade do Marco 11.1.1

Em cópia isolada, foram comparados os objetos Git dos nove módulos TypeScript do replay, das regras, dos nove testes Node, das amostras e de `backend/replay.cjs` com a pasta local. Node 24.24.0 carregou os fontes TypeScript diretamente, com resolução temporária de módulos no lugar da compilação CommonJS. As nove suítes passaram. O worker reproduziu os quatro resultados esperados (86, 480, 82 e 83 s), inclusive transições de Agilidade nos ticks 360 e 1259.

A primeira tentativa de validação no Windows foi interrompida durante a preparação da cópia. Na retomada, o conector do GitHub forneceu os objetos da main acadêmica porque o Git local não conseguiu resolver o endereço do GitHub. A verificação dos identificadores dos 21 commits, das árvores e dos arquivos, a importação estrita do pacote Git e o git fsck passaram. A referência remota local origin/main foi sincronizada em a59b8ef. A branch main local permaneceu em 6fad284.

### Verificação da integração no Windows

A cópia de segurança preserva os 89 arquivos presentes, o índice anterior e as diferenças preparadas e pendentes. O merge entre dfcb138 e a59b8ef foi preparado em uma árvore de trabalho separada. O único conflito ocorreu em PROGRESS.md. O histórico acadêmico completo precede as entradas comerciais. A comparação com a59b8ef e a revisão independente confirmaram apenas quatro diferenças documentais, sem alterações em código, dependências, configuração, testes ou arte.

O build de produção com TypeScript e Vite e a compilação do replay CommonJS passaram. Foram reutilizadas as dependências instaladas localmente. O Bundler confirmou as dependências do Gemfile. As regras compiladas coincidiram com o JSON do frontend na v13, a 60 Hz e com duração máxima de 480 segundos. Passaram as nove suítes Node e as duas Ruby, inclusive os testes de sessões e ranking.

O teste existente de carga local usou a partida gravada de 480 segundos em lotes de finalizações simultâneas. Resultados referentes ao Windows local, com Node 24.18.0 e Ruby 3.4.13, sem extrapolação para hospedagem.

| Partidas | Recibos válidos | Tempo até o recibo no percentil 95 |
| --- | --- | --- |
| 10 | 10 | 10,41 s |
| 30 | 30 | 27,91 s |
| 50 | 50 | 43,54 s |

## 10. Arquitetura após o Marco 11.3 · 28/12/2026

A seção 2 descreve a versão auditada no Marco 11.1. Este é o mapa da implementação modular na `commercial`. A aplicação continua usando React, Canvas 2D, Ruby/Sinatra e o validador Node no mesmo serviço.

| Responsabilidade | Entrada e dependências |
| --- | --- |
| Sessão | [matchFlow.ts](frontend/src/services/matchFlow.ts) coordena início e fim. [session.ts](frontend/src/game/session.ts) separa os dados da partida do contrato HTTP. [matches.ts](frontend/src/services/matches.ts) envia e recupera resultados. [storage.ts](frontend/src/services/storage.ts) concentra token, pendência competitiva e preferências de áudio. |
| Simulação | [match.ts](frontend/src/game/match.ts) mantém `advance`, `choose` e `reproduce`. Cada passo de 1/60 s aplica movimento, sobrevivência e combate nessa ordem. [random.ts](frontend/src/game/random.ts) mantém a sequência pseudoaleatória. O replay compila sem tipos DOM. |
| Encontros | [survival.ts](frontend/src/game/survival.ts) controla ondas, tempo e dano recebido. [enemyAI.ts](frontend/src/game/enemyAI.ts) coordena perseguição e ataques com o módulo do Golem. [collisions.ts](frontend/src/game/collisions.ts) resolve separação na ordem original e primeiro contato de projéteis. |
| Combate e progressão | [combat.ts](frontend/src/game/combat.ts) resolve ataques, especiais e dano. [loot.ts](frontend/src/game/loot.ts) controla drops e coleta. [progression.ts](frontend/src/game/progression.ts) trata XP, ofertas e escolhas. [effects.ts](frontend/src/game/effects.ts) mantém a fila limitada de efeitos. |
| HUD e pausa | [matchStatus.ts](frontend/src/game/matchStatus.ts) projeta o estado, detecta mudanças e calcula atributos para a pausa. As escolhas atualizam a lista de melhorias em ordem de aquisição. O inventário não consulta os comandos nem as escolhas do replay. |
| Apresentação | [arenaEngine.ts](frontend/src/game/arenaEngine.ts) agenda os quadros, administra pausa, escolhas e gravação. [controls.ts](frontend/src/game/controls.ts) agrega teclado, mouse e toque. [arenaRenderer.ts](frontend/src/game/arenaRenderer.ts) recebe uma visão somente leitura. [arenaAudio.ts](frontend/src/game/arenaAudio.ts) identifica os sons pela mudança de estado e delega a reprodução a `audio.ts`. |

**Regras e replays.** [rules.json](frontend/src/game/rules.json) permanece idêntico à v13. Classes, armas, conversões, inimigos, especiais e melhorias conservam seus dados e a ordem de sorteio. Os parâmetros da órbita ficaram em [abilities.ts](frontend/src/game/abilities.ts) para preservar o JSON oficial. [camera.ts](frontend/src/game/camera.ts) mantém a janela lógica de geração de inimigos independente do tamanho do Canvas. A mira usa o deslocamento efetivo do último desenho, já limitado às bordas.

**Contrato competitivo.** A interface continua oferecendo apenas o competitivo. [matches.rb](backend/matches.rb) vincula `competitive`, regras 13 e motor 1 à sessão emitida pelo servidor. A versão 1 identifica o contrato inicial do motor modular. Sessões legadas podem omitir os três campos juntos. Declarações parciais ou incompatíveis falham antes da fila. O formato dos comandos e a reprodução oficial permanecem iguais. O caminho interno de aventura local não inicia sessão remota, envia pontuação ou altera pendências. Não há nova tela nem conteúdo de aventura.

**Regressão.** Após `npm --prefix frontend run build`, executar as suítes existentes do [baseline](benchmarks/README.md) e, na raiz do repositório, os testes adicionais.

```powershell
node backend/test/determinism.cjs
Push-Location frontend
try {
  node test/modules.mjs
  node test/arena.mjs
} finally { Pop-Location }
```

As quatro assinaturas de [determinism.cjs](backend/test/determinism.cjs) foram obtidas de `b985427`. Cada assinatura agrega em ordem os campos observáveis de cada tick antes de aplicar escolhas, incluindo posições, vida, inimigos, efeitos, ofertas e drops. [arena.mjs](frontend/test/arena.mjs) repete a verificação com o desenho ativo sobre um contexto simulado e testa controles, pausas e a regravação completa de 480 s. Para o Canvas real, usar o teste de navegador do baseline. A sonda de tempo continua envolvendo diretamente a chamada de separação e a de contagem instrumenta uma cópia de `collisions.js` em memória.

## 11. Gameplay offline · Marco 12.1

A interface passou a oferecer aventura offline e competitivo online. A aventura usa a mesma simulação v13 nesta etapa, com semente local, sem ID de sessão oficial, sem nome obrigatório e apenas resumo individual. O botão de repetição conserva o modo. Pendências competitivas permanecem recuperáveis pelo menu. As mecânicas futuras do GDD continuam planejadas.

O build de produção gera `offline-worker.js` com o HTML da própria versão e a lista de assets gerados, incluindo o chunk da arena. Após a primeira carga e preparação bem-sucedida em HTTPS ou localhost, é possível reabrir o jogo sem acesso ao servidor. O cache é versionado; HTML e assets permanecem da mesma versão enquanto as abas antigas estão abertas. Fechar todas as abas do jogo permite ativar uma atualização já instalada. Nenhuma rota da API é interceptada ou armazenada pelo worker. No ambiente de desenvolvimento, o modo local funciona com o frontend disponível, mesmo sem Sinatra.

Para reproduzir a verificação na raiz, após instalar as dependências:

```powershell
npm --prefix frontend run build
node frontend/test/offline-browser.mjs
```

O teste usa um perfil separado do Edge/Chromium, carrega o build com um servidor estático local e o desliga antes de recarregar a página e jogar. Não usa a API de produção. Um primeiro acesso sem arquivos armazenados, bloqueio de service workers ou limpeza de dados do navegador exige uma nova preparação.

## 12. Salvamento local — Marco 12.2

[`playerSave.ts`](frontend/src/services/playerSave.ts) concentra o contrato `PlayerSave` v1 no `localStorage` (`ruby-survivors.player-save`), separado da sessão competitiva, token, pendências e cache offline. O esquema contém:

- `progress`: partidas concluídas, vitórias, segundos, abates, chefes derrotados e maior nível alcançado.
- `history`: resultados concluídos com ID, modo, classe, data, duração, abates, nível, chefes, sobrevivência e pontuação (nula na aventura; oficial no competitivo).
- `settings.audio`: volume e silêncio; migra as preferências existentes de `ruby-survivors.audio`, sem apagar a chave legada.
- `unlocks`: IDs persistentes das duas classes já disponíveis e espaço para futuros desbloqueios; `inventory`: lista inicialmente vazia de IDs e quantidades para uso futuro. Nenhuma regra nova de desbloqueio, equipamento ou progressão foi introduzida.

`matchFlow.ts` registra a aventura ao concluir e o competitivo somente após receber a pontuação oficial; um ID local aleatório diferencia aventuras, e o ID do servidor identifica resultados competitivos. Repetições do mesmo ID não duplicam o histórico nem os contadores. Abandono não gera resultado. A gravação relê o save antes de alterar uma seção e não participa do replay ou da API. `storage.ts` continua a interface de configurações de áudio para a UI. A aplicação inicializa o save e informa falhas de persistência sem impedir o jogo.

A leitura valida a versão, os campos, tipos, números, IDs e duplicatas. Dados inválidos permitem iniciar com valores seguros; antes de sobrescrevê-los, grava a cópia bruta em `ruby-survivors.player-save.invalid` (último save inválido). Se a cópia falhar, o original não é substituído. Versão superior à suportada é preservada e não aceita gravações. O mapa de migrações permite converter versões consecutivas e validar o resultado; v1 é a primeira versão do esquema unificado, com migração real do áudio legado. Falhas de quota ou bloqueio não interrompem o gameplay. O histórico não tem truncamento automático; o espaço disponível depende do navegador. Não há sincronização entre dispositivos, transações entre abas simultâneas, retomada de partida em andamento ou nova tela de histórico. O save local não é prova de pontuação oficial.

Validação: após `npm --prefix frontend run build`, executar `node test/player-save.mjs`, `node test/modules.mjs` e `node test/arena.mjs` dentro de `frontend`, além de `node frontend/test/offline-browser.mjs` e das suítes de regressão da seção 10 na raiz.

## 13. Combate manual - Marco 14.1

Regras v14. `dodge.ts` avança antes do movimento e do dano em cada tick de 60 Hz. A solicitação de esquiva usa o vetor de movimento ou, quando parado, a mira; trava a direção normalizada, limita o deslocamento à arena e protege de dano enquanto ativa. A recarga começa na ativação e não avança em pausa ou escolhas. Em `rules.json`, o mago usa 14 ticks de duração e 100 de recarga, o cavaleiro 12 e 90, ambos a 300 unidades/s. Ataques e especiais continuam disponíveis durante a esquiva. Esses valores são iniciais e configuráveis, ainda sem playtest de balanceamento.

O comando de replay `[tick,x,y,aim,firing,special,dodge?]` mantém seis colunas quando não há esquiva e acrescenta a sétima flag binária no tick da solicitação. `reproduce` valida a flag e refaz a simulação; `backend/matches.rb` também reproduz a direção e a recarga no trace independente em Ruby. A ausência da flag equivale a zero. Replays sem esquiva mantêm as assinaturas v13; recibos competitivos com versão explícita antiga não são aceitos pelo contrato v14. O save local v1 não muda.

`combat.ts` mantém origem física, alcance, cadência, dano, chance e multiplicador crítico anteriores. Registra o último disparo confirmado e contadores de impacto/crítico, sem consumir aleatoriedade extra. A camada visual usa ponta/empunhadura das armas, ângulo do disparo, recuo por arma, estocada, rastros de esquiva e feedback de impacto. O Canvas conserva o plano de colisão anterior; projeções gráficas em altura não alteram hitboxes. O tremor é opcional e a mira usa a última posição efetivamente desenhada. Shift e o botão de toque produzem pulsos únicos, com descarte em pausa. A nova esquiva altera a sobrevivência quando usada; nenhuma regra antiga de dano ou progressão foi rebalanceada.

Teste dedicado: `node backend/test/manual.cjs` após o build, incluindo a reprodução completa das duas classes. `backend/test/sessions.rb` compara a trajetória e o recibo com a implementação Ruby.

## 14. Sistema de habilidades - Marco 14.2

Regras v15. O `skills.ts` define os espaços de build, ranks e parâmetros a partir de `rules.json`. A arma principal continua manual e as evoluções dos níveis 10, 20 e 30 permanecem. As habilidades e relíquias são adquiridas nas escolhas de nível; os espaços ficam ocupados até o fim da partida. Não há substituição manual, equipamento persistente, novos controles ou especialização nesta etapa.

| Espaço | Escolhas e efeitos iniciais |
| --- | --- |
| Duas secundárias (três alternativas) | Crystal Orbit: comportamento anterior, até três cristais. Estilhaço Rúnico: alvo mais próximo até 110 px, intervalo de 84 ticks, 65% do dano base. Selo de Cinzas: pulso de 50 px, intervalo de 162 ticks, 50% do dano base. As duas novas habilidades têm três ranks, com dano e alcance crescentes; não usam a mira e não recarregam o especial. |
| Uma relíquia | Coração de Rubi: +8% da vida base por rank, arredondado, e cura equivalente; Sigilo de Ferro: +4 p.p. de redução por rank. Ambas até três ranks. |
| Um especial | Ruby Storm ou Crimson Whirlwind, conforme classe, equipado desde o início. Rito do Especial evolui do nível 1 ao 3, +20% de dano por evolução; conserva o custo de 25 de energia e acionamento manual. |

`progression.ts` reserva a primeira opção ordinária para uma habilidade elegível; as demais priorizam melhorias comuns e, quando esgotadas, habilidades restantes e recompensas cumulativas. A órbita usa seu rank original; os demais ranks vivem em `skillRanks`. Slots cheios bloqueiam aquisições incompatíveis, mas não a evolução de habilidades equipadas. Melhorias no limite não são sorteadas. Conversões de arma continuam disponíveis até o limite de seus ranks, usando o bônus convertido correto. Escolher uma melhoria não duplica benefícios nem reinicia timers; os ranks são preservados após evolução. A pausa exibe os quatro espaços, nível, efeito e estado vazio, além da arma principal. A ordem visual das secundárias é fixa por ID, não por momento de aquisição.

`combat.ts` executa as secundárias depois da arma, em ordem fixa, com temporizadores de simulação e desempate por ordem existente dos inimigos. Alvos ausentes não gastam recarga. O dano das novas habilidades usa o fluxo único de impacto, crítico, fúria e drops; o dano da órbita conserva o comportamento anterior. O desenho recebe efeitos confirmados e não escreve no mundo. O servidor reproduz a mesma lista de IDs autorizados, disponibilidade, ordem e RNG em Ruby, além do replay oficial TypeScript. O formato de comandos permanece, com as escolhas adicionais por ID. Recibos explicitamente v14 não são compatíveis com o contrato v15; o save v1 continua inalterado.

Os fixtures históricos v13 ficam intactos e pertencem às medições anteriores. A suíte ativa usa `backend/test/fixtures-v15.json`, reproduzível por `node backend/test/generate-fixtures-v15.cjs` após o build. O teste `node backend/test/skills.cjs` verifica slots, limites, recarga, dano, drops, efeitos, atributos e evolução para ambas as classes. Os benchmarks v13 devem ser executados nos respectivos commits históricos, não no motor v15.

## 15. Ressonância Rubi — Marco 14.3

Nas regras v16, cada acerto da arma principal aplica ou renova um losango rubi no inimigo por 150 ticks. Para este marco, a marca acompanha o alvo e uma secundária a consome, conforme o pedido de reações elementais. O traço A–B do GDD continua como proposta. Cada elemento tem recarga independente de 24 ticks. Se estiver em recarga, preserva a marca. Se dois elementos coincidirem, vale a ordem de resolução da simulação (órbita, estilhaço, selo). Especiais e reações não marcam.

- Selo de Cinzas produz fogo. Até quatro explosões de raio 46, com seis ticks entre elas. Cada uma reserva a marca viva mais próxima em até 70 px, com desempate por ordem de surgimento, antes do dano da explosão. O próximo centro fica fixo. Cada alvo sofre dano uma única vez por cadeia.
- Estilhaço Rúnico produz gelo. Oito raios até 96 px, com largura de colisão de 4 px mais o raio do alvo. Um alvo atingido por múltiplos raios recebe um único acerto.
- Crystal Orbit produz uma onda física de raio 65 e desloca inimigos comuns em até 22 px, respeitando os limites da arena. Elites e chefes recebem dano sem deslocamento.

As reações usam respectivamente 70%, 95% e 60% do dano base da classe com Ruby Power e Fúria, sem crítico extra nem carga de especial. O fluxo de abates, drops e cura é compartilhado. Só a rotina de fogo agenda uma continuação, sem recursão. O agendamento usa o tempo da simulação e independe dos efeitos descartáveis do Canvas. Parâmetros em rules.json, lógica em resonance.ts e desenho em resonanceArt.ts. A pausa e as cartas explicam as combinações.

O contrato competitivo v16 requer cliente e servidor compatíveis. As escolhas e comandos conservam o formato. Fixtures v15 permanecem históricos. Após o build, use node backend/test/resonance.cjs e node backend/test/determinism.cjs. Para regenerar os cenários v16, use node backend/test/generate-fixtures-v16.cjs.

## 16. Equipamentos persistentes - Marco 15.1

O catálogo em [equipment.ts](frontend/src/game/equipment.ts) contém IDs estáveis, raridades, compatibilidade, atributos aditivos e efeitos especiais nomeados. O save v2 acrescenta `equipment.mage` e `equipment.knight`, cada um com arma, armadura, botas, dois anéis, amuleto e relíquia permanente. Carregamentos são independentes por classe e compartilham a propriedade das peças, pois apenas um herói é usado por partida. Não é possível usar o mesmo ID em dois espaços do mesmo carregamento; o espaço, posse e classe são verificados ao ler e gravar. IDs de itens futuros no inventário são preservados, mas não são equipáveis sem definição no catálogo.

A migração v1→v2 preserva progresso, desbloqueios, configurações, histórico e inventário existente, complementando apenas os IDs ausentes do arsenal inicial. Novos saves recebem as mesmas oito peças, inicialmente desequipadas. O menu Equipamentos permite selecionar e remover peças antes de jogar. Não há drop de equipamentos, compra, venda, crafting ou desbloqueio por partida nesta etapa. O tratamento de corrupção e versões futuras permanece o do Marco 12.2.

| Peça | Raridade | Efeito |
| --- | --- | --- |
| Cajado do Veio Morto | Comum | Mago, +8% de dano da arma manual |
| Lâmina do Juramento Partido | Incomum | Cavaleiro, +10% de dano da arma manual |
| Couraça de Ardósia | Incomum | +10 PV máximos e +4 p.p. de redução de dano |
| Botas do Passo Velado | Rara | +8% de velocidade de movimento |
| Aro da Brasa | Comum | +6% de dano da arma manual |
| Anel do Olho Pálido | Rara | +4 p.p. de chance crítica |
| Sino do Limiar | Épica | +12% de cadência manual, -4% de velocidade |
| Âncora da Fenda Rubra | Lendária | Uma esquiva bem-sucedida marca os três alvos mais próximos até 80 px, com desempate por ordem de surgimento. Recarga adicional de 30 ticks; não causa dano direto. |

Somar atributos do equipamento e aplicar o resultado aos atributos derivados da partida. Dano e cadência modificam as armas manuais existentes, sem trocar seus ataques, sprites, classes ou evoluções; velocidade modifica apenas o movimento normal. Crítico aplica-se aos acertos elegíveis, não às reações. A armadura soma às melhorias de nível e à relíquia de habilidade. A relíquia permanente é independente da relíquia adquirida durante a partida. O eco da esquiva usa `prime` uma vez por ativação bem-sucedida; não cria explosões por si só e respeita as recargas/limites das reações.

`beginSession` tira uma cópia somente na aventura. `createMatch` valida e congela seus slots e bônus, sem acesso a armazenamento ou RNG adicional. O replay local pode receber esse mesmo carregamento explicitamente; o worker competitivo nunca o recebe e o protocolo, rules.json v16, Ruby e os fixtures oficiais permanecem inalterados. O carregamento não muda durante a partida; a pausa informa peças e atributos efetivos. Não existe sincronização remota nem salvamento de uma partida em andamento.

Os oito ícones originais são desenhados em Canvas a partir de matrizes 14 × 14 com margem transparente, formando 16 × 16 px; a UI mostra nome e raridade em texto, assim como a cor. Ver [EquipmentIcon.tsx](frontend/src/components/EquipmentIcon.tsx). Referências visuais não foram copiadas.

Após o build, executar `node backend/test/equipment.cjs`, `node backend/test/determinism.cjs`, `node frontend/test/offline-browser.mjs` (raiz), e `node test/player-save.mjs`, `node test/modules.mjs`, `node test/arena.mjs` (pasta frontend). As demais suítes v16 continuam válidas.

## 17. Loot e inventário - Marco 15.2

`equipmentLoot.ts` mantém uma instância apenas em aventuras, criada com uma derivação independente da semente. Cada inimigo comum não chefe tem 2% de chance de deixar uma peça no chão. A raridade é sorteada com pesos comum/incomum/rara/épica/lendária de 55/25/15/4/1; depois seleciona um ID da classe ou universal, uniformemente. Elites sempre entregam uma peça diretamente aos espólios, com pesos 0/0/70/25/5; não dependem do espaço no chão. Chefes, cura, cristais, XP e energia mantêm o comportamento anterior. Parâmetros iniciais centralizados em `equipmentLootRules`. Limite de 32 peças no chão (novas peças comuns descartadas enquanto cheio), duração de 45 s e coleta por proximidade de 22 px. Cada peça é removida uma vez e quantidades de IDs iguais são agregadas. Nenhum novo efeito altera o combate na partida corrente.

Seis peças exclusivas de loot compõem o catálogo de 14: Cetro da Vigília (mago, rara), Fio do Túmulo (cavaleiro, rara), Manto da Casca Oca (comum), Botas da Cinza Fria (incomum), Anel do Granizo Rubro (épica) e Pingente da Última Hora (rara). Os oito itens do 15.1 continuam no arsenal inicial, podendo também cair. Duplicatas aumentam a quantidade, sem acumular o mesmo ID em dois espaços. Sem venda, forja ou aleatoriedade de atributos.

O save v3 migra v2 preservando o arsenal e os demais campos; v1 migra sequencialmente. A versão foi elevada porque versões anteriores não reconhecem os novos IDs equipados. Ao concluir uma aventura, inclusive na derrota, `recordMatch` agrega itens coletados e histórico na mesma gravação, usando o ID de partida para impedir duplicações. O recibo opcional `history[].loot` valida IDs, quantidade, unicidade e total não superior aos abates. Itens não coletados e abandono são excluídos. Se a gravação falhar, o resultado oferece nova tentativa com o mesmo ID; fechar/recarregar antes da gravação bem-sucedida pode perder o espólio pendente. Nenhuma retomada de partida em andamento foi adicionada.

A mochila permite ver todas as categorias ou a categoria do espaço, filtrar raridade, ordenar raridade decrescente/nome e comparar atributos da peça atual com a candidata, inclusive perdas, efeitos especiais e classe incompatível. Tab/Enter/Espaço e setas nos grupos de botões permitem navegar e equipar; Escape volta ao menu, exceto enquanto o filtro está em foco. A pausa mostra espólios ainda não persistidos; o resultado confirma salvamento e abre o arsenal. Ícones de chão e interface compartilham `equipmentArt.ts`. O HUD mostra contagem coletada.

O competitivo ignora loot e continua com rules.json v16 e fixtures anteriores. `reproduce` pode ativar o loot explicitamente no replay offline; o worker oficial não fornece esse argumento. `node backend/test/equipment-loot.cjs` cobre sorteio, coleta, elites, limites, comparações, determinismo e independência do gameplay. Os testes de save, módulos e navegador verificam a recuperação e o arsenal.

## 18. Classes existentes - Marco 16.1

Na aventura, o nível 5 oferece três especializações da classe em ordem fixa, sem sorteio. A escolha ocupa esse nível e é imutável até o fim da partida; as evoluções de arma dos níveis 10, 20 e 30 são preservadas. O competitivo permanece com classes, regras, fixtures e validação Ruby v16 originais. Não há progressão persistente de especializações nem alteração do save v3.

`specializations.ts` centraliza modificadores iniciais, nomes, ícones e acentos. Dano/cadência/alcance e preparação multiplicam estatísticas derivadas das armas, após os equipamentos. Vida e armadura somam aos bônus existentes; mobilidade modifica movimento normal e esquiva separadamente. A interface usa os mesmos atributos do motor.

| Especialização | Contrapartidas e especial |
| --- | --- |
| Piroclasta | +12% dano manual; reações de fogo +25% dano e +15% raio. Tempestade elemental de fogo, −10% alcance. |
| Tecelão de Geada | +15% alcance manual; raio de estilhaçamento +25%. Tempestade de gelo +15% alcance e −15% dano. |
| Lapidário Arcano | +20% cadência, +10% alcance, −10% dano manual; especial +15% dano. |
| Guardião da Vigília | +20 PV, +8 p.p. armadura, −10% dano manual; especial garante ao menos uma proteção, sem acumular por uso. |
| Quebra-Muralhas | +25% dano, +15% alcance, −20% cadência, +20% preparação; especial +20% dano. |
| Passo Carmesim | +15% movimento, +20% velocidade da esquiva, −20 ticks de recarga, −10% dano manual; intervalo entre pulsos do especial ×0,7. |

Os especiais de fogo/gelo consomem marcas por meio da reação já existente, sem novos ciclos, carga ou alteração dos limites. A Tempestade guarda sua especialização no lançamento; o Redemoinho captura dano e intervalo ao ativar. O replay mantém as escolhas em `choices`; simular aventura atual exige `reproduce(seed, replay, classe, undefined, loadout, true, true)` (loot e especializações são flags independentes para compatibilidade histórica). O ranking não habilita nenhuma delas. Escolhas, pausa e resultado revelam a especialização, sem alterar a persistência.

Os sprites das duas classes foram redesenhados mantendo os 24 quadros, a âncora dos pés e a grade do atlas, sem modificar as oito outras linhas. Os selos e acentos de especial são desenhados no Canvas, separados da simulação. Executar `node backend/test/specializations.cjs` após o build; verifica seis especializações, 18 combinações de arma, reações, atributos, esquivas e seis aventuras completas reproduzíveis.

## 19. Arqueiro - Marco 16.2

Verdant Archer é exclusivo da aventura. `archerRules.ts` mantém os parâmetros fora do rules.json v16 compartilhado com Ruby. O menu, serviços, validação de recibos e motor rejeitam arqueiro no competitivo, preservando o protocolo e replays originais. O save v4 migra v1–v3 e acrescenta carregamento independente de sete espaços e desbloqueio inicial; conserva os itens, preferências, progresso e histórico anteriores. O Arco da Folha Oca é uma peça rara exclusiva de loot (+6 p.p. crítico, +10% dano manual); catálogo total de 15 itens, sem trocar os itens iniciais anteriores.

Arco do Véu: 90 PV, 26 dano, 265 px de alcance, intervalo 0,68 s, preparação de 0,16 s e projétil de 440 px/s. Bônus crítico de 12 p.p. (17% inicial); cada flecha atinge dois inimigos distintos, mais um por rank de Ponta Perfurante, com a mesma rotina de colisão contínua, marca rubi e energia. Não há opções de projéteis múltiplos ou arco de espada. A mira fica travada na preparação; efeitos da esquiva e secundárias usam os sistemas existentes. As evoluções 10/20/30 aplicam os caminhos Força, Alcance ou Cadência ao mesmo arco.

Salva do Eclipse usa a reserva e recarga do especial existente. Sete flechas em leque de 48°, velocidade 480 px/s, alcance 350 px e dano base 68 com resistência de elite/chefe. Os projéteis compartilham um conjunto de alvos para evitar dano duplicado, sem recarregar o próprio especial. O motor mantém o limite de 48 projéteis, reservando sete para o especial do arqueiro. O renderer desenha trajetória e efeitos sem consumir RNG.

| Especialização | Contrapartida |
| --- | --- |
| Olho de Âmbar | +12 p.p. crítico, +10% alcance, −10% cadência; especial +20% dano e leque ×0,75. |
| Fende-Véu | +2 perfurações, −10% dano manual; especial +20% alcance. |
| Batedor do Ocaso | +18% cadência, +10% movimento, −15 ticks recarga de esquiva, −10% dano manual; leque ×1,25. |

O atlas original ganha uma linha de 12 quadros (1152 × 1056); pés na âncora original e empunhadura separada. `node backend/test/archer.cjs` testa acertos e erros, crítico, limites de perfuração, salva, reação, evoluções, equipamento e isolamento; `node backend/test/specializations.cjs` reproduz uma aventura natural por especialização, incluindo as três novas.

## 20. Necromante — Marco 16.3

Aventura exclusiva: Cetro do Ossário manual (85 PV, 23 dano, alcance 225 px, período 0,78 s). Acertos manuais despertam uma sentinela por 1,8 s, até quatro, duração 14 s. Alcance de perseguição 240 px, retarget 0,25 s, velocidade 128 px/s, golpe a 25 px por 0,85 s e 42% do dano de arma equipado antes do modificador manual. Criaturas etéreas, sem colisão ou conversão de inimigos, não geram invocações adicionais. Ataques físicos ativam Ressonância Rubi e lentidão de 28% por 0,75 s, não acumulável; elites e chefes imunes. Especial Cortejo do Abismo comanda a região da mira a 105 px por 4 s, preenche/renova invocações sem resetar ataques e causa 52 dano em até 12 alvos, raio 112 px, sem recarregar energia pelo dano direto. Especializações nível 5: Guardião do Ossário (6 criaturas, −15% dano delas e −10% manual), Ceifador de Almas (+40% dano das criaturas, +15% manual/especial, −15% cadência), Carcereiro do Véu (1,5 s lentidão, +20% raio especial, −10% manual). Evoluções 10/20/30. Save v5 migra v4; arsenal independente, Vara do Limiar Cinzento rara de loot. Regras competitivas v16 preservadas.

Parâmetros: necromancerRules.ts e necromancy.ts. Arte: 24 quadros originais, atlas 1152 × 1248 e pixels anteriores preservados. Teste: node backend/test/necromancer.cjs (após build:replay), Node v24.18.0/Windows, Ryzen 5 7520U; hordas estacionárias sintéticas, 600 ticks, sem renderer. Tempos totais (ms), controle sem invocações vs média de duas execuções com seis: 100 inimigos 49,14/54,14; 300 216,13/224,11; 500 456,24/449,51. Estados repetidos idênticos. Variação temporal não comprova ganho em 500; sem medição de FPS ou memória. Três aventuras naturais reproduzidas (70.053 ticks), competitivo v16 41.865 ticks preservados.

## 21. Sistema de mapas — Marco 17.1

`frontend/src/game/maps.ts` centraliza o registro e o contrato dos mapas: dimensões, grade de tiles, tileset (chão/paredes, cores e colisão), regiões retangulares com vizinhança recíproca, obstáculos alinhados à grade, POIs, ponto inicial, limites de movimentação e câmera, ondas e chefes. A compilação valida tiles, sobreposição, cobertura, passagens abertas, conectividade de regiões, posições, limites e IDs de inimigos; gera a grade e congela uma cópia independente das regras fonte. Para adicionar um mapa, cadastrar os dados e o identificador, sem duplicar o motor ou o renderer.

- `classic`: Cripta Rubra original, 1536 × 736, terreno antigo e mesmas regras v16; sem obstáculos novos. Continua sendo o mapa padrão e o único permitido no competitivo.
- `ruinedCloister`: Claustro das Cinzas, protótipo 1792 × 896, tiles de 32 px, Pátio das Cinzas, Galeria do Limiar e Jardim Sepulcral. Duas passagens por divisão, pilares sólidos, três símbolos de referência (altar, estátua e portal). Sem interação, recompensa ou teleporte neste marco. Usa ondas e chefes existentes, com morcegos já no primeiro pool; suporta multiplicadores de PV, velocidade e dano de contato/cultista, não altera dano fixo de áreas do Golem.
- `mapCollision.ts`: varredura de retângulos expandidos pelo raio (pegada quadrada conservadora) para deslizar ao longo de paredes, incluindo esquiva e empurrões. Inimigos compartilham campos de distância por raio, recalculados por célula de destino, com caminho direto quando livre. Spawn evita obstáculos, separação respeita paredes, projéteis são bloqueados e golpes manuais direcionais verificam linha livre. Efeitos de área, rocha lançada e sentinelas etéreas mantêm sua natureza mágica; não são bloqueados por paredes em geral. Não há mudança de IA ou de colisões no clássico.
- `mapArt.ts` desenha o tileset procedural original em Canvas 2D com variações determinísticas e cache de terreno por mapa; o fundo clássico continua usando paintArena. A câmera, a mira e os limites usam a mesma configuração selecionada.
- Aventura permite selecionar mapa no menu e repetir nele. O ID opcional é preservado na sessão, replay e histórico (save v5 compatível). Sessões e recibos competitivos não admitem mapa alternativo nem mudam o protocolo; replays antigos sem ID usam o clássico.

Validação: `npm --prefix frontend run build`, `node backend/test/maps.cjs`, `node backend/test/determinism.cjs`, `cd frontend; node test/arena.mjs`. Testes de passagem, esquiva, projéteis, câmera, roteamento de diferentes raios, spawn e horda sintética de 96 inimigos por 600 ticks, além de replay natural de 1.737 ticks no Claustro; revisão independente de 400 rotas com raios 9/24 sem falhas. Assinaturas competitivas v16 de 41.865 ticks preservadas com/sem renderer. O mapa adicional é prova de conceito estrutural, não um cenário artístico final.
