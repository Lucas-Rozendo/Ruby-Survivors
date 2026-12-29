require 'json'
require 'open3'
require 'securerandom'
require 'thread'
require_relative 'replay_worker'

class MatchError < StandardError
  attr_reader :status, :result
  def initialize(status, message, result = nil)
    @status, @result = status, result
    super(message)
  end
end

class Matches
  RULES = JSON.parse(File.read(File.expand_path('../frontend/src/game/rules.json', __dir__), encoding: 'UTF-8'))
  # Optional on the legacy wire format. Only the competitive contract can enter the queue.
  CONTRACT = { 'mode' => 'competitive', 'rulesVersion' => RULES.fetch('version'), 'engineVersion' => 1 }.freeze
  HZ = RULES.fetch('hz')
  DURATION = RULES.dig('survival', 'duration')
  PROGRESSION = RULES.fetch('progression')
  WEAPONS = RULES.fetch('weapons')
  WEAPON_PATHS = RULES.fetch('weaponEvolution').fetch('paths')
  SKILLS = RULES.fetch('skills')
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
  MAX_PENDING = 64
  MAX_PENDING_BYTES = 16 * 1024 * 1024
  RECEIPT_GRACE = 120
  AIM_STEPS = RULES.dig('combat', 'aimSteps')

  def initialize(rankings: nil, clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) }, seed_source: -> { SecureRandom.random_number(2**32) })
    @rankings = rankings
    @seed_source = seed_source
    @clock, @sessions, @lock = clock, {}, Mutex.new
    @queue, @engine = Queue.new, ReplayWorker.new
    @pending_count = @pending_bytes = @next_cleanup = 0
    @issued_ticket = @retired_ticket = 0
  end

  def start(player, token = nil, class_id = 'mage', metadata: {})
    check_contract(metadata, CONTRACT)
    name = player.is_a?(String) ? player.strip.gsub(/\s+/, ' ') : ''
    unless name.size.between?(1, 24) && name.bytesize <= 72 && !name.match?(/[[:cntrl:]]/)
      raise MatchError.new(422, 'Nome inválido.')
    end
    token ||= SecureRandom.hex(24)
    raise MatchError.new(422, 'Token inválido.') unless token.is_a?(String) && token.match?(/\A[A-Za-z0-9_-]{16,64}\z/)
    raise MatchError.new(422, 'Classe inválida.') unless RULES.fetch('classes').key?(class_id)
    @lock.synchronize do
      now = @clock.call
      cleanup(now)
      raise MatchError.new(503, 'Arena ocupada.') if @sessions.size >= 2048
      id, seed = SecureRandom.hex(16), @seed_source.call
      @sessions[id] = { start: now, expires: now + TTL, seed: seed, player: name, token: token, class_id: class_id,
                        contract: CONTRACT, legacy: !metadata.key?('mode') }
      CONTRACT.merge(id: id, seed: seed, token: token, classId: class_id, config: RULES, expires_in: TTL)
    end
  end

  def submit(id, data)
    entry = JSON.generate(data.slice('ticks', 'commands', 'choices', 'result'))
    @lock.synchronize do
      session = current_session(id)
      check_contract(data, session.fetch(:contract), legacy: session.fetch(:legacy))
      raise MatchError.new(409, 'Partida já finalizada.', session[:done]) if session[:done]
      return queue_status(session) if session[:pending]
      ticks = data['ticks']
      invalid unless ticks.is_a?(Integer) && ticks.between?(1, MAX_TICKS) &&
        ticks <= (@clock.call - session[:start] + 0.1) * HZ
      if @pending_count >= MAX_PENDING || @pending_bytes + entry.bytesize > MAX_PENDING_BYTES
        raise MatchError.new(503, 'Fila de validação cheia. Tente novamente.')
      end
      @issued_ticket += 1
      session[:pending] = @issued_ticket
      session.delete(:error)
      @pending_count += 1
      @pending_bytes += entry.bytesize
      @queue << [id, entry]
      @validator ||= Thread.new { drain_validation_queue }
      queue_status(session)
    end
  end

  def receipt(id)
    @lock.synchronize do
      session = current_session(id)
      return session[:done] if session[:done]
      raise session[:error] if session[:error]
      return queue_status(session) if session[:pending]
      raise MatchError.new(404, 'Resultado ainda não enviado.')
    end
  end

  def self.score(r)
    (r['kills'] - r['bosses']) * 50 + r['seconds'] * 10 + (r['level'] - 1) * 100 +
      r['bosses'] * 1000 + (r['seconds'] == DURATION && r['health'].positive? ? 500 : 0)
  end

  private

  def check_contract(data, contract, legacy: true)
    return if legacy && contract.keys.none? { |key| data.key?(key) }

    contract.each do |key, value|
      raise MatchError.new(422, 'Modo ou versão incompatível.') unless data[key].eql?(value)
    end
  end

  def queue_status(session)
    { status: 'validating', ahead: session.fetch(:pending) - @retired_ticket - 1 }
  end

  def cleanup(now)
    return if now < @next_cleanup && @sessions.size < 2048
    @next_cleanup = now + 30
    @sessions.delete_if { |_, session| !session[:pending] && now >= session[:expires] }
  end

  def current_session(id)
    session = @sessions[id] or raise MatchError.new(404, 'Partida desconhecida.')
    now = @clock.call
    if !session[:pending] && now >= session[:expires]
      @sessions.delete(id)
      raise MatchError.new(410, 'Partida expirada.')
    end
    cleanup(now)
    session
  end

  def drain_validation_queue
    loop do
      id, entry = @queue.pop
      session = @lock.synchronize { @sessions.fetch(id) }
      result = error = nil
      begin
        result = validate_replay(session, JSON.parse(entry)).freeze
        @rankings&.record(session[:token], session[:player], result)
      rescue MatchError => e
        error = e
      rescue StandardError => e
        warn "Falha no validador (#{e.class})"
        error = MatchError.new(503, 'Validador indisponível. Tente novamente.')
      ensure
        @lock.synchronize do
          @retired_ticket = session[:pending]
          session[:pending] = false
          session[:done] = result unless error
          session[:error] = error
          session[:expires] = [session[:expires], @clock.call + RECEIPT_GRACE].max
          @pending_count -= 1
          @pending_bytes -= entry.bytesize
        end
        entry = nil
      end
    end
  ensure
    @engine.close
  end

  def validate_replay(session, data)
    ticks, commands, choices = data.values_at('ticks', 'commands', 'choices')
    validate_events(commands, ticks, [6, 7], ticks, true) do |_, x, y, aim, firing, special, dodge = 0|
      [x, y].all? { |v| v.is_a?(Integer) && (-1..1).cover?(v) } &&
        aim.is_a?(Integer) && aim.between?(0, AIM_STEPS - 1) &&
        [firing, special, dodge].all? { |v| v.is_a?(Integer) && v.between?(0, 1) }
    end
    validate_events(choices, ticks, 2, MAX_CHOICES, false) do |_, id|
      RULES['upgrades'].key?(id) || RULES['reserves'].key?(id) || WEAPONS.key?(id) || WEAPON_PATHS.key?(id) || SKILLS.key?(id)
    end
    result = @engine.call(seed: session[:seed], classId: session[:class_id],
      replay: { ticks: ticks, commands: commands, choices: choices }) or invalid
    invalid unless result['level'] == choices.size + 1
    spent_xp = (1...result['level']).sum { |level| self.class.xp_for_level(level) }
    invalid if spent_xp > (result['kills'] - result['bosses']) * MAX_REGULAR_XP + result['bosses'] * MAX_BOSS_XP
    # Only the server replay can report agility transitions. The submitted result never supplies them.
    position = trace(session[:seed], session[:class_id], ticks, commands, choices, result.delete('agilityTransitions'))
    actual = result.delete('position')
    invalid unless %w[x y].each_with_index.all? { |axis, i| (position[i] - actual[axis]).abs < 0.00001 }
    invalid unless data['result'].is_a?(Hash) && result.all? { |k, v| data['result'][k].eql?(v) }
    result['score'] = self.class.score(result)
    result
  end

  def invalid
    raise MatchError.new(422, 'Registro inconsistente.')
  end

  def validate_events(rows, ticks, width, limit, strict)
    invalid unless rows.is_a?(Array) && rows.size <= limit
    previous = 0
    rows.each do |row|
      invalid unless row.is_a?(Array) && Array(width).include?(row.size) && row.first.is_a?(Integer) &&
        row.first.between?(1, ticks) && row.first >= previous && (!strict || row.first > previous) && yield(*row)
      previous = row.first
    end
  end

  # Replay keyboard transitions, seeded upgrade draws (Mulberry32) and movement independently.
  def trace(seed, class_id, ticks, commands, choices, agility_transitions = [])
    arena = RULES['arena']
    x, y = arena.values_at('startX', 'startY')
    min_x, max_x, min_y, max_y = arena.values_at('minX', 'maxX', 'minY', 'maxY')
    speed, boots_bonus = arena.values_at('speed', 'bootsBonus')
    ranks = RULES['upgrades'].keys.to_h { |id| [id, 0] }
    skill_ranks = SKILLS.keys.to_h { |id| [id, 0] }
    excluded = RULES.fetch('classes').fetch(class_id).fetch('excludedUpgrades')
    class_weapons = RULES.fetch('weaponsByClass').fetch(class_id)
    state = seed ^ 0x9e3779b9
    mask = 0xffffffff
    agility_bonus = RULES.dig('progression', 'rareDrops', 'crystals', 'agility', 'bonus')
    ci = ui = ai = dx = dy = aim = 0
    dodge_config = RULES.dig('combat', 'dodge', class_id)
    dodge_left = dodge_cooldown = 0
    dodge_x = dodge_y = 0.0
    agility_scale = 1
    step_x = step_y = 0
    moving_speed = speed.to_f
    1.upto(ticks) do |tick|
      agility_changed = agility_transitions[ai] == tick
      if agility_changed
        ai += 1
        agility_scale = ai.odd? ? 1 + agility_bonus : 1
      end
      command_changed = commands.dig(ci, 0) == tick
      dodge_requested = false
      if command_changed
        _, dx, dy, aim, _, _, dodge = commands[ci]
        dodge_requested = dodge == 1
        ci += 1
      end
      if command_changed || agility_changed
        distance = moving_speed * agility_scale / HZ / [1, Math.hypot(dx, dy)].max
        step_x, step_y = dx * distance, dy * distance
      end
      dodge_cooldown = [0, dodge_cooldown - 1].max
      if dodge_requested && dodge_cooldown.zero? && dodge_left.zero?
        angle = aim * Math::PI * 2 / AIM_STEPS
        vx, vy = dx.zero? && dy.zero? ? [Math.cos(angle), Math.sin(angle)] : [dx, dy]
        length = Math.hypot(vx, vy)
        dodge_x, dodge_y = vx / length, vy / length
        dodge_left = dodge_config.fetch('durationTicks')
        dodge_cooldown = dodge_config.fetch('cooldownTicks')
      end
      if dodge_left.positive?
        distance = dodge_config.fetch('speed').to_f / HZ / [1, Math.hypot(dodge_x, dodge_y)].max
        x = (x + dodge_x * distance).clamp(min_x, max_x)
        y = (y + dodge_y * distance).clamp(min_y, max_y)
        dodge_left -= 1
      else
        x = (x + step_x).clamp(min_x, max_x)
        y = (y + step_y).clamp(min_y, max_y)
      end
      while choices.dig(ui, 0) == tick
        level = ui + 2
        id = choices[ui][1]
        ui += 1
        if level == EVOLUTION_LEVELS.first
          invalid unless class_weapons.include?(id)
          next
        elsif EVOLUTION_LEVELS.include?(level)
          invalid unless WEAPON_PATHS.key?(id)
          next
        end
        # The first choice is a skill if eligible; the rest prefer ordinary improvements.
        pool = ranks.keys.select do |id|
          upgrade = RULES.fetch('upgrades').fetch(id)
          cap = upgrade.fetch('max')
          cap = upgrade.fetch('lateMax', cap) if level > PROGRESSION.fetch('advancedAt')
          id != 'orbit' && ranks[id] < cap && !excluded.include?(id)
        end
        secondaries = SKILLS.count { |key, skill| skill['slot'] == 'secondary' && skill_ranks[key].positive? }
        secondaries += 1 if ranks['orbit'].positive?
        relics = SKILLS.count { |key, skill| skill['slot'] == 'relic' && skill_ranks[key].positive? }
        skill_pool = SKILLS.keys.select do |key|
          skill = SKILLS.fetch(key)
          skill_ranks[key] < skill.fetch('max') && (skill_ranks[key].positive? ||
            (skill['slot'] == 'secondary' && secondaries < RULES.dig('skillSlots', 'secondary')) ||
            (skill['slot'] == 'relic' && relics < RULES.dig('skillSlots', 'relic')) || skill['slot'] == 'special')
        end
        orbit = RULES.dig('upgrades', 'orbit')
        orbit_cap = orbit.fetch('max')
        orbit_cap = orbit.fetch('lateMax', orbit_cap) if level > PROGRESSION.fetch('advancedAt')
        if ranks['orbit'] < orbit_cap &&
           (ranks['orbit'].positive? || secondaries < RULES.dig('skillSlots', 'secondary'))
          skill_pool.unshift('orbit')
        end
        fallback = RULES.fetch('reserves').keys
        offers = Array.new(3) do |index|
          state = (state + 0x6d2b79f5) & mask
          v = ((state ^ (state >> 15)) * (state | 1)) & mask
          v = (v ^ (v + ((v ^ (v >> 7)) * (v | 61)))) & mask
          options = if !skill_pool.empty? && (index.zero? || pool.empty?)
                      skill_pool
                    else
                      pool.empty? ? fallback : pool
                    end
          options.delete_at(((v ^ (v >> 14)) * options.size) >> 32)
        end
        invalid unless offers.include?(id)
        ranks[id] += 1 if ranks.key?(id)
        skill_ranks[id] += 1 if skill_ranks.key?(id)
        if id == 'boots'
          moving_speed = speed * (1 + ranks['boots'] * boots_bonus)
          distance = moving_speed * agility_scale / HZ / [1, Math.hypot(dx, dy)].max
          step_x, step_y = dx * distance, dy * distance
        end
      end
    end
    [x, y]
  end
end
