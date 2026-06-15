# frozen_string_literal: true

# Ensures OutboxRelayJob is enqueued once immediately when the Rails server
# boots (development / production). From that point the job self-reschedules
# every 5 seconds via OutboxRelayJob::RESCHEDULE_DELAY.
#
# The SolidQueue recurring.yml entry guarantees that if the self-rescheduling
# chain is ever broken (e.g. process crash), SolidQueue will restart it within
# 1 minute without any manual intervention.
#
# This initializer is skipped in test to avoid side-effects.
if !Rails.env.test? && defined?(Rails::Server)
  Rails.application.config.after_initialize do
    Rails.logger.info("Outbox initializer: enqueuing OutboxRelayJob for immediate startup")
    OutboxRelayJob.perform_later
  rescue => e
    Rails.logger.error("Outbox initializer: failed to enqueue OutboxRelayJob — #{e.message}")
  end
end
