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

      # POST /api/v1/vehicles  — proxies to Spring Boot for real persistence
      # Spring Boot creates the car in main.cars and auto-generates 3 insurance packages.
      def create
        vehicle_params = params.require(:vehicle).permit(
          :vin, :make, :model, :year, :odometer, :sale_price,
          :accident_history_count, :has_flood_damage, :inspection_notes, :status
        )

        # Build the payload matching CreateVehicleRequest on the Spring Boot side
        body = {
          vin:                  vehicle_params[:vin],
          make:                 vehicle_params[:make],
          model:                vehicle_params[:model],
          year:                 vehicle_params[:year].to_i,
          odometer:             vehicle_params[:odometer].to_i,
          salePrice:            vehicle_params[:sale_price].to_f,
          accidentHistoryCount: vehicle_params[:accident_history_count].to_i,
          hasFloodDamage:       vehicle_params[:has_flood_damage] == "true",
          inspectionNotes:      vehicle_params[:inspection_notes],
          status:               vehicle_params[:status] || "AVAILABLE"
        }.compact

        data = spring.post("/api/v1/vehicles", body)
        render json: data, status: :created
      rescue ActionController::ParameterMissing => e
        render json: { error: e.message }, status: :bad_request
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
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
