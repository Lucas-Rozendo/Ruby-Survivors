# Ruby Survivors

Estrutura inicial do jogo acadêmico Ruby Survivors.

## Requisitos

- Node.js 20.19 ou superior
- Ruby 3.2 ou superior
- Bundler

Antes de iniciar a API, execute `npm --prefix frontend install` e `npm --prefix frontend run build` na raiz. O build também compila o motor usado para conferir partidas. Recompile após alterar a simulação.

## Backend

```bash
cd backend
bundle install
bundle exec puma -C puma.rb
```

A API fica disponível em `http://localhost:4567/api/health`.

## Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. Durante o desenvolvimento, chamadas para `/api` são encaminhadas pelo Vite ao Sinatra.

## Partidas oficiais

O Sinatra cria sessões em memória com seed e regras. Um processo Puma atende as requisições. A finalização recebe mudanças de direção e escolhas por tick. Ruby reproduz movimento e sorteios; um processo Node temporário reproduz colisões, combate e XP com o motor do navegador. Ruby confere o resultado e calcula os pontos. Reenvios após conclusão recebem HTTP 409 com o recibo anterior.

A sessão expira após 392 segundos de relógio. O replay comprova que os comandos produzem o resultado. Comandos automatizados também podem ser válidos. O navegador controla o tempo individual das escolhas.

Com o build pronto, execute `node backend/test/replay.cjs` na raiz e `bundle exec ruby test/sessions.rb` em `backend`.

## Builds e validações

```bash
cd frontend
npm run build
npm run typecheck
```

O build é gerado em `frontend/dist`. A estrutura do Sinatra já está preparada para servir esse diretório e usar `index.html` como fallback de rotas quando o build existir.

