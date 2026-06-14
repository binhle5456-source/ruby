# frozen_string_literal: true

# OutboxRelayJob — Sidekiq recurring job that dispatches PENDING outbox rows
# to their target SQS queues.
#
# Scheduling (add to config/sidekiq.yml or an initializer):
#
#   # config/sidekiq.yml
#   :schedule:
#     outbox_relay:
#       cron: "* * * * *"          # every minute (Sidekiq-cron minimum)
#       class: OutboxRelayJob
#
# For sub-minute polling (e.g. every 5 s), use a self-rescheduling pattern:
# the job re-enqueues itself at the end of each run.
#
# Relay logic per batch row:
#   1. Send payload to SQS using idempotency_key as MessageDeduplicationId.
#   2. On success  → status = 'SENT',   sent_at   = now
#   3. On failure  → retry_count++,     last_error = exception message
#                    if retry_count >= MAX_RETRIES → status = 'FAILED'
#
class OutboxRelayJob < ApplicationJob
  queue_as :outbox_relay

  MAX_RETRIES = 5
  BATCH_SIZE  = 50
  # Interval in seconds for self-rescheduling (sub-minute polling)
  RESCHEDULE_DELAY = 5

  def perform
    Rails.logger.info("OutboxRelayJob: scanning for PENDING outbox messages")

    pending_messages = OutboxMessage.pending.oldest_first.limit(BATCH_SIZE)

    if pending_messages.empty?
      Rails.logger.debug("OutboxRelayJob: no PENDING messages found")
    else
      Rails.logger.info("OutboxRelayJob: dispatching #{pending_messages.size} message(s)")
      pending_messages.each { |msg| dispatch(msg) }
    end

    # Self-reschedule for sub-minute polling.
    # Remove this line if you prefer cron-only scheduling.
    self.class.set(wait: RESCHEDULE_DELAY.seconds).perform_later
  end

  private

  def dispatch(msg)
    publisher = Sqs::SqsPublisher.new
    publisher.publish_raw(
      queue_name:      msg.queue_name,
      message_body:    msg.payload,
      idempotency_key: msg.idempotency_key
    )

    msg.update!(
      status:  :sent,
      sent_at: Time.current
    )
    Rails.logger.info("OutboxRelayJob: message #{msg.id} SENT to '#{msg.queue_name}'")

  rescue => e
    new_retry_count = msg.retry_count + 1

    if new_retry_count >= MAX_RETRIES
      msg.update!(
        retry_count: new_retry_count,
        last_error:  e.message,
        status:      :failed,
        failed_at:   Time.current
      )
      Rails.logger.error(
        "OutboxRelayJob: message #{msg.id} FAILED permanently after " \
        "#{new_retry_count} retries (queue='#{msg.queue_name}') — #{e.message}"
      )
    else
      msg.update!(
        retry_count: new_retry_count,
        last_error:  e.message
      )
      Rails.logger.warn(
        "OutboxRelayJob: message #{msg.id} dispatch failed " \
        "(attempt #{new_retry_count}/#{MAX_RETRIES}) — #{e.message}"
      )
    end
  end
end
