# frozen_string_literal: true

module Types
  class InsurancePackageType < Types::BaseObject
    description "An insurance package for a vehicle (sourced from main.insurance_packages via Spring Boot)"

    field :id,                    ID,      null: false
    field :vehicle_id,            ID,      null: true
    field :tier,                  String,  null: true
    field :monthly_premium,       Float,   null: true
    field :coverage_limit,        Float,   null: true
    field :includes_return_policy, Boolean, null: true
    field :return_window_days,    Integer, null: true
    field :return_mileage_limit,  Integer, null: true
    field :is_enabled,            Boolean, null: true

    def id;                     pick("packageId",             "package_id")           end
    def vehicle_id;             pick("carId",                 "car_id", "vehicleId")  end
    def tier;                   object["tier"]                                         end
    def monthly_premium;        pick("premiumPrice",          "premium_price")&.to_f  end
    def coverage_limit;         pick("coverageLimit",         "coverage_limit")&.to_f end
    def includes_return_policy; pick("hasReturnPolicyBenefit","has_return_policy_benefit") || false end
    def return_window_days;     pick("allowedReturnDays",     "allowed_return_days")&.to_i end
    def return_mileage_limit;   pick("allowedReturnMaxKm",    "allowed_return_max_km")&.to_i end
    def is_enabled;             pick("isActive",              "is_active") != false   end

    private

    def pick(*keys)
      keys.lazy.map { |k| object[k] }.find { |v| !v.nil? }
    end
  end
end
