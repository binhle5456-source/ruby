# frozen_string_literal: true

module Types
  # ReturnHistoryType — backed by ActiveRecord (ruby.user_return_history).
  # ActiveRecord objects respond to attribute methods directly, so no
  # hash-access helpers are needed here.
  class ReturnHistoryType < Types::BaseObject
    description "A finalised return history record (sourced from ruby.user_return_history via ActiveRecord)"

    field :history_id,       ID,      null: false
    field :user_id,          Integer, null: false
    field :policy_id,        Integer, null: false
    field :car_vin,          String,  null: false
    field :customer_reason,  String,  null: false
    field :current_odometer, Integer, null: false
    field :status,           String,  null: false
    field :created_at,       String,  null: true
    field :request_id,       Integer, null: true

    def created_at
      object.created_at&.iso8601
    end
  end
end
