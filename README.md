# Ruby Survivors

Estrutura inicial do jogo acadêmico Ruby Survivors.

## Requisitos

- Node.js 20.19 ou superior
- Ruby 3.2 ou superior
- Bundler

## Backend

```bash
cd backend
bundle install
bundle exec rackup -p 4567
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

## Builds e validações

```bash
cd frontend
npm run build
npm run typecheck
```

O build é gerado em `frontend/dist`. A estrutura do Sinatra já está preparada para servir esse diretório e usar `index.html` como fallback de rotas quando o build existir.

