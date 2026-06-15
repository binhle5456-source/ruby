# frozen_string_literal: true

module Types
  # Returned by the recordDecision mutation.
  class DecisionResultType < Types::BaseObject
    description "Result of submitting an admin decision on a return request"

    field :request_id, ID,     null: false
    field :status,     String, null: false
    field :message,    String, null: false
  end
end
