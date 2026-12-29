# Ruby Survivors · Baseline técnico v13

**Marco 11.2 · 26/12/2026 · commercial · código do jogo em 499c773**

Referência local para comparar alterações futuras. Nenhuma otimização foi aplicada. As medições distinguem o avanço do mundo, a emissão de comandos Canvas, o intervalo entre quadros e a espera por validação no servidor.

**Nota do Marco 14.2:** estes números e `backend/test/fixtures.json` continuam sendo referências históricas v13. Para reproduzi-los, use a revisão indicada neste relatório e seu build; as regras v15 possuem escolhas e fixtures distintos e não podem ser comparadas como se fossem a mesma carga.

**Leitura principal.** A cena do Golem sustentou 96 inimigos. Nela, o p95 de simulação foi 0,0574 ms por tick e o p95 de desenho foi 1,48 ms por quadro. Na segunda rodada, a cadência caiu para 43,73 FPS. Também houve variação na abertura. Estes dados não isolam a causa das quedas. Com 50 finalizações simultâneas, todas foram aceitas e o p95 até o recibo foi 35,10 s.

## Ambiente e amostras

| Item | Condição registrada |
| --- | --- |
| Máquina | Windows 11 Home Single Language 10.0.26300, x64, AMD Ryzen 5 7520U com Radeon Graphics, 8 processadores lógicos, 7.455,62 MiB de RAM reportados pelo SO |
| Motor e ferramentas | Node 24.18.0, V8 13.6.233.17-node.50, Vite 7.3.8, Ruby 3.4.13, Bundler 2.6.9. Dependências locais já instaladas |
| Navegador | Edge 159.0.4402.78 headless, perfil novo por rodada, janela solicitada 1366 × 820, viewport obtido 1340 × 727, DPR 1, isolamento entre origens ativo |
| Tela | Canvas 2D interno 738 × 303, CSS 1107 × 454,5, escala 1,5. Sem HUD React, áudio, entrada humana ou tremor |
| Execução | Carga, motor e Canvas em etapas separadas. Sem controle de energia, temperatura, aplicações concorrentes ou frequência de CPU. Aceleração GPU não verificada |

Cenários em [scenes.mjs](scenes.mjs). Cada trecho avança desde o início do replay em [fixtures.json](../backend/test/fixtures.json), com os comandos e escolhas originais. O passo fixo é de 60 Hz. Os limites de tick são inclusivos.

| Cena | Classe | Semente | Segundos | Ticks medidos |
| --- | --- | ---: | ---: | ---: |
| Abertura | Cavaleiro | 2 | 30–35 | 1.801–2.100 |
| Mago | Mago | 12345 | 65–70 | 3.901–4.200 |
| Horda | Cavaleiro | 2 | 400–405 | 24.001–24.300 |
| Golem | Cavaleiro | 2 | 445–450 | 26.701–27.000 |

**Agregação.** Três rodadas de 300 ticks ou quadros por cena. Cada percentil usa o valor de ordem ⌈p × N⌉ da rodada. As tabelas mostram a mediana dos três percentis correspondentes, sem misturar as distribuições. P95 é o valor até o qual chegaram 95% das amostras. Picos e contagens têm tratamento indicado à parte. Não somar percentis de execuções distintas.

## 1. Simulação e colisões

Tempos em **microssegundos** por tick. Cada célula traz p50 / p95 / p99. Os JSON armazenam milissegundos.

| Cena | Avanço completo | Separação entre inimigos | Pares por tick¹ | Testes de distância¹ | Sobreposições¹ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Abertura | 3,1 / 6,7 / 17,2 | 0,5 / 0,6 / 0,6 | 5,96 | 0 | 0 |
| Mago | 2,6 / 3,5 / 6,2 | 0,5 / 0,7 / 0,8 | 26,57 | 0,39 | 0 |
| Horda | 42,2 / 49,4 / 76,4 | 17,2 / 25,2 / 33,6 | 4.005 | 326,93 | 113,82 |
| Golem | 42,1 / 57,4 / 70,5 | 27,8 / 41,7 / 66,1 | 4.560 | 374,93 | 144,41 |

¹ Médias em uma reprodução determinística separada. Pares = n × (n − 1) / 2 antes do descarte por eixo. Testes de distância contam os pares que passaram por ambos os eixos. Sobreposições contam os contatos geométricos processados. Essa medição isola a separação inimigo–inimigo. Colisões de projéteis e do herói entram apenas no avanço completo.

