# Marco 13.1 — Simulação v13

O [baseline do 11.2](README.md) permanece intacto. Os resultados desta execução ficam em [simulation-13.1.json](simulation-13.1.json). Comparação local em Node, sem desenho, FPS, rede ou medição de capacidade de servidor.

## Reprodução

Na raiz, com as dependências do frontend instaladas, execute `npm --prefix frontend run build` e `node benchmarks/simulation.mjs 3d86de6`. Em um clone da commercial-recovered use `850c709` no lugar de `3d86de6`. As duas referências do 12.1 têm a mesma árvore. O benchmark precisa do histórico Git. O 12.2 não alterou os três módulos comparados.

O script compila em memória as versões originais de match, survival e collisions e compara com o build atual. Usa o mesmo restante do motor, com as mesmas regras v13. Para repetir a sonda original de separação, execute `node benchmarks/engine.mjs`. Não sobrescreva os JSON do 11.2.

- Cenas originais com comandos, escolhas, janelas e estados finais do 11.2. Uma passagem de aquecimento por versão. Três rodadas de 300 ticks por janela, alternando a ordem das versões. A tabela usa a mediana dos três p95 de avanço em milissegundos por tick. O JSON inclui média, p50, p95, p99 e máximo por rodada.
- Estresse progressivo com 100, 300 e 500 inimigos. Cavaleiro imóvel, sem disparos, imune durante os cinco segundos, sem novas ondas, semente 2. Ciclo de slime, guardião, morcego e elite. Posições iniciais em retângulo de 1.400 × 640 ou grupo de 70 × 70 centrado no jogador. A IA continua perseguindo o jogador. Buffers dimensionados igualmente antes do cronômetro. A comparação separada verifica todos os inimigos e o resumo do estado em cada tick. Os cenários sintéticos isolam o custo de movimentação e contato. Não representam uma partida normal.
- O jogo mantém o teto de 96 inimigos. As contagens teóricas de pares nos testes são 4.950, 44.850 e 124.750 por tick. O algoritmo continua quadrático. As medições dependem de JIT, carga e frequência da CPU. Não há controle de temperatura ou energia.

## Escolhas técnicas

A primeira experiência com hash espacial usou máscaras de bits por eixo, busca em ordem de índice e atualização dos vizinhos após deslocamentos. Em uma rodada exploratória com 500 inimigos concentrados, a mediana dos p95 passou de 1,8336 para 2,5269 ms. A grade também regrediu nas cenas de horda e Golem. O protótipo foi descartado. Esse ensaio exploratório foi separado da comparação final.

O caminho final compara a distância ao quadrado diretamente e calcula a raiz apenas no contato. Retirar os dois desvios por eixo aumenta a contagem de distâncias avaliadas na sonda do 11.2. A ordem dos pares, as fórmulas de empurrão e as âncoras permanecem iguais. O contato com o jogador reutiliza o raio lido naquele tick. Limites da arena são compartilhados e a câmera de spawn só é calculada quando necessária.

Os buffers tipados já são reutilizados por partida e crescem apenas se o tamanho exceder sua capacidade. Não foi introduzido pool de entidades. Projéteis perfurantes identificam inimigos por referência em WeakSet, e reciclar esses objetos durante a partida poderia suprimir acertos legítimos. Não há medição isolada de economia de memória atribuível a essas mudanças.


## Resultados em 28/12/2026

| Cenário | Antes (ms) | Depois (ms) | Variação do p95 |
|---|---:|---:|---:|
| abertura | 0.0068 | 0.0043 | -36.8% |
| mago | 0.0056 | 0.0058 | 3.6% |
| horda | 0.0739 | 0.056 | -24.2% |
| golem | 0.0858 | 0.0732 | -14.7% |
| 100 | 0.0799 | 0.073 | -8.6% |
| 300 | 0.351 | 0.3049 | -13.1% |
| 500 | 1.2063 | 0.7768 | -35.6% |
| 100-dense | 0.1413 | 0.0762 | -46.1% |
| 300-dense | 1.0158 | 0.4398 | -56.7% |
| 500-dense | 1.6396 | 0.9204 | -43.9% |

O sufixo -dense indica o grupo concentrado. A cena do mago variou +0,0002 ms no teste pareado. As quatro cenas tiveram os mesmos estados finais e os 1.800 ticks de estresse tiveram os mesmos inimigos e resumos nas duas versões.

Em uma execução independente de engine.mjs antes e depois, a mediana dos p95 de separação passou de 0,0338 para 0,0249 ms na horda e de 0,0407 para 0,0301 ms no Golem. As distribuições resumidas de sobreposições coincidiram nas quatro cenas. O avanço completo nessa execução variou de 0,0050 para 0,0069 ms na abertura, 0,0053 para 0,0117 ms no mago, 0,0666 para 0,0523 ms na horda e 0,0750 para 0,0806 ms no Golem. O p95 histórico do Golem no 11.2 foi 0,0574 ms. A variação impede concluir ganho geral em todas as cenas. O resultado mais consistente foi a redução do tempo de separação nas hordas.
