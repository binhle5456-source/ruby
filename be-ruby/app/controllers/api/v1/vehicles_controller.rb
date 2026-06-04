# frozen_string_literal: true

module Api
  module V1
    # Vehicles controller — mirrors the main.cars table structure.
    # All actions currently return mock data; real DB logic will be added later.
    class VehiclesController < ApplicationController
      # GET /api/v1/vehicles
      def index
        render json: {
          data: mock_vehicles,
          meta: { total: mock_vehicles.size, page: 1, per_page: 20 }
        }
      end

      # GET /api/v1/vehicles/:id
      def show
        vehicle = mock_vehicles.find { |v| v[:car_id].to_s == params[:id].to_s }
        if vehicle
          render json: { data: vehicle }
        else
          render json: { error: "Vehicle not found" }, status: :not_found
        end
      end

      # POST /api/v1/vehicles
      def create
        # TODO: persist to main.cars via ActiveRecord
        new_vehicle = vehicle_params_to_mock.merge(
          car_id:      SecureRandom.uuid,
          status:      "AVAILABLE",
          created_at:  Time.current.iso8601,
          updated_at:  Time.current.iso8601
        )
        render json: { data: new_vehicle, message: "Vehicle created (mock)" }, status: :created
      end

      # PATCH/PUT /api/v1/vehicles/:id
      def update
        # TODO: persist changes to main.cars
        render json: { data: { car_id: params[:id], updated: true }, message: "Vehicle updated (mock)" }
      end

      private

      # ── Mock dataset — shape mirrors main.cars columns ──────────
      def mock_vehicles
        [
          {
            car_id:                 1,
            vin:                    "1HGBH41JXMN109186",
            make:                   "Toyota",
            model:                  "Camry",
            manufacture_year:       2021,
            odometer_reading:       42300,
            base_price:             "23900.00",
            accident_history_count: 0,
            has_flood_damage:       false,
            inspection_notes:       "One-owner, full service history. Non-smoker.",
            status:                 "AVAILABLE",
            created_at:             "2025-11-01T09:00:00Z",
            updated_at:             "2025-11-01T09:00:00Z"
          },
          {
            car_id:                 2,
            vin:                    "2T1BURHE0JC026868",
            make:                   "Honda",
            model:                  "Civic",
            manufacture_year:       2020,
            odometer_reading:       67500,
            base_price:             "17500.00",
            accident_history_count: 0,
            has_flood_damage:       false,
            inspection_notes:       "Regularly maintained, stamped service book.",
            status:                 "AVAILABLE",
            created_at:             "2025-10-12T11:00:00Z",
            updated_at:             "2025-10-12T11:00:00Z"
          },
          {
            car_id:                 3,
            vin:                    "3VWF17AT5FM010981",
            make:                   "BMW",
            model:                  "3 Series",
            manufacture_year:       2019,
            odometer_reading:       89200,
            base_price:             "29800.00",
            accident_history_count: 1,
            has_flood_damage:       false,
            inspection_notes:       "Minor driver seat wear. Sport package fitted.",
            status:                 "AVAILABLE",
            created_at:             "2025-09-20T14:00:00Z",
            updated_at:             "2025-09-20T14:00:00Z"
          },
          {
            car_id:                 4,
            vin:                    "5XXGN4A79FG437669",
            make:                   "Ford",
            model:                  "F-150",
            manufacture_year:       2017,
            odometer_reading:       142800,
            base_price:             "21500.00",
            accident_history_count: 0,
            has_flood_damage:       false,
            inspection_notes:       "High-mileage work truck, engine recently serviced.",
            status:                 "AVAILABLE",
            created_at:             "2025-08-05T08:00:00Z",
            updated_at:             "2025-08-05T08:00:00Z"
          },
          {
            car_id:                 5,
            vin:                    "7FARBH41JXMN109ZZ",
            make:                   "Mercedes-Benz",
            model:                  "C-Class",
            manufacture_year:       2022,
            odometer_reading:       28900,
            base_price:             "41500.00",
            accident_history_count: 0,
            has_flood_damage:       false,
            inspection_notes:       "Nearly-new, AMG Sport package, eligible for 7-Day Return.",
            status:                 "AVAILABLE",
            created_at:             "2025-11-15T10:00:00Z",
            updated_at:             "2025-11-15T10:00:00Z"
          }
        ]
      end

      def vehicle_params_to_mock
        {
          vin:                    params.dig(:vehicle, :vin),
          make:                   params.dig(:vehicle, :make),
          model:                  params.dig(:vehicle, :model),
          manufacture_year:       params.dig(:vehicle, :year),
          odometer_reading:       params.dig(:vehicle, :odometer),
          base_price:             params.dig(:vehicle, :sale_price),
          accident_history_count: 0,
          has_flood_damage:       false,
          inspection_notes:       params.dig(:vehicle, :inspection_notes),
          status:                 "AVAILABLE"
        }
      end
    end
  end
end