[engine.mjs](engine.mjs) executa o CommonJS produzido pelo build. Cada etapa aquece com uma passagem pelos dois replays completos. A primeira cronometra somente `advance`, com comandos e escolhas fora do relógio. A segunda mede `separateEnemies` em cópia instrumentada em memória. A terceira coleta contadores sem usá-los para calcular tempos. Leituras de relógio e ruído do sistema pesam especialmente nas durações abaixo de 1 µs.

O teste existente `balance.cjs` também passou. Registrou média de 0,101 ms por tick com pico de 96 inimigos e 254 coletáveis, semente 42, últimos 1.800 ticks e imunidade renovada. É uma carga sintética diferente dos replays acima.

## 2. Entidades e memória

| Cena | Inimigos, média / pico | Centros na câmera, média | Projéteis, pico | Coletáveis, pico | Efeitos, pico | Total simultâneo, pico |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Abertura | 3,92 / 5 | 2,70 | 0 | 1 | 3 | 6 |
| Mago | 7,77 / 9 | 3,99 | 1 | 16 | 1 | 26 |
| Horda | 90 / 90 | 53,49 | 4 | 5 | 3 | 100 |
| Golem | 96 / 96 | 63,21 | 11 | 5 | 3 | 113 |

Contagem após o tick. O total reúne o herói, inimigos, projéteis de ambos os lados, rocha em voo e coletáveis. Efeitos visuais são contados à parte. Os picos das colunas podem ocorrer em ticks distintos. Centros na câmera usam o retângulo lógico sem a margem dos sprites. O centro do Golem esteve dentro desse retângulo durante todos os 300 ticks da cena.

- **Node.** 1.700 amostras do processo de benchmark, uma a cada 60 ticks dos dois replays completos por rodada, mais início e fim. Memória residente (RSS) inicial / final / pico de 49,06 / 55,06 / 59,36 MiB. Heap JS usado de 8,17 / 11,73 / 13,68 MiB. Inclui o executor e os dados dos testes.
- **Coletor do Node.** 133 eventos observados via PerformanceObserver durante a etapa de simulação. Duração p50 de 0,3222 ms, p95 de 0,7929 ms, p99 de 1,2407 ms e máxima de 1,8188 ms. A duração do evento não identifica quanto tempo a aplicação inteira ficou parada.
- **Edge.** Pico amostrado do heap JS pela API específica do Chromium, no início e a cada 60 quadros. Abertura 2,46 MiB, Mago 2,76 MiB, Horda 4,79 MiB e Golem 5,80 MiB. A ordem das cenas é fixa dentro do perfil e pode haver memória retida da cena anterior. Não inclui toda a memória do navegador ou da GPU. Estes ensaios curtos não diagnosticam vazamentos.

## 3. Canvas e cadência

| Cena | FPS nas três rodadas | FPS mediano | Desenho em ms, p50 / p95 / p99 | Intervalo em ms, p50 / p95 / p99 | Acima de 16,7 / 100 ms¹ |
| --- | --- | ---: | ---: | ---: | ---: |
| Abertura | 59,40 / 60,00 / 42,84 | 59,40 | 0,340 / 0,500 / 0,600 | 16,665 / 17,080 / 17,475 | 504 / 0 |
| Mago | 59,99 / 60,00 / 48,52 | 59,99 | 0,380 / 0,565 / 0,675 | 16,670 / 17,115 / 17,480 | 416 / 2 |
| Horda | 60,00 / 56,62 / 59,99 | 59,99 | 0,770 / 1,165 / 1,315 | 16,670 / 17,250 / 17,705 | 377 / 1 |
| Golem | 60,00 / 43,73 / 59,99 | 59,99 | 0,855 / 1,480 / 2,075 | 16,670 / 17,200 / 17,445 | 510 / 0 |

¹ Contagens acumuladas em 900 intervalos por cena. O limite de 16,7 ms é próximo do período nominal de 60 Hz. Pequenas oscilações também o ultrapassam. O maior intervalo registrado foi 171,37 ms no Mago.

