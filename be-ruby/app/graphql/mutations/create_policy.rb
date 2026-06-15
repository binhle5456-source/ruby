# frozen_string_literal: true

module Mutations
  class CreatePolicy < Mutations::BaseMutation
    description "Create a new insurance policy (checkout — proxied to Spring Boot)"

    argument :input, Types::CreatePolicyInput, required: true

    type Types::PolicyType

    def resolve(input:)
      spring = Api::SpringBootClient.new
      body = {
        userId:          input.user_id.to_i,
        carId:           input.car_id.to_i,
        packageId:       input.package_id.to_i,
        totalAmountPaid: input.total_amount_paid
      }

      raw = spring.post("/api/v1/policies", body)
      raw["data"] || raw
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end
  end
end
