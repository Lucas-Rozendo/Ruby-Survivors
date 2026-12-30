ENV['RACK_ENV'] = 'test'
require_relative '../app'
require 'rack/mock'

def check(value, label)
  raise "Falha: #{label}" unless value
end

def post(client, path, data, expected)
  response = client.post(path, 'CONTENT_TYPE' => 'application/json', input: JSON.generate(data))
  if response.status == 202
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + 30
    while response.status == 202 && Process.clock_gettime(Process::CLOCK_MONOTONIC) < deadline
      sleep 0.01
      response = client.get(path.sub(/finalizar\z/, 'resultado'))
    end
  end
  check(response.status == expected, "#{path} HTTP #{response.status}, esperado #{expected}")
  JSON.parse(response.body)
end

samples = JSON.parse(File.read(File.join(__dir__, 'fixtures-v16.json')))
samples.each do |sample|
  now = 1000.0
  rankings = Rankings.new
  RubySurvivorsApi.set :rankings, rankings
  RubySurvivorsApi.set :limiter, RateLimiter.new(clock: -> { now })
  RubySurvivorsApi.set :matches, Matches.new(rankings: rankings, clock: -> { now }, seed_source: -> { sample.fetch('seed') })
  client = Rack::MockRequest.new(RubySurvivorsApi)
  class_id = sample.fetch('result').fetch('classId')
  open = lambda do
    session = post(client, '/api/partidas', { player: 'Jogador', token: 'player_token_123456', classId: class_id }, 201)
    check(session['classId'] == class_id, 'classe vinculada à sessão')
    session['id']
  end
  post(client, '/api/partidas', { player: '' }, 422)
  post(client, '/api/partidas', { player: 'Mago', token: 'curto' }, 422)
  post(client, '/api/partidas', { player: 'Mago', classId: 'inválida' }, 422)
  if sample == samples.first
    meta = Matches::CONTRACT
    post(client, '/api/partidas', meta.merge('player' => 'Arqueiro', 'classId' => 'archer'), 422)
    offline = meta.merge('mode' => 'adventure')
    post(client, '/api/partidas', offline.merge('player' => 'Teste', 'classId' => class_id), 422)
    post(client, '/api/partidas/local/finalizar', sample.merge(offline), 404)
    post(client, '/api/partidas/local/finalizar', sample.merge(meta), 404)
    check(rankings.list.empty?, 'sem sessão oficial, sem classificação')
    session = post(client, '/api/partidas', meta.merge('player' => 'Teste', 'classId' => class_id), 201)
    check(session.slice(*meta.keys) == meta, 'contrato competitivo')
    now += sample['ticks'] / Matches::HZ.to_f
    endpoint = "/api/partidas/#{session.fetch('id')}/finalizar"
    post(client, endpoint, sample, 422)
    [meta.merge('mode' => 'adventure'), meta.merge('rulesVersion' => 12),
     meta.merge('engineVersion' => 2), meta.except('mode')].each do |wrong|
      post(client, '/api/partidas', wrong.merge('player' => 'Teste'), 422)
      post(client, endpoint, sample.merge(wrong), 422)
    end
    check(rankings.list.empty?, 'partida incompatível fora do ranking')
    check(post(client, endpoint, sample.merge(meta), 200)['score'] == sample.fetch('score'), 'contrato aceito')
    rankings.reset
  end
  id = open.call
  path = "/api/partidas/#{id}/finalizar"
  post(client, '/api/partidas/ausente/finalizar', sample, 404)
  post(client, path, sample, 422) # faster than real time
  now += sample['ticks'] / Matches::HZ.to_f
  post(client, path, sample.merge('commands' => [[1, 2, 0, 0, 1, 0]]), 422)
  post(client, path, sample.merge('commands' => [[1, 0, 0, Matches::AIM_STEPS, 1, 0]]), 422)
  post(client, path, sample.merge('commands' => [[1, 0, 0, 0, 2, 0]]), 422)
  post(client, path, sample.merge('commands' => [[1, 0, 0, 0, 1, 2]]), 422)
  post(client, path, sample.merge('commands' => [[1, 0, 0, 0, 1, 0, 2]]), 422)
  post(client, path, sample.merge('commands' => [[1, 0, 0, 0, 1, 0, nil]]), 422)
  if sample['result']['health'].zero? && class_id == 'mage'
    redirected = sample.fetch('commands').map { |tick, x, y, aim, firing, special| [tick, x, y, (aim + Matches::AIM_STEPS / 2) % Matches::AIM_STEPS, firing, special] }
    post(client, path, sample.merge('commands' => redirected), 422)
  end
  post(client, path, sample.merge('choices' => [[1, 'invalid']]), 422)
  if sample['result']['seconds'] == Matches::DURATION
    now += 1
    post(client, path, sample.merge('ticks' => Matches::DURATION * Matches::HZ + 1), 422)
  end
  post(client, path, sample.merge('ticks' => sample['ticks'] - 1), 422)
  post(client, path, sample.merge('result' => sample['result'].merge('kills' => 10000)), 422)
  if class_id == 'knight'
    post(client, path, sample.merge('classId' => 'mage', 'result' => sample['result'].merge('classId' => 'mage')), 422)
    first_tick = sample.fetch('choices').first.fetch(0)
    post(client, path, sample.merge('choices' => [[first_tick, 'double']]), 422)
  end
  check(rankings.list.empty?, 'resultado rejeitado fora do ranking')
  answer = post(client, path, sample.merge('score' => 999999, 'agilityTransitions' => [1]), 200)
  check(answer == sample.fetch('result').merge('score' => sample.fetch('score')), 'pontuação oficial')
  check(rankings.list.one? && rankings.list.first[:score] == sample.fetch('score'), 'resultado aceito no ranking')
  check(rankings.list.first[:classId] == class_id, 'classe do ranking')
  duplicate = post(client, path, sample, 409)
  check(duplicate.fetch('result') == answer && rankings.list.one?, 'reenvio conserva recibo e ranking')
  recovered = client.get(path.sub(/finalizar\z/, 'resultado'))
  check(recovered.status == 200 && JSON.parse(recovered.body) == answer, 'recuperação do recibo')
  now = now.ceil
  expired = open.call
  now += Matches::TTL
  post(client, "/api/partidas/#{expired}/finalizar", sample, 410)
