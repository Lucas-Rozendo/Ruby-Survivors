workers 0
threads 1, 5
bind "tcp://0.0.0.0:#{ENV.fetch('PORT', 4567)}"
rackup File.expand_path('config.ru', __dir__)
