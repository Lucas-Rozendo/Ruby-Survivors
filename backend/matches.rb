require 'json'
require 'open3'
require 'securerandom'
require 'thread'

class MatchError < StandardError
  attr_reader :status, :result
  def initialize(status, message, result = nil)
    @status, @result = status, result
    super(message)
  end
end

class Matches
  RULES = JSON.parse(File.read(File.expand_path('../frontend/src/game/rules.json', __dir__), encoding: 'UTF-8'))
  HZ = RULES.fetch('hz')
  DURATION = RULES.dig('survival', 'duration')
  PROGRESSION = RULES.fetch('progression')
  WEAPONS = RULES.fetch('weapons')
  WEAPON_PATHS = RULES.fetch('weaponEvolution').fetch('paths')
  EVOLUTION_LEVELS = PROGRESSION.fetch('weaponEvolutionLevels')
  XP_BY_KIND = PROGRESSION.fetch('xpByKind')
  WAVES = RULES.fetch('waves')
  BOSSES = RULES.fetch('bosses')
  MAX_REGULAR_XP = WAVES.flat_map { |wave| wave.fetch('pool') }.map { |kind| XP_BY_KIND.fetch(kind) }.max
  MAX_BOSS_XP = BOSSES.map { |boss| XP_BY_KIND.fetch(boss.fetch('kind')) }.max

  def self.xp_for_level(level)
    early = [level, PROGRESSION.fetch('advancedAt')].min - 1
    late = [0, level - PROGRESSION.fetch('advancedAt')].max
    PROGRESSION.fetch('firstLevelXp') + early + (early**2).div(PROGRESSION.fetch('curveDivisor')) +
      late * PROGRESSION.fetch('advancedStep') + (late**2).div(PROGRESSION.fetch('advancedCurveDivisor'))
  end

  # Bound transport and session time by the XP the scheduled waves could produce.
  MAX_TOTAL_XP = WAVES.each_with_index.sum do |wave, i|
    seconds = (WAVES[i + 1]&.fetch('at') || DURATION) - wave.fetch('at')
    batches = (seconds.to_f / wave.fetch('interval')).ceil + 1
    batches * wave.fetch('count') * wave.fetch('pool').map { |kind| XP_BY_KIND.fetch(kind) }.max
  end + BOSSES.sum { |boss| XP_BY_KIND.fetch(boss.fetch('kind')) }
  MAX_CHOICES = begin
    xp = MAX_TOTAL_XP
    level = 1
    while xp >= (cost = xp_for_level(level))
      xp -= cost
      level += 1
    end
    level - 1
  end
  TTL = DURATION + MAX_CHOICES * RULES.dig('survival', 'choiceSeconds') + RULES.dig('survival', 'sessionGrace')
  MAX_TICKS = HZ * DURATION
  MAX_START_BYTES = 1024
  MAX_REPLAY_BYTES = 768 * 1024
  AIM_STEPS = RULES.dig('combat', 'aimSteps')

  def initialize(rankings: nil, clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) }, seed_source: -> { SecureRandom.random_number(2**32) })
    @rankings = rankings
    @seed_source = seed_source
    @clock, @sessions, @lock, @worker = clock, {}, Mutex.new, Mutex.new
  end

  def start(player, token = nil, class_id = 'mage')
    name = player.is_a?(String) ? player.strip.gsub(/\s+/, ' ') : ''
    unless name.size.between?(1, 24) && name.bytesize <= 72 && !name.match?(/[[:cntrl:]]/)
      raise MatchError.new(422, 'Nome inválido.')
    end
    token ||= SecureRandom.hex(24)
    raise MatchError.new(422, 'Token inválido.') unless token.is_a?(String) && token.match?(/\A[A-Za-z0-9_-]{16,64}\z/)
    raise MatchError.new(422, 'Classe inválida.') unless RULES.fetch('classes').key?(class_id)
    @lock.synchronize do
      now = @clock.call
      @sessions.delete_if { |_, session| now - session[:start] >= TTL }
      raise MatchError.new(503, 'Arena ocupada.') if @sessions.size >= 2048
      id, seed = SecureRandom.hex(16), @seed_source.call
      @sessions[id] = { start: now, seed: seed, player: name, token: token, class_id: class_id, done: false }
      { id: id, seed: seed, token: token, classId: class_id, config: RULES, expires_in: TTL }
    end
  end

  def finish(id, data)
    raise MatchError.new(503, 'Validação ocupada. Tente novamente.') unless @worker.try_lock
    begin
      session = @lock.synchronize do
        s = @sessions[id] or raise MatchError.new(404, 'Partida desconhecida.')
        raise MatchError.new(410, 'Partida expirada.') if @clock.call - s[:start] >= TTL
        raise MatchError.new(409, 'Partida já finalizada.', s[:done]) if s[:done]
        s.dup
      end
      ticks, commands, choices = data.values_at('ticks', 'commands', 'choices')
      invalid unless ticks.is_a?(Integer) && ticks.between?(1, MAX_TICKS)
      invalid if ticks > (@clock.call - session[:start] + 0.1) * HZ
      validate_events(commands, ticks, 6, ticks, true) do |_, x, y, aim, firing, special|
        [x, y].all? { |v| v.is_a?(Integer) && (-1..1).cover?(v) } &&
          aim.is_a?(Integer) && aim.between?(0, AIM_STEPS - 1) &&
          [firing, special].all? { |v| v.is_a?(Integer) && v.between?(0, 1) }
      end
      validate_events(choices, ticks, 2, MAX_CHOICES, false) do |_, id|
        RULES['upgrades'].key?(id) || RULES['reserves'].key?(id) || WEAPONS.key?(id) || WEAPON_PATHS.key?(id)
      end
      position = trace(session[:seed], session[:class_id], ticks, commands, choices)
      output, status = Open3.capture2('node', File.join(__dir__, 'replay.cjs'), stdin_data: JSON.generate(
        seed: session[:seed], classId: session[:class_id], replay: { ticks: ticks, commands: commands, choices: choices }))
      raise MatchError.new(503, 'Validador indisponível.') unless status.success?
      result = JSON.parse(output) or invalid
      invalid unless result['level'] == choices.size + 1
      spent_xp = (1...result['level']).sum { |level| self.class.xp_for_level(level) }
      invalid if spent_xp > (result['kills'] - result['bosses']) * MAX_REGULAR_XP + result['bosses'] * MAX_BOSS_XP
      actual = result.delete('position')
      invalid unless %w[x y].each_with_index.all? { |axis, i| (position[i] - actual[axis]).abs < 0.00001 }
      invalid unless data['result'].is_a?(Hash) && result.all? { |k, v| data['result'][k].eql?(v) }
      result['score'] = self.class.score(result)
      @lock.synchronize do
        raise MatchError.new(410, 'Partida expirada.') unless @sessions.key?(id) && @clock.call - session[:start] < TTL
        @sessions[id][:done] = result.freeze
      end
      @rankings&.record(session[:token], session[:player], result)
      result
    rescue Errno::ENOENT
      raise MatchError.new(503, 'Validador indisponível.')
    ensure
      @worker.unlock
    end
  end

  def self.score(r)
    (r['kills'] - r['bosses']) * 50 + r['seconds'] * 10 + (r['level'] - 1) * 100 +
      r['bosses'] * 1000 + (r['seconds'] == DURATION && r['health'].positive? ? 500 : 0)
  end

  private

  def invalid
    raise MatchError.new(422, 'Registro inconsistente.')
  end

  def validate_events(rows, ticks, width, limit, strict)
    invalid unless rows.is_a?(Array) && rows.size <= limit
    previous = 0
    rows.each do |row|
      invalid unless row.is_a?(Array) && row.size == width && row.first.is_a?(Integer) &&
        row.first.between?(1, ticks) && row.first >= previous && (!strict || row.first > previous) && yield(*row)
      previous = row.first
    end
  end

  # Replay keyboard transitions, seeded upgrade draws (Mulberry32) and movement independently.
  def trace(seed, class_id, ticks, commands, choices)
    arena = RULES['arena']
    x, y = arena.values_at('startX', 'startY')
    ranks = RULES['upgrades'].keys.to_h { |id| [id, 0] }
    excluded = RULES.fetch('classes').fetch(class_id).fetch('excludedUpgrades')
    class_weapons = RULES.fetch('weaponsByClass').fetch(class_id)
    weapon = class_weapons.first
    state = seed ^ 0x9e3779b9
    mask = 0xffffffff
    ci = ui = dx = dy = 0
    1.upto(ticks) do |tick|
      if commands.dig(ci, 0) == tick
        _, dx, dy = commands[ci]
        ci += 1
      end
      distance = arena['speed'] * (1 + ranks['boots'] * arena.fetch('bootsBonus')) / HZ / [1, Math.hypot(dx, dy)].max
      x = (x + dx * distance).clamp(arena['minX'], arena['maxX'])
      y = (y + dy * distance).clamp(arena['minY'], arena['maxY'])
      while choices.dig(ui, 0) == tick
        level = ui + 2
        id = choices[ui][1]
        ui += 1
        if level == EVOLUTION_LEVELS.first
          invalid unless class_weapons.include?(id)
          weapon = id
          next
        elsif EVOLUTION_LEVELS.include?(level)
          invalid unless WEAPON_PATHS.key?(id)
          next
        end
        weapon_excluded = WEAPONS.fetch(weapon).fetch('excludedUpgrades')
        pool = ranks.keys.select do |id|
          upgrade = RULES.fetch('upgrades').fetch(id)
          cap = upgrade.fetch('max')
          cap = upgrade.fetch('lateMax', cap) if level > PROGRESSION.fetch('advancedAt')
          ranks[id] < cap && !excluded.include?(id) && !weapon_excluded.include?(id)
        end
        fallback = RULES.fetch('reserves').keys
        offers = Array.new(3) do
          state = (state + 0x6d2b79f5) & mask
          v = ((state ^ (state >> 15)) * (state | 1)) & mask
          v = (v ^ (v + ((v ^ (v >> 7)) * (v | 61)))) & mask
          options = pool.empty? ? fallback : pool
          options.delete_at(((v ^ (v >> 14)) * options.size) >> 32)
        end
        invalid unless offers.include?(id)
        ranks[id] += 1 if ranks.key?(id)
      end
    end
    [x, y]
  end
end
