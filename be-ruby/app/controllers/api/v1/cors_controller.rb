# frozen_string_literal: true

module Api
  module V1
    # Handles OPTIONS preflight requests for CORS.
    class CorsController < Api::BaseController
      def preflight
        head :no_content
      end
    end
  end
end
