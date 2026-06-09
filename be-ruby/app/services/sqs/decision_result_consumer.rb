# frozen_string_literal: true

require "aws-sdk-sqs"
require "json"

module Sqs
  class DecisionResultConsumer
    def initialize
      @client = Aws::SQS::Client.new(
        endpoint: ENV.fetch("SQS_ENDPOINT_URL", "http://localhost:4566"),
        region: ENV.fetch("AWS_REGION", "us-east-1"),
        access_key_id: "test",
        secret_access_key: "test"
      )
      @queue_url = begin
        @client.get_queue_url(queue_name: "return-decision-results").queue_url
      rescue StandardError => e
        Rails.logger.warn("DecisionResultConsumer: SQS queue not found initially. #{e.message}")
        nil
      end
    end

    def start_polling
      Thread.new do
        Rails.logger.info("DecisionResultConsumer: Starting SQS polling loop")
        loop do
          begin
            @queue_url ||= @client.get_queue_url(queue_name: "return-decision-results").queue_url

            response = @client.receive_message(
              queue_url: @queue_url,
              max_number_of_messages: 10,
              wait_time_seconds: 5 # Long polling
            )

            response.messages.each do |message|
              process_message(message)
              
              # Delete message after successful processing
              @client.delete_message(
                queue_url: @queue_url,
                receipt_handle: message.receipt_handle
              )
            end
          rescue StandardError => e
            Rails.logger.error("DecisionResultConsumer: Error in polling loop: #{e.message}")
            sleep 5 # Backoff on error
          end
        end
      end
    end

    private

    def process_message(message)
      payload = JSON.parse(message.body)
      Rails.logger.info("DecisionResultConsumer: Processing result for request #{payload['requestId']}")

      ActiveRecord::Base.connection_pool.with_connection do
        history = UserReturnHistory.find_or_initialize_by(request_id: payload["requestId"])
        
        # SQS payload may come from Lambda validation
        history.user_id = payload["userId"]
        history.policy_id = payload["policyId"]
        history.car_vin = payload["carVin"]
        history.customer_reason = payload["customerReason"] || ""
        history.current_odometer = payload["returnOdometer"]
        history.status = payload["finalStatus"]
        
        history.save!
        Rails.logger.info("DecisionResultConsumer: Successfully saved history for request #{payload['requestId']}")
      end
    rescue => e
      Rails.logger.error("DecisionResultConsumer: Failed to process message: #{e.message}")
      raise e # Will prevent message deletion so it gets retried
    end
  end
end
