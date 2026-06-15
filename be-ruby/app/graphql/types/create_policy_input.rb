# frozen_string_literal: true

module Types
  class CreatePolicyInput < Types::BaseInputObject
    description "Fields required to create a new insurance policy (checkout)"

    argument :user_id,          ID,    required: true
    argument :car_id,           ID,    required: true
    argument :package_id,       ID,    required: true
    argument :total_amount_paid, Float, required: true
  end
end
