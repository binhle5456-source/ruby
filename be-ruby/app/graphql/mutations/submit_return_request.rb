# frozen_string_literal: true

module Mutations
  class SubmitReturnRequest < Mutations::BaseMutation
    description "Submit a new vehicle return request (proxied to Spring Boot)"

    argument :input, Types::SubmitReturnRequestInput, required: true

    field :request_id, ID,     null: false
    field :message,    String, null: false

    def resolve(input:)
      spring = Api::SpringBootClient.new
      body = {
        policyId:       input.policy_id.to_i,
        customerReason: input.customer_reason,
        returnOdometer: input.return_odometer,
        photoUrls:      input.photo_urls || []
      }

      raw = spring.post("/api/v1/return_requests", body)
      inner = raw["data"] || raw
      request_id = inner["id"] || inner["requestId"] || inner["request_id"] || ""

      { request_id: request_id.to_s, message: raw["message"] || "Return request submitted" }
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end
  end
end