end
raw, error, process = Open3.capture3('node', File.join(__dir__, 'manual.cjs'), '--fixtures')
check(process.success?, "replays com esquiva: #{error}")
JSON.parse(raw).each do |sample|
  class_id = sample.dig('result', 'classId')
  now = 1000.0
  rankings = Rankings.new
  matches = Matches.new(rankings: rankings, clock: -> { now }, seed_source: -> { sample['seed'] })
  expected_position = sample.fetch('position')
  actual_position = matches.send(:trace, sample['seed'], class_id, sample['ticks'], sample['commands'], sample['choices'])
  check(%w[x y].each_with_index.all? { |axis, i| (actual_position[i] - expected_position[axis]).abs < 0.00001 },
        'paridade Ruby/TS da esquiva')
  RubySurvivorsApi.set :rankings, rankings
  RubySurvivorsApi.set :matches, matches
  RubySurvivorsApi.set :limiter, RateLimiter.new(clock: -> { now })
  client = Rack::MockRequest.new(RubySurvivorsApi)
  session = post(client, '/api/partidas', Matches::CONTRACT.merge('player' => 'Esquiva', 'classId' => class_id), 201)
  path = "/api/partidas/#{session.fetch('id')}/finalizar"
  now += sample['ticks'] / Matches::HZ.to_f
  payload = sample.merge(Matches::CONTRACT)
  invalid_commands = sample['commands'].map(&:dup)
  invalid_commands[0][6] = 2
  post(client, path, payload.merge('commands' => invalid_commands), 422)
  answer = post(client, path, payload, 200)
  check(answer.except('score') == sample.fetch('result') && rankings.list.one?, 'replay de esquiva validado')
