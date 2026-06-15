# frozen_string_literal: true

module Mutations
  # RecordDecision — Admin mutation using the Transactional Outbox Pattern.
  #
  # The SQS message is NOT sent directly here. Instead, a PENDING row is
  # inserted into ruby.outbox_messages inside a DB transaction. OutboxRelayJob
  # (Sidekiq) picks it up and dispatches to SQS, guaranteeing no message is
  # lost even if the process crashes between the DB write and the SQS call.
  class RecordDecision < Mutations::BaseMutation
    description "Record an admin decision on a return request (enqueues to SQS via outbox pattern)"

    argument :id,          ID,     required: true
    argument :status,      String, required: true  # "APPROVED" | "REJECTED"
    argument :admin_notes, String, required: false

    type Types::DecisionResultType

    def resolve(id:, status:, admin_notes: nil)
      payload = {
        requestId:  id.to_i,
        status:     status,
        adminNotes: admin_notes
      }.to_json

      ActiveRecord::Base.transaction do
        OutboxMessage.enqueue!(
          queue_name:     "return-decision-requests",
          payload:        payload,
          aggregate_type: "ReturnRequest",
          aggregate_id:   id.to_s
        )
      end

      { request_id: id, status: "UNDER_REVIEW", message: "Decision queued for processing" }
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end
  end
end
