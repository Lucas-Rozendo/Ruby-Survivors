require 'json'
require 'sinatra/base'

class RubySurvivorsApi < Sinatra::Base
  BUILD_PATH = File.expand_path('../frontend/dist', __dir__)

  set :public_folder, BUILD_PATH
  set :static, true

  before do
    content_type :json if request.path_info.start_with?('/api/')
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

