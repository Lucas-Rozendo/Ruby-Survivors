require 'json'
require 'sinatra/base'
require_relative 'matches'

class RubySurvivorsApi < Sinatra::Base
  BUILD_PATH = File.expand_path('../frontend/dist', __dir__)

  set :public_folder, BUILD_PATH
  set :static, true

  before do
    content_type :json if request.path_info.start_with?('/api/')
  end

  set :matches, Matches.new

  helpers do
    def payload
      halt 415, { error: 'Envie JSON.' }.to_json unless request.media_type == 'application/json'
      raw = request.body.read(262145) || ''
      halt 413, { error: 'Registro muito grande.' }.to_json if raw.bytesize > 262144
      data = JSON.parse(raw, max_nesting: 12)
      halt 422, { error: 'Objeto esperado.' }.to_json unless data.is_a?(Hash)
      data
    rescue JSON::ParserError
      halt 400, { error: 'JSON inválido.' }.to_json
    end
  end

  post '/api/partidas' do
    result = settings.matches.start(payload['player'])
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

  get '/*' do
    index_file = File.join(settings.public_folder, 'index.html')
    halt 404, { error: 'Frontend build not found' }.to_json unless File.file?(index_file)

    send_file index_file
  end
end

