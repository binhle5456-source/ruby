# frozen_string_literal: true

require "aws-sdk-sqs"
require "json"

module Sqs
  # SqsPublisher — low-level SQS client wrapper.
  #
  # Two public methods:
  #
  #   publish_decision_request(...)
  #     DEPRECATED — kept for backward compatibility only.
  #     All new code should use Outbox::OutboxWriter.enqueue instead,
  #     which writes to ruby.outbox_messages inside the caller's DB transaction.
  #     OutboxRelayJob then calls publish_raw to do the actual SQS dispatch.
  #
  #   publish_raw(queue_name:, message_body:, idempotency_key:)
  #     Called exclusively by OutboxRelayJob.
  #     Sends the message body to SQS with idempotency_key as a custom
  #     message attribute for consumer-side tracing/deduplication.
  #     NOTE: queues are standard (not FIFO), so MessageDeduplicationId
  #     is NOT used.
  #
  class SqsPublisher
    def initialize
      @client = Aws::SQS::Client.new(
        endpoint:          ENV.fetch("SQS_ENDPOINT_URL", "http://localhost:4566"),
        region:            ENV.fetch("AWS_REGION", "us-east-1"),
        access_key_id:     "test",
        secret_access_key: "test"
      )
    end

    # Sends a raw payload to a standard SQS queue.
    # idempotency_key is attached as a custom message attribute so consumers
    # can detect duplicate deliveries at the application level if needed.
    # NOTE: MessageDeduplicationId / MessageGroupId are FIFO-only and are
    # intentionally NOT set here.
    def publish_raw(queue_name:, message_body:, idempotency_key:)
      queue_url = @client.get_queue_url(queue_name: queue_name).queue_url

      @client.send_message(
        queue_url:         queue_url,
        message_body:      message_body,
        message_attributes: {
          "IdempotencyKey" => {
            data_type:    "String",
            string_value: idempotency_key.to_s
          }
        }
      )
      Rails.logger.info("SqsPublisher: sent message to '#{queue_name}' (idempotency_key=#{idempotency_key})")
    end

    # @deprecated Use OutboxMessage.enqueue! + OutboxRelayJob instead.
    def publish_decision_request(request_id:, status:, admin_notes:)
      payload = {
        requestId:  request_id,
        status:     status,
        adminNotes: admin_notes
      }.to_json

      publish_raw(
        queue_name:      "return-decision-requests",
        message_body:    payload,
        idempotency_key: SecureRandom.uuid
      )
      Rails.logger.info("Published decision request for ID #{request_id} to return-decision-requests SQS queue")
    end
  end
end
