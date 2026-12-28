# Marco 13.2 — Canvas 2D e PixiJS/WebGL

**Decisão: manter Canvas 2D.** O cenário atual com Golem e 96 inimigos sustentou 59,99 FPS. A vantagem do PixiJS em emissão de comandos merece nova avaliação se a arte final tiver muitos efeitos simultâneos. Não há comparação completa da arena portada nem evidência suficiente para migrar.

## Medição de 28/12/2026

Windows, WebView2 Chromium 159 em janela de teste, AMD Radeon Graphics via ANGLE/D3D11 informado pelo WebGL. Canvas interno 738 × 303, CSS 1107 × 454,5. O modo headless encerrou na inicialização. Usei o modo interativo do servidor local em um controle WebView2 com perfil temporário e --enable-precise-memory-info.

[Arena atual](canvas-13.2.json), uma rodada registrada de 60 quadros de aquecimento e 300 medidos por cena do 11.2. Os quatro resumos finais coincidiram com canvas-v13.json. Inclui atualização e desenho no intervalo dos quadros, sem HUD React. Os p95 medem apenas o tempo de emissão do desenho.

| Cena | FPS | p95 ms | Pico amostrado do heap JS em MiB |
|---|---:|---:|---:|
| Abertura | 59,43 | 0,995 | 2,37 |
| Mago | 59,99 | 0,795 | 2,75 |
| Horda | 60,00 | 1,495 | 4,70 |
| Golem | 59,99 | 2,260 | 5,79 |

[Comparação sintética](render-13.2.json). Cada célula mostra Canvas / PixiJS. Duas rodadas por renderizador na ordem Canvas, Pixi, Pixi, Canvas. Cada rodada tem 30 quadros de aquecimento e 120 medidos. Média dos FPS e dos p95 individuais, máximo das amostras de heap. A mesma lista determinística alimenta ambos, com terreno pré-pintado, cinco tipos de atores em quatro quadros, uma sombra por ator e efeitos sobrepostos. Sem IA, colisões, HUD ou alterações no Game Core. A geração da lista entra no FPS, mas fica fora do tempo de desenho.

| Sprites / partículas / luzes | FPS | p95 de desenho em ms | Heap JS em MiB |
|---|---:|---:|---:|
| 100 / 0 / 0 | 59,51 / 59,47 | 1,68 / 1,69 | 4,83 / 4,89 |
| 300 / 0 / 0 | 60,00 / 60,00 | 2,73 / 1,77 | 4,66 / 6,44 |
| 500 / 0 / 0 | 60,00 / 60,00 | 3,73 / 1,97 | 5,15 / 5,30 |
| 500 / 1500 / 0 | 58,32 / 59,99 | 7,16 / 4,52 | 6,67 / 7,20 |
| 500 / 1500 / 8 | 57,61 / 60,00 | 7,94 / 3,87 | 7,08 / 6,96 |

A página mantém os dois renderizadores residentes. O heap compartilhado e a coleta de lixo impedem atribuir a memória a cada biblioteca. VRAM, memória total, custo real da GPU e desempenho móvel não medidos. A cadência observada próxima de 60 Hz limita a leitura de FPS. Rodadas curtas e variação de carga podem explicar o p95 menor do Pixi com luzes.

## Recursos verificados e limites

- **Iluminação dinâmica** — oito gradientes radiais móveis pré-renderizados em ambos. Iluminação por pixel e oclusão exigiriam trabalho adicional. WebGL permite um passe de shader para esse caso.
- **Sombras** — elipses transparentes sob os atores. Sombras projetadas por geometria não foram medidas.
- **Camadas** — terreno, sombras e atores intercalados, partículas e luzes. Ordem explícita no Canvas e filhos persistentes de um Container no Pixi. Sem paralaxe no ensaio.
- **Magia** — partículas móveis e halos. O teste não reproduz todos os ataques nem mede filtros de brilho.
- **Animação** — quadros extraídos do atlas crypt-actors.png. Canvas usa drawImage e Pixi reutiliza sprites e troca texturas com escala nearest. Não houve avaliação de paridade visual completa.

## Reprodução

Na raiz, com dependências do frontend instaladas, salve [PixiJS 7.4.2 MIT](https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.4.2/pixi.min.js) em work/pixi.min.js ou indique o caminho em PIXI_JS. A origem usada foi o [espelho CDNJS](https://github.com/cdnjs/cdnjs/blob/master/ajax/libs/pixi.js/7.4.2/pixi.min.js). O servidor verifica o identificador Git do arquivo. A biblioteca fica fora do pacote de produção.

Execute separadamente, abra a URL local impressa no terminal e mantenha a janela em primeiro plano até terminar. Cada comando envia o JSON para a saída padrão. Use arquivos de saída novos para preservar a referência.

```powershell
node benchmarks/browser.mjs --interactive > canvas-local.json
node benchmarks/browser.mjs --interactive --compare > render-local.json
```

Sem --interactive o runner usa Chromium headless e a configuração original do 11.2 para o Canvas. O protótipo exige WebGL. O jogo não importa nenhum dos módulos do benchmark.
