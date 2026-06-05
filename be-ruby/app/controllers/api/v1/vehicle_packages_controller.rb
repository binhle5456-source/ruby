# frozen_string_literal: true

module Api
  module V1
    # GET /api/v1/vehicles/:vehicle_id/packages
    # Proxies to Spring Boot which owns main.insurance_packages.
    class VehiclePackagesController < Api::BaseController
      def index
        data = spring.get("/api/v1/vehicles/#{params[:vehicle_id]}/packages")
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end
    end
  end
end
