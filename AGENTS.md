# Ruby Survivors — instruções de execução

## Escopo do projeto
- Jogo acadêmico survivor 2D com ranking global competitivo e painel para apresentação.
- React + TypeScript + Vite; renderização em HTML Canvas 2D.
- Backend Ruby + Sinatra; armazenamento temporário em arrays e hashes.
- Docker e Render para deploy único de frontend e backend.
- Sem banco de dados e sem Ruby WASM. Dados em memória podem ser perdidos ao reiniciar o processo.

## Direção aprovada para os submarcos 9.1 a 9.7
- Partidas de até 480 segundos (8 minutos) de gameplay, com dificuldade progressiva elevada para tornar difícil sobreviver até o final.
- Prioridade para desktop, com suporte completo a smartphones.
- Combate manual e direcional, com duas classes jogáveis: Ruby Mage e Crimson Knight. Ataques especiais carregados por eliminações e progressão de XP mais lenta e estratégica.
- Referência artística principal: Death Must Die. Usar as imagens fornecidas pelo usuário como orientação para pixel art refinado, dark fantasy, personagens detalhados, cenários ricos, perspectiva top-down levemente inclinada e animações de combate fluidas. Preservar a identidade visual rubi do jogo, sem copiar assets protegidos.
- Manter o ranking global competitivo e a compatibilidade obrigatória entre a simulação TypeScript e a validação Ruby.

## Regras obrigatórias
1. Trabalhar exclusivamente no submarco ou marco solicitado e preservar as funcionalidades existentes.
2. Não avançar para outro submarco ou marco, incluindo o Marco 10, sem autorização do usuário.
3. Economizar ao máximo tokens de entrada e saída, sem comprometer a qualidade.
4. Ler apenas os arquivos necessários para o marco.
5. Não reescrever arquivos inteiros desnecessariamente.
6. Editar diretamente os arquivos, sem reproduzir código completo no chat.
7. Evitar dependências, abstrações e funcionalidades desnecessárias.
8. Reutilizar implementações existentes.
9. Executar testes e builds conforme a política rigorosa de economia e execução e registrar resultados em PROGRESS.md.
10. Corrigir erros relacionados ao marco antes de finalizá-lo.
11. Não fazer commits, push ou deploy sem autorização.
12. Ao finalizar, informar somente alterações principais, testes, pendências e comandos necessários, em até 150 palavras.
13. Não perguntar sobre decisões pequenas e reversíveis; adotar a solução mais simples.

## Controle de progresso
- Manter PROGRESS.md resumido e atualizado após cada submarco ou marco.
- Registrar escopo autorizado, status, validações e pendências relevantes.
- Os conteúdos dos marcos serão definidos pelas instruções do usuário; não inventar escopo nem iniciar marcos antecipadamente.
- Preparação inicial: criar somente AGENTS.md e PROGRESS.md e aguardar o Marco 1.

## Evolução comercial — branch commercial-recovered

Ruby Survivors é um survival ARPG de fantasia sombria para navegador, com possível publicação futura na Steam. Preservar a versão acadêmica na `main` e trabalhar exclusivamente na `commercial-recovered`. As instruções anteriores continuam válidas no respectivo escopo.

- Usar Diablo IV, Hollow Knight e Vampire Survivors como referências de gênero. Desenvolver identidade própria sem copiar assets, sistemas distintivos, personagens ou interfaces.
- Priorizar assets originais. Usar recursos externos somente quando necessários, com licença comercial verificada e créditos registrados.
- Consultar AGENTS.md, PROGRESS.md e GDD.md quando disponível. Ler apenas arquivos relevantes. Executar somente o marco solicitado e aguardar aprovação antes de avançar.
- Preservar funcionalidades, simulação determinística e testes. Evitar dependências e abstrações desnecessárias. Não mudar a linguagem do backend sem aprovação.
- Não fazer commit, push, publicação ou deploy sem autorização. Registrar decisões e resultados em PROGRESS.md.
- Responder apenas com alterações, testes, pendências e arquivos relevantes, sem reproduzir arquivos completos.

## Política rigorosa de economia e execução

- Trabalhar individualmente por padrão, inclusive em implementações convencionais, correções, criação de assets, commits e pushes.
- Utilizar subagentes somente quando houver benefício técnico significativo que justifique o consumo adicional de tokens. Solicitar autorização explícita do usuário antes de utilizar múltiplos agentes. Evitar duplicação de trabalho e edição simultânea do mesmo arquivo.
- Ler somente arquivos diretamente relacionados à tarefa e as seções pertinentes da documentação.
- Evitar buscas abrangentes, auditorias repetidas e verificações redundantes. Reutilizar evidências e benchmarks existentes quando válidos.
- Reutilizar componentes, sistemas e funções existentes. Não refatorar nem implementar funcionalidades fora do escopo.
- Executar testes direcionados nos minimarcos e testes completos ao concluir marcos principais ou quando alterações críticas exigirem.
- Para commit, push e operações simples, realizar apenas as verificações essenciais. Não repetir testes já válidos sem motivo técnico.
- Manter respostas e documentação concisas, registrando apenas decisões, resultados e pendências relevantes.
- Se a tarefa crescer além do escopo autorizado, parar e informar o usuário antes de prosseguir.
- Preservar qualidade, segurança, determinismo, replays, funcionalidades existentes e identidade artística. Não omitir validações necessárias para esses requisitos.
