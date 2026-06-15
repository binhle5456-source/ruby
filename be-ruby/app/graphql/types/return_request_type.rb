# frozen_string_literal: true

module Types
  class ReturnRequestType < Types::BaseObject
    description "A vehicle return request (sourced from main.return_requests via Spring Boot)"

    field :id,                      ID,      null: false
    field :policy_id,               ID,      null: true
    field :customer_reason,         String,  null: true
    field :return_odometer_reading, Integer, null: true
    field :status,                  String,  null: true
    field :admin_notes,             String,  null: true
    field :processed_at,            String,  null: true
    field :created_at,              String,  null: true
    field :urgency_score,           Integer, null: true
    field :days_elapsed,            Integer, null: true

    def id;                      pick("id", "requestId", "request_id")                   end
    def policy_id;               pick("policyId",            "policy_id")               end
    def customer_reason;         pick("customerReason",       "customer_reason")         end
    def return_odometer_reading; pick("returnOdometerReading","return_odometer_reading")&.to_i end
    def status;                  object["status"]                                        end
    def admin_notes;             pick("adminNotes",           "admin_notes")             end
    def processed_at;            pick("processedAt",          "processed_at")&.to_s     end
    def created_at;              pick("createdAt",            "created_at")&.to_s       end
    def urgency_score;           pick("urgencyScore",         "urgency_score")&.to_i    end
    def days_elapsed;            pick("daysElapsed",          "days_elapsed")&.to_i     end

    private

    def pick(*keys)
      keys.lazy.map { |k| object[k] }.find { |v| !v.nil? }
    end
  end
end