[browser.mjs](browser.mjs) empacota em memória uma entrada isolada pelo Vite. Expõe as funções reais de atualização e desenho da arena antes da instalação do agendador normal. [canvas.mjs](canvas.mjs) carrega os atlas do projeto, avança até o trecho e aquece o desenho por 60 quadros. A cada requestAnimationFrame executa exatamente um tick e um desenho com interpolação 1. O FPS de cada rodada é 300 dividido pela soma dos intervalos em segundos.

O tempo de desenho mede a chamada JavaScript de renderização e emissão dos comandos Canvas. O intervalo entre callbacks inclui espera do navegador. Não há medição de conclusão da GPU, apresentação em monitor físico ou recuperação de ticks do laço normal. A referência vale para esta arena controlada no Edge headless. O Chrome falhou na inicialização. Uma primeira execução longa do Edge terminou antes da coleta completa. Só entram os três perfis completos, um por rodada. Celular físico e interface completa permanecem sem medição.

## 4. Validação de partidas

Teste existente [load.cjs](../backend/test/load.cjs) em loopback, com Puma, Ruby e worker Node. Cada lote inicia servidor próprio, abre o menu, cria sessões com a semente 2 e envia simultaneamente o replay de 480 s. O suporte de teste adianta o relógio das sessões. Um envio repetido verifica a idempotência. Cada tamanho teve **um lote**, com percentis entre requisições desse lote.

| Lote | HTTP 200 | Envio p95, ms | Validação p50, ms | Trace Ruby p50, ms | Recibo p95, s | Pico Ruby / Node, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 10 | 150,1 | 646,4 | 31,4 | 8,25 | 56,1 / 67,5 |
| 30 | 30 | 266,2 | 629,2 | 24,1 | 19,63 | 58,0 / 85,2 |
| 50 | 50 | 326,9 | 700,2 | 29,9 | 35,10 | 61,7 / 121,3 |

A validação inclui o trace. O recibo inclui fila e consultas até a confirmação. Os picos de memória dos processos são amostras do sistema operacional. Não extrapolar estes resultados para Render ou para jogadores conectados durante uma partida.

## 5. Reprodução

Usar o mesmo computador, versões, arquivos de dependências e Edge. Executar em sequência na raiz do repositório, com Node, dependências do frontend e gems instaladas. Os comandos abaixo gravam novos dados em `work` e preservam os arquivos de referência.

```powershell
$ErrorActionPreference = 'Stop'
$env:BUNDLE_FROZEN = 'true'
npm.cmd --prefix frontend run build
if ($LASTEXITCODE) { throw 'build' }
New-Item -ItemType Directory -Force work/medicao | Out-Null
Push-Location backend
try {
  bundle check
  if ($LASTEXITCODE) { throw 'bundle' }
  foreach ($suite in 'replay','classes','combat','weapons','progression','drops','specials','golem','balance') {
    node "test/$suite.cjs"
    if ($LASTEXITCODE) { throw $suite }
  }
  bundle exec ruby test/sessions.rb
  if ($LASTEXITCODE) { throw 'sessions' }
  bundle exec ruby test/rankings.rb
  if ($LASTEXITCODE) { throw 'rankings' }
  $rows = node test/load.cjs
  if ($LASTEXITCODE) { throw 'load' }
  $rows | ForEach-Object { $_ | ConvertFrom-Json } | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 ../work/medicao/load-v13.json
} finally { Pop-Location }
node benchmarks/engine.mjs | Set-Content -Encoding utf8 work/medicao/engine-v13.json
if ($LASTEXITCODE) { throw 'engine' }
$env:BROWSER_BIN = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node benchmarks/browser.mjs | Set-Content -Encoding utf8 work/medicao/canvas-v13.json
if ($LASTEXITCODE) { throw 'canvas' }
node benchmarks/report.mjs work/medicao
```

**Conferência.** `node benchmarks/report.mjs` lê [engine-v13.json](engine-v13.json), [canvas-v13.json](canvas-v13.json) e [load-v13.json](load-v13.json). Verifica rodadas, número de amostras, recibos e estado final de cada cena entre Node e Edge. Compara tick, vida, nível, abates, chefes, posição arredondada a seis casas, inimigos, presença do Golem e XP. As quatro cenas coincidiram nas três rodadas. Não é uma comparação completa de cada tick ou de cada pixel.

Registrar separadamente qualquer mudança de navegador, hardware, versão de regras, semente ou instrumento de medição. Antes de interpretar uma diferença pequena, repetir o conjunto sob as mesmas condições e verificar a dispersão entre rodadas.
