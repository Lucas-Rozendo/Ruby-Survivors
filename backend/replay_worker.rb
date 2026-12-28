require 'open3'
require 'timeout'

# Owned by the validation thread. The worker loads the deterministic engine once.
class ReplayWorker
  class Unavailable < StandardError; end
  TIMEOUT = 25

  def call(job)
    Timeout.timeout(TIMEOUT) do
      @input, @output, @process = Open3.popen2('node', File.join(__dir__, 'replay.cjs'), '--worker') unless @process
      @input.puts(JSON.generate(job))
      @input.flush
      response = @output.gets
      raise Unavailable unless response
      JSON.parse(response)
    end
  rescue SystemCallError, IOError, Timeout::Error, JSON::ParserError, Unavailable
    close
    raise Unavailable
  end

  def close
    @input&.close
    @output&.close
    begin
      Process.kill('KILL', @process.pid) if @process&.alive?
    rescue Errno::ESRCH
      # The child already exited.
    end
    @process&.join
    @input = @output = @process = nil
  end
end
