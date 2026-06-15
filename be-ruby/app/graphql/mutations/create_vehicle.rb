# frozen_string_literal: true

module Mutations
  class CreateVehicle < Mutations::BaseMutation
    description "Register a new vehicle in the catalog (proxied to Spring Boot)"

    argument :input, Types::CreateVehicleInput, required: true

    type Types::VehicleType

    def resolve(input:)
      spring = Api::SpringBootClient.new
      body = {
        vin:                  input.vin,
        make:                 input.make,
        model:                input.model,
        year:                 input.year,
        odometer:             input.odometer,
        salePrice:            input.sale_price,
        accidentHistoryCount: input.accident_history_count,
        hasFloodDamage:       input.has_flood_damage,
        inspectionNotes:      input.inspection_notes,
        status:               input.status
      }.compact

      raw = spring.post("/api/v1/vehicles", body)
      raw["data"] || raw
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end
  end
end
