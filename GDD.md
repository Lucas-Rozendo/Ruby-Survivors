# Ruby Survivors

**Game Design Document · Marco 11.0 · 26/12/2026 · branch commercial**

Survival ARPG de fantasia sombria em pixel art para navegador. Prioridade para desktop, com controles de toque preservados. Uma edição para Steam é uma possibilidade futura.

**Promessa ao jogador** — Abra um corredor na horda com a própria mira. Cada golpe deixa uma lembrança na pedra. Onde você acertar o próximo golpe decide por onde o rubi vai romper.

| Estado | Como ler este documento |
| --- | --- |
| Atual | Presente na cópia de trabalho acadêmica até o Marco 10.4, regras v13. Inclui alterações locais ainda sem commit. |
| Planejado | Proposta de design para a primeira demo. Nomes, números e critérios orientam protótipos sujeitos a aprovação e teste. |
| Futuro | Hipótese fora da demo, sem compromisso de produção. |

O Marco 11.0 entrega apenas este documento e o registro de progresso. Cada etapa posterior exige autorização própria.

## 1. Mundo e identidade

**Atual.** Uma cripta vista de cima, personagens em pixel art, armas direcionais e criaturas de pedra, sombra e rubi. A câmera acompanha o herói em uma arena contínua.

**Planejado.** Sob a cidade, os antigos lapidários usavam veios de rubi para registrar os últimos instantes dos mortos. Quando a mina rompeu a parede da cripta, a pedra começou a repetir também os golpes que os mataram. O Golem guarda esse arquivo no peito. O herói desce ao **Claustro das Marcas** para interromper a repetição antes que ela alcance a superfície.

Contar isso em três imagens durante a partida. Na entrada, uma estátua segura um rubi rachado. No chão, as rachaduras respondem aos golpes do jogador. Ao surgir, o Golem reúne essas formas no peito. A história deve ser compreensível sem interromper o combate com diálogos.

### Leitura das duas pranchas fornecidas

| Referência visual | Decisão de direção | Limite da demo |
| --- | --- | --- |
| Heróis, ruínas e chefão — feixes entre cristais, arcos de pedra, heróis de perfis distintos | O rastro conecta impactos escolhidos pelo jogador. Capuz e ombreiras distinguem os heróis mesmo em sombra. | Dois heróis e uma cripta. Arqueira, portadora da lanterna, vila e mina ficam para depois. |
| Conceitos em pixel art — equipamento ao redor do herói, cartas, poses e reações | Comparar efeitos com ícone, verbo e valor. Separar preparação, golpe e recuperação. Usar forma e movimento para distinguir efeitos. | Aproveitar as escolhas e a pausa existentes. Grade de mochila, gelo e reações em cadeia ficam para depois. |

Pedra azul-ardósia e sombras violetas recuam no fundo. Marfim recorta personagens, âmbar assinala abrigo e rubi luminoso identifica a energia ativa. Reservar os maiores contrastes para o instante de decisão. Os veios decorativos permanecem apagados perto de avisos de perigo.

As referências de gênero orientam perguntas sobre variedade de builds, atmosfera e densidade de hordas. Criar personagens, regras, arte e interfaces próprias. As pranchas servem como estudos visuais, sem recortes para uso direto no jogo.

## 2. Partida atual e controles

**Atual.** Escolher nome e classe, entrar na cripta, abrir espaço, coletar XP e decidir melhorias. A partida termina com vida zero ou ao completar 480 segundos. Sobreviver com o Golem vivo é possível. Derrotá-lo rende pontos e a luta continua até o limite.

| Ação | Desktop | Toque |
| --- | --- | --- |
| Mover | WASD ou setas | Joystick de movimento |
| Mirar e atacar | Mirar com o mouse e segurar o botão esquerdo | Joystick direito ou Atacar com a última mira |
| Usar especial | Espaço | Especial |
| Consultar a build | Esc ou pausa no HUD | Pausa no HUD |

