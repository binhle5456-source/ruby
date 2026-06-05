# frozen_string_literal: true

module Api
  module V1
    # Vehicles controller — proxies to Spring Boot (assurant-vehicle) for read operations.
    # Spring Boot owns main.cars + main.insurance_packages.
    # Mutations are mocked — real logic implemented in Spring Boot later.
    class VehiclesController < Api::BaseController
      # GET /api/v1/vehicles
      def index
        data = spring.get("/api/v1/vehicles", request.query_parameters)
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # GET /api/v1/vehicles/:id
      def show
        data = spring.get("/api/v1/vehicles/#{params[:id]}")
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # POST /api/v1/vehicles  — mock
      def create
        render json: {
          data: {
            car_id:           SecureRandom.uuid,
            vin:              params.dig(:vehicle, :vin),
            make:             params.dig(:vehicle, :make),
            model:            params.dig(:vehicle, :model),
            manufacture_year: params.dig(:vehicle, :year),
            odometer_reading: params.dig(:vehicle, :odometer),
            base_price:       params.dig(:vehicle, :sale_price),
            status:           "AVAILABLE",
            created_at:       Time.current.iso8601,
            updated_at:       Time.current.iso8601
          },
          message: "Vehicle created (mock — real logic in Spring Boot)"
        }, status: :created
      end

      # PUT/PATCH /api/v1/vehicles/:id  — mock
      def update
        render json: {
          data:    { car_id: params[:id], updated: true },
          message: "Vehicle updated (mock — real logic in Spring Boot)"
        }
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end
    end
  end
end