end
check(Matches::DURATION == 480 && Matches::MAX_TICKS == 28_800 && Matches::MAX_CHOICES >= 30, 'duração e escolhas')
check(Matches::TTL == 540 + Matches::MAX_CHOICES * 8, 'prazo inclui escolhas avançadas')
check([20, 30, 40].map { |level| Matches.xp_for_level(level) } == [44, 72, 117], 'curva avançada')
check(Matches.score('kills' => 100, 'seconds' => 480, 'level' => 31, 'bosses' => 0, 'health' => 1) == 13_300,
      'pontuação sem teto no nível 20')
advanced_replay = <<~'JS'
  const { createMatch, advance, choose } = require('./build/match.js')
  const { xpForLevel } = require('./build/combat.js')
  const { weaponsByClass } = require('./build/rules.json')
  const curve = Array.from({ length: 40 }, (_, i) => xpForLevel(i + 1))
  const builds = Object.entries(weaponsByClass).flatMap(([classId, ids]) => ids.map(weapon => {
    const match = createMatch(3, classId)
    const choices = []
    match.combat.xp = curve.slice(0, 36).reduce((a, b) => a + b)
    advance(match, { x: 0, y: 0 })
    while (match.combat.offers.length) {
      const { level, offers } = match.combat
      const id = level === 10 ? weapon : level === 20 ? 'weaponReach'
        : level === 30 ? 'weaponTempo' : level < 10 && offers.find(id => ['double', 'pierce', 'arc'].includes(id))
          || (offers.includes('power') ? 'power' : offers[0])
      choices.push([match.tick, id])
      if (!choose(match, id)) throw Error('invalid choice')
    }
    return { classId, weapon, choices }
  }))
  console.log(JSON.stringify({ curve, builds }))
JS
raw, status = Open3.capture2('node', '-e', advanced_replay, chdir: File.expand_path('..', __dir__))
check(status.success?, 'geração das escolhas avançadas')
advanced = JSON.parse(raw)
check(advanced.fetch('curve') == (1..40).map { |level| Matches.xp_for_level(level) }, 'paridade da curva TS/Ruby')
advanced.fetch('builds').each do |sample|
  class_id, weapon, choices = sample.values_at('classId', 'weapon', 'choices')
  check(choices.size == 36 && choices[8][1] == weapon, 'escolha da arma no nível 10')
  matches = Matches.new
  position = matches.send(:trace, 3, class_id, 1, [], choices)
  check(position == Matches::RULES.fetch('arena').values_at('startX', 'startY'), 'Ruby reproduz escolhas no mesmo tick')
  other_class = class_id == 'mage' ? 'knight' : 'mage'
  wrong_weapon = Matches::RULES.dig('weaponsByClass', other_class).first
  invalid_choices = { 0 => weapon, 8 => wrong_weapon, 18 => weapon, 28 => 'power' }
  converted = Matches::WEAPONS.fetch(weapon).fetch('conversions').keys
  unless converted.empty?
    check(choices.first(8).any? { |_, id| converted.include?(id) }, 'upgrade convertido adquirido antes da troca')
  end
  invalid_choices.each do |index, invalid_choice|
    altered = choices.map(&:dup)
    altered[index][1] = invalid_choice
    begin
      matches.send(:trace, 3, class_id, 1, [], altered)
      raise 'Falha: evolução incompatível aceita'
    rescue MatchError => e
      check(e.status == 422, 'Ruby rejeita evolução alterada')
    end
  end
end
max_input = Array.new(Matches::DURATION * Matches::HZ) { |i| [i + 1, -1, -1, Matches::AIM_STEPS - 1, i % 2, 1] }
max_choices = Array.new(Matches::MAX_CHOICES) { [Matches::MAX_TICKS, 'critPower'] }
check(JSON.generate(commands: max_input, choices: max_choices).bytesize < Matches::MAX_REPLAY_BYTES,
      'limite aceita 480 s de comandos e escolhas')
client = Rack::MockRequest.new(RubySurvivorsApi)
{ '/api/partidas' => Matches::MAX_START_BYTES,
  '/api/partidas/ausente/finalizar' => Matches::MAX_REPLAY_BYTES }.each do |route, limit|
  oversize = client.post(route, 'CONTENT_TYPE' => 'application/json', input: 'x' * (limit + 1))
  check(oversize.status == 413, 'proteção de tamanho do payload')
end
puts 'OK: criação, expiração, inconsistências, pontuação e duplicatas.'
