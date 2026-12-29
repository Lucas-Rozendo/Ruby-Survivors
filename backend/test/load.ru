require_relative '../app'
abort 'Use node backend/test/load.cjs para executar apenas em loopback.' unless ENV['RUBY_SURVIVORS_LOCAL_LOAD'] == '1'

sample = JSON.parse(File.read(File.join(__dir__, 'fixtures-v16.json'))).find { |row| row.dig('result', 'seconds') == 480 }
offset = 0
clock = -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) + offset }
matches = Matches.new(rankings: RubySurvivorsApi.settings.rankings, clock: clock, seed_source: -> { sample.fetch('seed') })
timings = []

metrics = Module.new
[:trace, :finish, :validate_replay].each do |name|
  next unless Matches.method_defined?(name) || Matches.private_method_defined?(name)
  metrics.define_method(name) do |*args|
    started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    value = super(*args)
    timings << [name.to_s, (Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000]
    value
  end
end
matches.singleton_class.prepend(metrics)
RubySurvivorsApi.set :matches, matches

run lambda { |env|
  # This Rack entry point is for local tests and is excluded from the production image.
  if env['PATH_INFO'] == '/__load/advance' && env['REQUEST_METHOD'] == 'POST'
    offset = Matches::DURATION
    [204, {}, []]
  elsif env['PATH_INFO'] == '/__load/metrics'
    cpu = Process.times
    worker = matches.instance_variable_get(:@engine)&.instance_variable_get(:@process)
    [200, { 'content-type' => 'application/json' }, [JSON.generate(pid: Process.pid, worker_pid: worker&.pid, timings: timings,
      cpu_seconds: cpu.utime + cpu.stime + cpu.cutime + cpu.cstime)]]
  else
    RubySurvivorsApi.call(env)
  end
}
