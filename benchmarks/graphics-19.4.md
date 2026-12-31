# Marco 19.4 - benchmark gráfico

Comparação pareada no Edge headless (Chromium 159, Windows), Canvas 2D de 738 × 303 ampliado a 1107 × 454,5 CSS. Estado visual sintético com 100, 300 ou 500 atores dentro da câmera; respectivamente 25/48/48 projéteis e 50/64/64 efeitos aliados, além de um aviso hostil. Dois ensaios em ordem direta e inversa por modo, 18 quadros de aquecimento e 72 quadros medidos por ensaio via requestAnimationFrame em tempo real. Sem avanço do motor ou do relógio de partida durante a medida: as poses e idades variam apenas para alimentar o renderer. Sem build ou outros testes concorrentes na rodada final.

| Atores | Modo | FPS médio | p95 desenho (ms), média dos ensaios | Pico JS observado (MiB) | JS retido pós-GC (MiB), média |
|---:|---|---:|---:|---:|---:|
| 100 | Antes (19.3) | 60,00 | 2,65 | 3,85 | 2,69 |
| 100 | Baixo | 59,99 | 1,75 | 3,72 | 2,72 |
| 100 | Médio | 60,00 | 1,85 | 3,70 | 2,74 |
| 100 | Alto | 59,99 | 1,80 | 3,54 | 2,73 |
| 300 | Antes (19.3) | 59,17 | 6,10 | 3,73 | 2,82 |
| 300 | Baixo | 60,02 | 2,55 | 3,64 | 2,85 |
| 300 | Médio | 59,99 | 3,15 | 3,76 | 2,85 |
| 300 | Alto | 60,01 | 3,15 | 3,42 | 2,85 |
| 500 | Antes (19.3) | 60,01 | 5,30 | 4,44 | 2,89 |
| 500 | Baixo | 59,98 | 3,95 | 4,42 | 2,92 |
| 500 | Médio | 60,00 | 4,20 | 4,54 | 2,92 |
| 500 | Alto | 60,00 | 3,85 | 4,56 | 2,92 |

A carga de 500 atores é deliberadamente maior que a horda normal (96). O FPS ficou próximo do limite de 60 Hz; não demonstra capacidade sustentada em outros computadores. O custo p95 mede a submissão de desenho no JS, não o tempo isolado de GPU. O heap é da página compartilhada entre modos, amostrado a cada seis quadros com informação de memória precisa; coleta explícita fora da janela medida. Não equivale à RAM total ou VRAM. O atlas adicional é fixo: 768 × 64 × 4 = 196.608 bytes (192 KiB de pixels RGBA); sem framebuffer extra ou pool crescente de partículas. Cache e custo de driver podem ter overhead não medido.
  
O renderizador antes do Marco 19.4 foi conservado temporariamente em work/graphics194/arenaRenderer.before.ts antes das edições. Para reproduzir os presets: `node benchmarks/graphics-19.4.mjs`; para incluir a comparação original, acrescente `--before work/graphics194/arenaRenderer.before.ts` (quando o snapshot local estiver disponível). O script salva o relatório bruto e as capturas locais em work/graphics194. Validou os limites de partículas, luzes, névoa e flashes e a ausência de mutação do estado nos três presets. O teste de arena separado conferiu a paridade competitiva com as intensidades alternadas a cada 60 ticks.

Capturas de Cripta, Floresta e Catacumbas com efeitos baixos/altos e de 100/500 atores no médio: áreas aliadas sob os personagens, ameaça circular nítida e herói legível em 100; 500 atores ainda geram sobreposição física extrema, fora da carga prevista. Pendente medir partida completa no navegador com UI, dispositivos móveis reais, GPU/VRAM e playtest humano.
