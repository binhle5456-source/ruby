# frozen_string_literal: true

module Types
  class PolicyType < Types::BaseObject
    description "An insurance policy (sourced from main.policies via Spring Boot)"

    field :id,                  ID,     null: false
    field :user_id,             ID,     null: true
    field :vehicle_id,          ID,     null: true
    field :package_id,          ID,     null: true
    field :status,              String, null: true
    field :coverage_start_date, String, null: true
    field :coverage_end_date,   String, null: true
    field :total_amount_paid,   Float,  null: true

    def id;                  pick("policyId",          "policy_id")               end
    def user_id;             pick("userId",            "user_id")                 end
    def vehicle_id;          pick("carId",             "car_id")                  end
    def package_id;          pick("packageId",         "package_id")              end
    def status;              object["status"]                                      end
    def coverage_start_date; pick("coverageStartDate", "coverage_start_date")&.to_s end
    def coverage_end_date;   pick("coverageEndDate",   "coverage_end_date")&.to_s   end
    def total_amount_paid;   pick("totalAmountPaid",   "total_amount_paid")&.to_f   end

    private

    def pick(*keys)
      keys.lazy.map { |k| object[k] }.find { |v| !v.nil? }
    end
  end
end
