# Ruby Survivors

Jogo acadêmico de sobrevivência com partidas oficiais de até oito minutos.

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

O jogo fica disponível em `http://localhost:4567` e a API responde em `/api/health`.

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

## Publicação no GitHub

Com autorização para publicar, execute no PowerShell a partir da pasta que contém os arquivos do Marco 10. A cópia separada evita incluir outras alterações locais.

```powershell
$origem = (Get-Location).Path
git clone --branch main --single-branch https://github.com/Lucas-Rozendo/Ruby-Survivors.git ../Ruby-Survivors-publicacao
if ($LASTEXITCODE -ne 0) { throw 'Falha ao clonar a main' }
cd ../Ruby-Survivors-publicacao
$arquivos = @('Dockerfile', '.dockerignore', '.gitignore', 'backend/Gemfile.lock', 'backend/puma.rb', 'backend/app.rb', 'README.md', 'PROGRESS.md')
foreach ($arquivo in $arquivos) { Copy-Item -ErrorAction Stop -LiteralPath (Join-Path $origem $arquivo) -Destination $arquivo }
git add -- $arquivos
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Revise o diff antes de publicar' }
git commit -m "chore: prepara o Ruby Survivors para producao"
if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar o commit' }
git push origin main
```

## Render

Crie um único **Web Service** a partir do repositório GitHub. Se já existir um serviço do jogo, ajuste-o no painel.

| Campo | Valor |
| --- | --- |
| Branch | `main` |
| Runtime | Docker |
| Root Directory | Raiz do repositório |
| Dockerfile Path | `./Dockerfile` |
| Docker Command | Padrão do Dockerfile |
| Health Check Path | `/api/health` |
| Instâncias | 1, sem escalonamento |
| Auto-Deploy | Desativado durante a preparação e a competição |
| `ADMIN_SECRET` | Segredo aleatório de pelo menos 16 caracteres, definido no painel |

A imagem define `RACK_ENV=production`. O Puma usa o `PORT` fornecido pelo Render e escuta em `0.0.0.0`. O mesmo serviço atende navegador, assets e API com URLs relativas. Após a autorização para deploy, use **Manual Deploy** e confirme `/api/health`, a página inicial e o ranking no domínio do serviço. Consulte a [documentação do Render](https://render.com/docs/web-services).

Com Docker instalado, a validação local da imagem usa os comandos abaixo.

```powershell
docker build -t ruby-survivors .
docker run --rm -p 10000:10000 --env ADMIN_SECRET ruby-survivors
```

Acesse `http://localhost:10000`. Para validar o CSV, defina `ADMIN_SECRET` no ambiente antes de iniciar o container e use o comando de exportação acima com essa porta.

## Preparação da competição

Antes da rodada oficial, abra o serviço e teste uma partida em dois navegadores, confira a atualização do ranking a cada cinco segundos e exporte o CSV. Se houver resultados de ensaio, exporte-os antes de zerar o ranking. Durante a rodada, evite deploys, reinícios e múltiplas instâncias. Sessões e placar ficam em memória no processo Puma, inclusive no Render. Guarde o CSV final antes de parar ou atualizar o serviço. Trate o segredo administrativo como credencial da organização.

