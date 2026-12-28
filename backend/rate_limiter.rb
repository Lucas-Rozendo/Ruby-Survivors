require 'thread'

class RateLimiter
  def initialize(clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) })
    @clock = clock
    @requests = {}
    @lock = Mutex.new
    @next_cleanup = 0
  end

  def allow?(key, limit:, period: 60)
    @lock.synchronize do
      now = @clock.call
      if now >= @next_cleanup
        @requests.delete_if { |_, (times, window)| times.last <= now - window }
        @next_cleanup = now + 60
      end
      recent = (@requests[key]&.first || []).drop_while { |time| time <= now - period }
      return false if recent.size >= limit

      recent << now
      @requests[key] = [recent, period]
      true
    end
  end
end
