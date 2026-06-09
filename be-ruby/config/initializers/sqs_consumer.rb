# frozen_string_literal: true

if !Rails.env.test? && defined?(Rails::Server)
  Rails.application.config.after_initialize do
    require_relative "../../app/services/sqs/decision_result_consumer"
    
    # Start the consumer loop in a background thread
    Sqs::DecisionResultConsumer.new.start_polling
  end
end
