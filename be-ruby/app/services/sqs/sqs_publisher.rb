# frozen_string_literal: true

require "aws-sdk-sqs"
require "json"

module Sqs
  # SqsPublisher — low-level SQS client wrapper.
  #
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
  end
end
