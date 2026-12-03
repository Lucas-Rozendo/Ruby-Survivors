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

O Sinatra cria sessões em memória com seed, classe e regras. Um processo Puma atende as requisições. A finalização recebe mudanças de movimento, mira, ataque normal, acionamentos do especial e escolhas por tick. Ruby valida a classe da sessão, reproduz movimento e sorteios. Um processo Node temporário reproduz colisões, combate e XP com o mesmo motor do navegador. A pontuação segue a mesma fórmula para ambas as classes; o ranking e o CSV registram a classe. Reenvios após conclusão recebem HTTP 409 com o recibo anterior.

A partida tem até 480 segundos de gameplay. O prazo da sessão é calculado pelo limite de XP que as ondas podem produzir e inclui margem para escolhas e pausas. O replay comprova que os comandos produzem o resultado. Comandos automatizados também podem ser válidos. O navegador controla o tempo individual das escolhas.

## Ranking da competição

O ranking guarda em memória apenas partidas aceitas e mantém o melhor resultado por token do navegador. Reiniciar o servidor apaga sessões e resultados. Configure um segredo com pelo menos 16 caracteres antes de iniciar o Puma:

```powershell
$env:ADMIN_SECRET = "troque-por-um-segredo-forte"
bundle exec puma -C puma.rb
```

Exportar CSV:

```powershell
curl.exe -H "Authorization: Bearer $env:ADMIN_SECRET" http://localhost:4567/api/ranking/export -o ranking.csv
```

Reiniciar a competição:

```powershell
curl.exe -X DELETE -H "Authorization: Bearer $env:ADMIN_SECRET" http://localhost:4567/api/ranking
```

Com o build pronto, execute `node backend/test/replay.cjs` na raiz e `bundle exec ruby test/sessions.rb` e `bundle exec ruby test/rankings.rb` em `backend`.

## Builds e validações

```bash
cd frontend
npm run build
npm run typecheck
```

O build é gerado em `frontend/dist`. A estrutura do Sinatra já está preparada para servir esse diretório e usar `index.html` como fallback de rotas quando o build existir.

