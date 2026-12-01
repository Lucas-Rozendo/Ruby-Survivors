require 'thread'

class RateLimiter
  def initialize(clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) })
    @clock = clock
    @requests = {}
    @lock = Mutex.new
  end

  def allow?(key, limit:, period: 60)
    @lock.synchronize do
      now = @clock.call
      recent = (@requests[key] ||= []).drop_while { |time| time <= now - period }
      @requests[key] = recent
      return false if recent.size >= limit

      recent << now
      true
    end
  end
end