O especial custa 25 de energia. Abates comuns rendem 1, elites 3 e chefes 5. Abates do próprio especial não recarregam a barra. Crystal Orbit já causa dano automático ao contato. A pausa permite conferir arma, atributos, melhorias e conversões.

**Planejado.** Preservar o ataque principal manual e a decisão de gastar o especial. As secundárias automáticas recompensam posicionamento ou sequência de acertos. Crystal Orbit protege o entorno e Ressonância Rubi atravessa o espaço entre impactos. Nenhuma delas muda a direção da arma. O jogador pode se mover entre os disparos sem perder uma marca válida.

## 3. Ressonância Rubi

**Planejado · regra central da demo.** Desde o primeiro ataque, dois acertos manuais desenham uma linha no chão. O primeiro fixa uma lasca no mundo. O segundo escolhe a direção da descarga. Mirar nas duas bordas de uma horda corta o centro. Repetir a mira no mesmo ponto concentra o efeito.

| Momento | Regra proposta a 60 ticks por segundo | Resposta perceptível |
| --- | --- | --- |
| Primeiro acerto válido | Fixar A no centro do inimigo durante 150 ticks. A permanece mesmo se ele morrer ou se mover. | Um losango vazado no chão e um estalo curto. |
| Próximo acerto válido | A partir de 24 ticks após A e antes do tick 150, fixar B, consumir A e descarregar. Acertos anteriores ao intervalo mínimo causam dano normal. | O losango se fecha e um traço facetado percorre A–B. |
| Descarga | Atingir cada inimigo vivo uma vez se seu círculo tocar o segmento de raio 6 px. Limitar o comprimento a 180 px a partir de A, na direção de B. | Manter o traço por 12 ticks apenas como efeito visual. |
| Pontos próximos | Se a distância for menor que 24 px, substituir a linha por um pulso de raio 24 px em A. | Um anel sólido se contrai em direção à lasca. |
| Recuperação | Aguardar 90 ticks após a descarga para aceitar novo A. Ao expirar sem B, apagar A e permitir nova marca imediatamente. | O símbolo escurece durante a recuperação. A marca perdida vira pó. |

**Dano inicial para teste.** Aplicar 60% do dano base da classe, modificado por Ruby Power, sem crítico adicional. Usar o mesmo valor por alvo na linha e no pulso. Aplicar o dano depois do ataque que fixou B. A descarga não gera marcas, carga de especial ou outra descarga. Seus abates contam uma vez para XP, drops e estatísticas da aventura.

**Casos de borda.** Cada ataque principal contribui com no máximo um ponto, inclusive leque, explosão e arco. Considerar cada pulso do feixe um ataque. Entre os alvos atingidos no mesmo tick, escolher o mais próximo do herói e desempatar pela ordem de surgimento. Guardar a posição antes de remover um alvo abatido. Especial, órbita e efeitos de itens não marcam. Pausa e escolhas congelam os prazos da simulação.

**Exemplo.** O Mago acerta um cultista à esquerda no tick 100 e outro à direita no 150. Três guardiões cruzam o segmento naquele instante e recebem um impacto cada. Um morcego que atravessa o brilho no tick 155 sai ileso. No tick 240, o Mago pode iniciar outra linha. Contra o Golem parado, o Cavaleiro pode repetir o golpe no mesmo local para produzir o pulso.

**Ensino e ajuste.** Mostrar uma única instrução ao criar A — “Acerte do outro lado da horda para ligar as marcas.” Na pausa, explicar o pulso. Medir descargas por minuto, alvos por linha, marcas expiradas e parcela do dano por arma. Se o feixe disparar toda combinação antes que o jogador consiga redirecioná-lo, testar primeiro um intervalo mínimo maior para o feixe.

## 4. Classes e especializações

