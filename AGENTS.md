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
9. Executar os testes e builds relevantes após cada submarco ou marco e registrar os resultados em PROGRESS.md.
10. Corrigir erros relacionados ao marco antes de finalizá-lo.
11. Não fazer commits, push ou deploy sem autorização.
12. Ao finalizar, informar somente alterações principais, testes, pendências e comandos necessários, em até 150 palavras.
13. Não perguntar sobre decisões pequenas e reversíveis; adotar a solução mais simples.

## Controle de progresso
- Manter PROGRESS.md resumido e atualizado após cada submarco ou marco.
- Registrar escopo autorizado, status, validações e pendências relevantes.
- Os conteúdos dos marcos serão definidos pelas instruções do usuário; não inventar escopo nem iniciar marcos antecipadamente.
- Preparação inicial: criar somente AGENTS.md e PROGRESS.md e aguardar o Marco 1.
