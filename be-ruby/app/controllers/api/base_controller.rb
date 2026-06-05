# frozen_string_literal: true

module Api
  class BaseController < ActionController::API
    # CORS — allow requests from the Vite dev server
    before_action :set_cors_headers

    rescue_from StandardError do |e|
      render json: { error: e.message }, status: :internal_server_error
    end

    private

    def spring
      @spring ||= Api::SpringBootClient.new
    end

    def set_cors_headers
      response.set_header("Access-Control-Allow-Origin",  request.headers["Origin"] || "*")
      response.set_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
      response.set_header("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept")
    end
  end
end