**Atualização do Marco 16.1:** preservadas a escolha no nível 5 da aventura e as três armas por classe. A proposta original de quatro caminhos abaixo permanece como histórico do Marco 11.0; a implementação atual tem seis caminhos definidos pelo novo escopo: Piroclasta (fogo), Tecelão de Geada (gelo), Lapidário Arcano (energia arcana), Guardião da Vigília (defesa), Quebra-Muralhas (armas pesadas) e Passo Carmesim (mobilidade). Usam as reações elementais do Marco 14.3, não o antigo protótipo de linhas A/B. Os parâmetros atuais estão na seção 18 de [ARCHITECTURE.md](ARCHITECTURE.md#18-classes-existentes---marco-161).

**Atualização do Marco 16.2:** Verdant Archer é a terceira classe da aventura, com Arco do Véu, preparação e mira travada durante o disparo, perfuração e críticos. Salva do Eclipse concentra sete flechas em uma direção; evoluções aprimoram o arco (força, alcance, cadência). As três especializações são Olho de Âmbar, Fende-Véu e Batedor do Ocaso. Competitivo v16 continua limitado às duas classes originais. Ver [ARCHITECTURE.md](ARCHITECTURE.md#19-arqueiro---marco-162).

| Classe atual | Armas atuais | Especial atual | Decisão de combate |
| --- | --- | --- | --- |
| Ruby Mage · 100 de vida | Ruby Staff, Crimson Ray, Ruby Cataclysm | Ruby Storm lança 24 estilhaços perfurantes | Manter distância e escolher entre abrir o leque, alinhar o feixe ou antecipar a explosão. |
| Crimson Knight · 140 de vida | Crimson Sword, Executioner's Axe, Ruby Spear | Crimson Whirlwind desfere três giros de alcance crescente | Entrar pela lateral da horda e guardar o giro para reabrir a saída. |

**Planejado.** Na aventura, escolher uma especialização no nível 5, válida até o fim da partida. Ela ocupa a escolha desse nível. Preservar as três armas de cada classe em ambos os caminhos. A tela mostra qual forma da Ressonância muda e qual permanece igual.

| Classe | Especialização | Efeito proposto | Quando escolher |
| --- | --- | --- | --- |
| Mago | Cartógrafo | Linha alcança 240 px. | Ligar flancos afastados. |
| Mago | Lapidário | Pulso causa 90% do dano base em vez de 60%. | Concentrar fogo em elites. |
| Cavaleiro | Fende-muralhas | Raio da linha passa de 6 para 12 px. | Varrer fileiras com ataques laterais. |
| Cavaleiro | Guardião do Eco | Um pulso que atinja um inimigo concede 15% de redução de dano por 60 ticks, sem acumular. | Sustentar a luta curta perto do chefe. |

**Futuro.** Uma arqueira poderia prender marcas em superfícies. Uma guardiã de lanterna poderia recolher ecos deixados por inimigos mortos. Validar primeiro se cada uma muda a maneira de mirar e se deslocar.

## 5. Equipamentos, raridade e sinergias

**Atual.** A arma evolui durante a partida. O inventário de pausa resume a build. Relíquias de nível, poções e cristais temporários têm funções distintas. Não há mochila persistente nem classificação geral dos itens por raridade.

**Planejado.** Na aventura, usar dois espaços por herói, arma e talismã. A arma continua seguindo o sistema de níveis. Um altar opcional oferece dois talismãs e o jogador equipa um até a saída. Mostrar efeito e condição antes da escolha. Não exigir arrastar objetos em combate.

| Raridade proposta | Sinal além da cor | Função | Exemplo |
| --- | --- | --- | --- |
| Comum · marfim | Um entalhe | Facilitar a execução | **Pino de cobre** prolonga A por 30 ticks. |
| Raro · azul | Dois entalhes | Alterar a geometria | **Fio de prata** adiciona 3 px ao raio da linha. |
| Épico · violeta | Três entalhes | Trocar uma vantagem por outra | **Sino oco** aumenta o raio do pulso em 12 px e encurta a linha em 40 px. |

Oferecer o Pino e uma das duas alternativas determinada pela semente. Aplicar a especialização antes do talismã. O Fende-muralhas com Fio atinge raio de 15 px. O Lapidário com Sino troca alcance por uma área de pulso maior. O Cartógrafo pode preferir o item comum para reposicionar a mira. A raridade indica a complexidade da combinação.

**Futuro.** Testar uma peça de armadura e uma joia apenas se introduzirem decisões distintas. Reservar a raridade lendária para itens que alterem uma regra com custo explícito. Estudar gelo que imobiliza e onda violeta que reposiciona alvos, com limite de uma reação por descarga.

## 6. Progressão e recompensas

**Atual.** Coletar cristais de XP abre escolhas de melhoria. No nível 10, escolher a arma da classe. Nos níveis 20 e 30, evoluir Impacto, Alcance ou Cadência. Melhorias compatíveis acompanham a troca, inclusive conversões como Double Shot em largura do Crimson Ray. Os níveis citados são oportunidades de evolução, sem garantia de alcançá-los em toda partida.

Inimigos que não são chefes podem deixar poção de cura (4%, recupera 15% da vida máxima), Fúria (0,5%), Agilidade (0,5%), Proteção (0,3%) ou Energia (0,5%). Os três primeiros cristais raros concedem efeitos temporários. Energia repõe 40% da barra imediatamente. O ranking em memória pode desaparecer ao reiniciar o servidor.

**Planejado.** Na aventura, alternar três tipos de decisão. O nível 5 define a especialização, o altar recompensa um desvio e a arma define como produzir os próximos impactos. Ao terminar, mostrar tempo, causa do fim, arma, especialização, talismã e melhor linha por quantidade de alvos. Permitir repetir com a mesma classe. XP, equipamentos, marcas e bônus terminam com a partida. A demo dispensa conta e progresso permanente.

**Futuro.** Registrar em um códice as criaturas enfrentadas e os feitos por classe. Por exemplo, uma linha que acerte seis inimigos revela a história dos lapidários e uma opção de cor para o manto. Disponibilizar desafios de aventura e aparências entre partidas. Garantir o mesmo conjunto inicial no competitivo, independentemente do histórico.

## 7. Exploração, ritmo e chefes

**Atual.** Arena de 1536 × 736 unidades, com ondas de até 96 inimigos ativos. Slimes abrem a partida, morcegos entram aos 30 segundos e guardiões a partir de 1 minuto. Aos 3 minutos, cultistas e sentinelas entram na composição. Os horários abaixo seguem a programação da versão 13.

| Tempo | Encontro atual | Leitura planejada para o Claustro |
| --- | --- | --- |
| 0:00–2:59 | Hordas iniciais | Aprender a conectar alvos no pátio central. Um veio aponta para o altar na ala oeste. |
| 3:00 | Primeiro Ruby Golem Menor | Sair do círculo anunciado e aproveitar a recuperação para acertar duas vezes. |
| 4:30 e 6:00 | Novos Golens Menores | Decidir entre enfrentar o chefe perto dos cultistas ou atraí-lo para uma linha limpa. |
| 7:00–8:00 | Ruby Golem e pico das ondas | Ler o ataque anunciado antes de fechar a linha. Sobreviver até o sino final. |

**Planejado.** Manter uma arena contínua. Usar a estátua central para orientação, o altar a oeste como desvio e uma escadaria quebrada a leste como referência de retorno. O altar pode ser usado uma vez ao entrar na área indicada. Congelar o combate durante a oferta, aplicar o prazo de escolha vigente e equipar o Pino se o tempo acabar. Sair sem visitar o altar continua viável. Preservar espaço para circular nas bordas e evitar paredes decorativas que pareçam bloquear caminhos livres.

O Golem atual já combina abalo sísmico, erupções e arremesso de rocha, com fúria ao redor de 30% de vida. Dar a cada preparação uma silhueta própria — braços erguidos para o abalo, peito aberto para erupções e ombro recuado para o arremesso. Exibir o destino da rocha antes do impacto. Na aventura, sobreviver rende a conclusão **Travessia**. Sobreviver e derrubar o Golem rende **Ruptura**. Morrer após derrotá-lo continua sendo derrota.

**Futuro.** A **Mina dos Sinos** explora trilhos e passagens estreitas. Seu chefe, o Fundidor, anuncia quais trilhos serão inundados de minério. No **Pomar de Cinzas**, árvores ocas dividem o campo e a Matriarca troca de abrigo após cada chamada. Cada mapa precisa de um problema espacial próprio antes da produção de novos inimigos.

## 8. Modos e vila

| Modo | Estado | Objetivo e término | Comparação de resultados |
| --- | --- | --- | --- |
| Competitivo | Atual, preservado na demo | Pontuar até morrer ou completar 8 minutos. | Ranking validado no servidor, com regras v13 isoladas. |
| Aventura | Planejado | Explorar o Claustro, montar uma combinação e sobreviver 8 minutos. | Resumo individual, sem submissão ao ranking competitivo. |
| Infinito | Futuro | Vencer ciclos até a derrota ou retirada. A cada ciclo, escolher uma pressão adicional, como menos área segura ou mais projéteis. | Medir ciclos e tempo em tabela própria. Definir limites de sessão e replay antes de oferecer ranking. |

**Pontuação atual.** Cada abate que não seja de chefe vale 50 pontos, cada chefe 1.000, cada segundo 10 e cada nível ganho 100. Completar os 480 segundos com vida soma 500. Não somar novamente o valor de abate comum aos chefes.

**Vila central · futuro.** O **Pátio da Vigília** reúne a forja para ensaiar combinações em um alvo, o arquivo para rever criaturas e feitos, o quadro para selecionar desafios e o portal para partir. A primeira visita ocorre após voltar da cripta. O sino ganha um fragmento visível a cada chefe inédito vencido. Manter um atalho para repetir a partida sem atravessar a vila e acesso direto ao competitivo.

## 9. Diretrizes de produção

**Atual.** React, TypeScript, Vite e Canvas 2D no navegador. Backend Ruby com Sinatra. A folha de atores da cripta usa células de 96 × 96 px e a de melhorias tem grade 4 × 4. Há arte procedural, efeitos sonoros sintetizados e ajustes locais de volume e silêncio.

**Planejado**

- **Sprites.** Preservar as células existentes enquanto comportarem as poses. Fixar o pivô nos pés, marcar mão e ponta da arma por pose, manter escala inteira e desativar suavização. Verificar capuz, ombreiras e núcleo do Golem em silhueta na escala real da arena.
- **Animação.** Usar como alvo quatro direções com quatro quadros de caminhada por direção e dois de repouso. Separar tronco e arma quando necessário para manter a mira livre. Antecipação, contato e retorno devem acompanhar os ticks da simulação. O golpe sai da ponta da arma. A animação nunca decide uma colisão.
- **Efeitos e HUD.** Distinguir perigo por contorno serrilhado que se fecha e descarga aliada por linha contínua com losangos. Priorizar chão perigoso, herói e indicadores de vida sobre partículas. Exibir o estado da marca perto da mira, sem encobrir o alvo. Testar com brilho reduzido, sem cor e em tela pequena.
- **Áudio.** Diferenciar o estalo de A, a resolução de B e o aviso grave do chefe. Limitar sons simultâneos de acerto e reduzir seu volume durante avisos. Repetir alertas importantes visualmente. Trilha original e ambiências por mapa ficam para o futuro.
- **Origem dos assets.** Priorizar originais e guardar fontes editáveis. Para uma necessidade externa, verificar previamente a licença comercial, modificação e redistribuição no jogo. Registrar autor, URL, licença e versão, comprovante, alterações e atribuição em `frontend/src/assets/CREDITS.md`. Excluir da distribuição recursos com permissão incerta.

## 10. Primeira demo comercial

**Planejado.** Demonstrar em uma partida que a posição de dois acertos muda a maneira de enfrentar a horda. O jogador deve conseguir explicar por que escolheu conectar dois alvos ou insistir no mesmo ponto.

| Incluído | Fora da primeira demo |
| --- | --- |
| Aventura de 8 minutos no Claustro, duas classes, seis armas existentes e quatro especializações | Novas classes, mapas adicionais, campanha e modo infinito |
| Ressonância, Crystal Orbit, especiais atuais, um altar e três talismãs possíveis | Mochila em grade, comércio, fabricação e reações elementais |
| Hordas e chefes atuais, resumo da aventura, repetição rápida e competitivo preservado | Vila navegável, contas, economia permanente, lançamento na Steam e novo ranking |

### Condições de aceite propostas

1. **Compreensão.** Em teste com cinco pessoas novas, pelo menos quatro produzem uma linha intencional e explicam o pulso após uma partida, sem orientação verbal. Registrar onde perderam a primeira marca.
2. **Variedade.** Completar uma partida de teste com cada classe e exercitar as seis armas, as quatro especializações e os três talismãs. Verificar também uma partida sem altar e uma derrota após matar o Golem.
3. **Legibilidade.** Em captura com 96 inimigos, distinguir a marca, a direção do ataque e a área de perigo do Golem com som desligado. Conferir teclado e mouse, toque, pausa e retomada.
4. **Determinismo.** Mesma versão, modo, semente, classe, comandos e escolhas devem reproduzir os mesmos impactos, drops, vida e resultado. Comparar ticks de fronteira, empate de alvos, morte do primeiro alvo e pausa. Verificar que efeitos visuais e áudio não consomem o sorteio da simulação.
5. **Isolamento.** Preservar os replays competitivos de referência, a pontuação e a validação atual. O servidor deve rejeitar uma partida de aventura apresentada como competitiva. Manter regras distintas por modo e versão. Não alterar a linguagem do backend.
6. **Desempenho e distribuição.** Comparar o tempo por tick e por quadro com a versão atual na mesma máquina e cena. Investigar quedas sustentadas abaixo de 60 quadros por segundo no desktop de teste. Conferir créditos e permissões antes de qualquer distribuição.

## 11. Roadmap incremental

As etapas são propostas em ordem de dependência. Cada linha termina em uma decisão de continuar, revisar ou interromper. O aceite deste documento não inicia outra etapa.

| Etapa | Entrega proposta | Evidência para avançar |
| --- | --- | --- |
| 11.0 · documentação | GDD e registro de progresso | Escopo e diferenças entre os três estados revisados. |
| A · base da aventura | Separar a sessão de aventura do competitivo e medir a versão atual. | Replays v13 intactos e placar isolado. |
| B · núcleo jogável | Prototipar marca, linha e pulso com as duas classes na arena existente. | Repetição determinística, limites de tempo e leitura da mira verificados. |
| C · escolhas | Testar especializações, depois altar e talismãs. | Combinações mensuráveis, sem perda das evoluções de arma. |
| D · percurso | Finalizar o Claustro, sinais do Golem e resultados Travessia e Ruptura. | Partidas completas com e sem desvio, vitória e derrota corretamente reconhecidas. |
| E · apresentação | Refinar poses, efeitos, áudio, pausa e resumo. | Ações legíveis sob carga e em dispositivos de toque. |
| F · avaliação | Aplicar os critérios da demo e revisar equilíbrio e créditos. | Relatório de testes e decisão explícita sobre distribuição. |

**Depois da demo.** Usar os resultados para decidir entre ampliar mapas, aprofundar progressão ou testar o infinito. Avaliar vila e Steam separadamente.

## 12. Referências internas para revisão

- `frontend/src/game/rules.json`, `weapons.ts`, `combat.ts` e `survival.ts` — parâmetros, evolução, órbita e encerramento.
- `frontend/src/game/attackInput.ts`, `golem.ts` e `audio.ts` — controles, ataques de chefe e sons.
- `backend/matches.rb` — sessão, replay, validação e pontuação.
- `frontend/src/assets/CREDITS.md`, `AGENTS.md` e `PROGRESS.md` — origem visual, regras de trabalho e histórico.
