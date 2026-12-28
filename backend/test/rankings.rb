ENV['RACK_ENV'] = 'test'
ENV['ADMIN_SECRET'] = 'segredo-de-teste-123456'
require_relative '../app'
require 'rack/mock'

def check(value, label)
  raise "Falha: #{label}" unless value
end

def result(score, seconds = 100, kills = 20)
  { 'score' => score, 'seconds' => seconds, 'kills' => kills, 'level' => 5, 'bosses' => 1 }
end

ranking = Rankings.new
threads = 30.times.map do |index|
  Thread.new { ranking.record("token_#{index.to_s.rjust(16, '0')}", "Jogador #{index}", result(1000 + index)) }
end
threads.each(&:join)
check(ranking.list.size == 30 && ranking.list.first[:score] == 1029, 'concorrência')

ranking.reset
ranking.record('token_00000000000001', 'Primeiro', result(1000, 100, 20))
ranking.record('token_00000000000002', 'Mais tempo', result(1000, 120, 10))
ranking.record('token_00000000000003', 'Mais abates', result(1000, 120, 30))
ranking.record('token_00000000000004', 'Mesmo empate', result(1000, 120, 30))
check(ranking.list.map { |entry| entry[:name] } == ['Mais abates', 'Mesmo empate', 'Mais tempo', 'Primeiro'], 'desempates')

ranking.record('token_00000000000003', 'Pior', result(900, 180, 90))
check(ranking.list.first[:name] == 'Mais abates', 'mantém o melhor por token')
ranking.record('token_00000000000003', 'Melhor', result(1100, 80, 10))
check(ranking.list.first[:name] == 'Melhor', 'substitui pelo melhor por token')

ranking.record('token_00000000000005', '=2+2', result(800))
check(ranking.csv.include?("'=2+2"), 'proteção contra fórmula CSV')

now = 10.0
limiter = RateLimiter.new(clock: -> { now })
accepted = 40.times.map { Thread.new { limiter.allow?('ip:write', limit: 10) } }.map(&:value).count(true)
check(accepted == 10, 'limite concorrente de requisições')
now += 60
check(limiter.allow?('ip:write', limit: 10), 'janela expirada libera novas requisições')

RubySurvivorsApi.set :rankings, ranking
RubySurvivorsApi.set :limiter, RateLimiter.new
client = Rack::MockRequest.new(RubySurvivorsApi)
public = client.get('/api/ranking')
check(public.status == 200 && public['cache-control'].include?('no-store'), 'rota pública sem cache')
check(client.get('/api/ranking/export').status == 401, 'exportação protegida')
headers = { 'HTTP_AUTHORIZATION' => "Bearer #{ENV.fetch('ADMIN_SECRET')}" }
export = client.get('/api/ranking/export', headers)
check(export.status == 200 && export['content-type'].start_with?('text/csv') && export.body.include?("'=2+2"), 'exportação CSV')
check(client.delete('/api/ranking', headers).status == 200 && ranking.list.empty?, 'reinício protegido')

puts 'OK: concorrência, ordenação, desempates, melhor resultado, limites, CSV e administração.'
