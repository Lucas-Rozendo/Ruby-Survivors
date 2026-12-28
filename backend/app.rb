require 'json'
require 'sinatra/base'
require 'rack/deflater'
require_relative 'matches'
require_relative 'rankings'
require_relative 'rate_limiter'

class RubySurvivorsApi < Sinatra::Base
  class AssetCache
    def initialize(app)
      @app = app
    end

    def call(env)
      status, headers, body = @app.call(env)
      if [200, 206, 304].include?(status) && env['PATH_INFO'].match?(%r{\A/assets/[\w.-]+-[\w-]{8}\.(?:css|js|png)\z})
        headers['cache-control'] = 'public, max-age=31536000, immutable'
      end
      [status, headers, body]
    end
  end

  BUILD_PATH = File.expand_path('../frontend/dist', __dir__)

  set :public_folder, BUILD_PATH
  set :static, true
  set :static_cache_control, [:no_cache]
  use AssetCache
  use Rack::Deflater, include: %w[text/html text/css text/javascript application/javascript application/json], sync: false

  before do
    if request.path_info.start_with?('/api/')
      content_type :json
      cache_control :no_store
      # A sala de competição pode compartilhar um único IP de saída.
      bucket, limit = if request.get? && request.path_info.end_with?('/resultado')
        ['receipt', 1800]
      elsif request.get?
        ['read', 720]
      else
        ['write', 120]
      end
      halt 429, { error: 'Muitas requisições. Aguarde um minuto.' }.to_json unless
        settings.limiter.allow?("#{request.ip}:#{bucket}", limit: limit)
    end
  end

  rankings = Rankings.new
  set :rankings, rankings
  set :matches, Matches.new(rankings: rankings)
  set :limiter, RateLimiter.new

  helpers do
    def queued_result(result)
      ahead = result.fetch(:ahead)
      headers 'Retry-After' => (ahead <= 1 ? '1' : ahead <= 5 ? '2' : '3')
      status 202
      result.to_json
    end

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
    result = settings.matches.start(data['player'], data['token'], data.fetch('classId', 'mage'), metadata: data)
    status 201
    result.to_json
  rescue MatchError => e
    halt e.status, { error: e.message }.to_json
  end

  post '/api/partidas/:id/finalizar' do
    queued_result(settings.matches.submit(params[:id], payload))
  rescue MatchError => e
    halt e.status, { error: e.message, result: e.result }.to_json
  end

  get '/api/partidas/:id/resultado' do
    result = settings.matches.receipt(params[:id])
    result.key?(:ahead) ? queued_result(result) : result.to_json
  rescue MatchError => e
    halt e.status, { error: e.message }.to_json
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
    cache_control :no_cache
    send_file index_file
  end
end

