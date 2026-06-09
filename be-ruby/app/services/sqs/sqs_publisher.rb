# frozen_string_literal: true

require "aws-sdk-sqs"
require "json"

module Sqs
  class SqsPublisher
    def initialize
      @client = Aws::SQS::Client.new(
        endpoint: ENV.fetch("SQS_ENDPOINT_URL", "http://localhost:4566"),
        region: ENV.fetch("AWS_REGION", "us-east-1"),
        access_key_id: "test",
        secret_access_key: "test"
      )
    end

    def publish_decision_request(request_id:, status:, admin_notes:)
      queue_url = @client.get_queue_url(queue_name: "return-decision-requests").queue_url
      
      message_body = {
        requestId: request_id,
        status: status,
        adminNotes: admin_notes
      }.to_json

      @client.send_message(
        queue_url: queue_url,
        message_body: message_body
      )
      Rails.logger.info("Published decision request for ID #{request_id} to return-decision-requests SQS queue")
    end
  end
end
