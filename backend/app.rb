require 'json'
require 'sinatra/base'
require_relative 'matches'
require_relative 'rankings'
require_relative 'rate_limiter'

class RubySurvivorsApi < Sinatra::Base
  BUILD_PATH = File.expand_path('../frontend/dist', __dir__)

  set :public_folder, BUILD_PATH
  set :static, true

  before do
    if request.path_info.start_with?('/api/')
      content_type :json
      cache_control :no_store
      bucket = request.request_method == 'GET' ? 'read' : 'write'
      # A sala de competição pode compartilhar um único IP de saída.
      limit = bucket == 'read' ? 720 : 120
      halt 429, { error: 'Muitas requisições. Aguarde um minuto.' }.to_json unless
        settings.limiter.allow?("#{request.ip}:#{bucket}", limit: limit)
    end
  end

  rankings = Rankings.new
  set :rankings, rankings
  set :matches, Matches.new(rankings: rankings)
  set :limiter, RateLimiter.new

  helpers do
    def payload(limit = Matches::MAX_REPLAY_BYTES)
      halt 415, { error: 'Envie JSON.' }.to_json unless request.media_type == 'application/json'
      raw = request.body.read(limit + 1) || ''
      halt 413, { error: 'Registro muito grande.' }.to_json if raw.bytesize > limit
      data = JSON.parse(raw, max_nesting: 12)
      halt 422, { error: 'Objeto esperado.' }.to_json unless data.is_a?(Hash)
      data
    rescue JSON::ParserError
      halt 400, { error: 'JSON inválido.' }.to_json
    end

    def require_admin!
      secret = ENV['ADMIN_SECRET'].to_s
      supplied = request.env['HTTP_AUTHORIZATION'].to_s.delete_prefix('Bearer ')
      valid = secret.bytesize >= 16 && supplied.bytesize == secret.bytesize && Rack::Utils.secure_compare(supplied, secret)
      halt 401, { error: 'Acesso administrativo negado.' }.to_json unless valid
    end
  end

  post '/api/partidas' do
    data = payload(Matches::MAX_START_BYTES)
    result = settings.matches.start(data['player'], data['token'], data.fetch('classId', 'mage'))
    status 201
    result.to_json
  rescue MatchError => e
    halt e.status, { error: e.message }.to_json
  end

  post '/api/partidas/:id/finalizar' do
    settings.matches.finish(params[:id], payload).to_json
  rescue MatchError => e
    halt e.status, { error: e.message, result: e.result }.to_json
  end

  get '/api/health' do
    { status: 'ok' }.to_json
  end

  get '/api/ranking' do
    { results: settings.rankings.list }.to_json
  end

  get '/api/ranking/export' do
    require_admin!
    content_type 'text/csv', charset: 'utf-8'
    attachment "ruby-survivors-ranking-#{Time.now.utc.strftime('%Y%m%d-%H%M%S')}.csv"
    settings.rankings.csv
  end

  delete '/api/ranking' do
    require_admin!
    { removed: settings.rankings.reset }.to_json
  end

  get '/*' do
    halt 404, { error: 'Rota de API não encontrada.' }.to_json if request.path_info.start_with?('/api/')
    halt 404 if request.path_info.start_with?('/assets/')
    index_file = File.join(settings.public_folder, 'index.html')
    halt 404, { error: 'Frontend build not found' }.to_json unless File.file?(index_file)

    send_file index_file
  end
end

