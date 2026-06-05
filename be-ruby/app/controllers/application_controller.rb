class ApplicationController < ActionController::Base
  # Only allow modern browsers supporting webp images, web push, badges, import maps, CSS nesting, and CSS :has.
  allow_browser versions: :modern

  # Changes to the importmap will invalidate the etag for HTML responses
  stale_when_importmap_changes
end

# Shared base for all REST API controllers under /api/v1
module Api
  class BaseController < ActionController::API
    # CORS — allow requests from the Vite dev server
    before_action :set_cors_headers

    rescue_from StandardError do |e|
      render json: { error: e.message }, status: :internal_server_error
    end

    private

    def set_cors_headers
      response.set_header("Access-Control-Allow-Origin",  request.headers["Origin"] || "*")
      response.set_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
      response.set_header("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept")
    end
  end
end
