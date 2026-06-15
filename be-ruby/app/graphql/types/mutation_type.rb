# frozen_string_literal: true

module Types
  class MutationType < Types::BaseObject
    field :create_vehicle,        mutation: Mutations::CreateVehicle
    field :create_policy,         mutation: Mutations::CreatePolicy
    field :submit_return_request, mutation: Mutations::SubmitReturnRequest
    field :record_decision,       mutation: Mutations::RecordDecision
  end
end
