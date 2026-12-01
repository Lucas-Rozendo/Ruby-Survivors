ENV['RACK_ENV'] = 'test'
require_relative '../app'
require 'rack/mock'

def check(value, label)
  raise "Falha: #{label}" unless value
end

def post(client, path, data, expected)
  response = client.post(path, 'CONTENT_TYPE' => 'application/json', input: JSON.generate(data))
  check(response.status == expected, "#{path} HTTP #{response.status}, esperado #{expected}")
  JSON.parse(response.body)
end

samples = JSON.parse(File.read(File.join(__dir__, 'fixtures.json')))
samples.each do |sample|
  now = 1000.0
  rankings = Rankings.new
  RubySurvivorsApi.set :rankings, rankings
  RubySurvivorsApi.set :limiter, RateLimiter.new(clock: -> { now })
  RubySurvivorsApi.set :matches, Matches.new(rankings: rankings, clock: -> { now }, seed_source: -> { sample.fetch('seed') })
  client = Rack::MockRequest.new(RubySurvivorsApi)
  open = -> { post(client, '/api/partidas', { player: 'Mago', token: 'player_token_123456' }, 201)['id'] }
  post(client, '/api/partidas', { player: '' }, 422)
  post(client, '/api/partidas', { player: 'Mago', token: 'curto' }, 422)
  id = open.call
  path = "/api/partidas/#{id}/finalizar"
  post(client, '/api/partidas/ausente/finalizar', sample, 404)
  post(client, path, sample, 422) # faster than real time
  now += sample['ticks'] / 60.0
  post(client, path, sample.merge('commands' => [[0, 2, 0]]), 422)
  post(client, path, sample.merge('choices' => [[1, 'invalid']]), 422)
  post(client, path, sample.merge('ticks' => sample['ticks'] - 1), 422)
  post(client, path, sample.merge('result' => sample['result'].merge('kills' => 10000)), 422)
  check(rankings.list.empty?, 'resultado rejeitado fora do ranking')
  answer = post(client, path, sample.merge('score' => 999999), 200)
  check(answer == sample.fetch('result').merge('score' => sample.fetch('score')), 'pontuação oficial')
  check(rankings.list.one? && rankings.list.first[:score] == sample.fetch('score'), 'resultado aceito no ranking')
  post(client, path, sample, 409)
  expired = open.call
  now += Matches::TTL
  post(client, "/api/partidas/#{expired}/finalizar", sample, 410)
end
puts 'OK: criação, expiração, inconsistências, pontuação e duplicatas.'
