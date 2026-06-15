# frozen_string_literal: true

module Types
  class VehicleType < Types::BaseObject
    description "A vehicle in the catalog (sourced from main.cars via Spring Boot)"

    field :id,                    ID,      null: false
    field :vin,                   String,  null: true
    field :make,                  String,  null: true
    field :model,                 String,  null: true
    field :year,                  Integer, null: true
    field :odometer,              Integer, null: true
    field :sale_price,            Float,   null: true
    field :status,                String,  null: true
    field :risk_level,            String,  null: true
    field :thumbnail_url,         String,  null: true
    field :engine_condition,      String,  null: true
    field :accident_history_count, Integer, null: true
    field :has_flood_damage,      Boolean, null: true
    field :inspection_notes,      String,  null: true

    # Spring Boot returns camelCase JSON — resolve each field explicitly from the raw hash.
    def id;                    pick("carId",                "car_id")                 end
    def vin;                   object["vin"]                                           end
    def make;                  object["make"]                                          end
    def model;                 object["model"]                                         end
    def year;                  pick("manufactureYear",      "manufacture_year")        end
    def odometer;              pick("odometerReading",      "odometer_reading")&.to_i  end
    def sale_price;            pick("basePrice",            "base_price")&.to_f        end
    def status;                object["status"]                                        end
    def risk_level;            pick("riskLevel",            "risk_level")              end
    def thumbnail_url;         pick("thumbnailUrl",         "thumbnail_url")           end
    def engine_condition;      pick("engineCondition",      "engine_condition")        end
    def accident_history_count; pick("accidentHistoryCount","accident_history_count")&.to_i end
    def has_flood_damage;      pick("hasFloodDamage",       "has_flood_damage") || false   end
    def inspection_notes;      pick("inspectionNotes",      "inspection_notes")        end

    private

    # Try each key in order; return the first non-nil value.
    def pick(*keys)
      keys.lazy.map { |k| object[k] }.find { |v| !v.nil? }
    end
  end
end
