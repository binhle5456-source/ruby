# frozen_string_literal: true

module Types
  class CreateVehicleInput < Types::BaseInputObject
    description "Fields required to register a new vehicle"

    argument :vin,                    String,  required: true
    argument :make,                   String,  required: true
    argument :model,                  String,  required: true
    argument :year,                   Integer, required: true
    argument :odometer,               Integer, required: true
    argument :sale_price,             Float,   required: true
    argument :accident_history_count, Integer, required: false, default_value: 0
    argument :has_flood_damage,       Boolean, required: false, default_value: false
    argument :inspection_notes,       String,  required: false
    argument :status,                 String,  required: false, default_value: "AVAILABLE"
  end
end
