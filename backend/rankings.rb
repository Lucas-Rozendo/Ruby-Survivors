require 'csv'
require 'thread'

class Rankings
  def initialize
    @best = {}
    @sequence = 0
    @lock = Mutex.new
  end

  def record(token, name, result)
    @lock.synchronize do
      @sequence += 1
      entry = {
        token: token, name: name, score: result.fetch('score'), classId: result.fetch('classId', 'mage'),
        seconds: result.fetch('seconds'), kills: result.fetch('kills'),
        level: result.fetch('level'), bosses: result.fetch('bosses'),
        order: @sequence
      }
      current = @best[token]
      if current.nil? || (merit(entry) <=> merit(current)) == 1
        @best[token] = entry
        @snapshot = nil
      end
      public_entry(@best[token])
    end
  end

  def list
    @lock.synchronize do
      @snapshot ||= sorted.map.with_index(1) { |entry, position| public_entry(entry).merge(position: position).freeze }.freeze
    end
  end

  def csv
    rows = list
    CSV.generate(write_headers: true, headers: %w[position name score seconds kills level bosses classId]) do |output|
      rows.each do |entry|
        output << [entry[:position], safe_cell(entry[:name]), entry[:score], entry[:seconds],
                   entry[:kills], entry[:level], entry[:bosses], entry[:classId]]
      end
    end
  end

  def reset
    @lock.synchronize do
      count = @best.size
      @best.clear
      @sequence = 0
      @snapshot = nil
      count
    end
  end

  private

  def merit(entry)
    [entry[:score], entry[:seconds], entry[:kills]]
  end

  def sorted
    @best.values.sort_by { |entry| [-entry[:score], -entry[:seconds], -entry[:kills], entry[:order]] }
  end

  def public_entry(entry)
    entry.reject { |key, _| key == :token || key == :order }
  end

  def safe_cell(value)
    value.match?(/\A\s*[=+\-@]/) ? "'#{value}" : value
  end
end
