# frozen_string_literal: true

# OutboxMessage maps to ruby.outbox_messages — the Transactional Outbox table.
#
# Table structure (ruby schema):
#   id               BIGSERIAL PRIMARY KEY
#   queue_name       VARCHAR(255) NOT NULL
#   payload          TEXT NOT NULL            -- raw JSON body for SQS
#   idempotency_key  UUID NOT NULL DEFAULT gen_random_uuid()
#   status           ruby.outbox_status       -- PENDING | SENT | FAILED
#   created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
#   sent_at          TIMESTAMPTZ              -- set by relay on success
#   failed_at        TIMESTAMPTZ              -- set by relay after max retries
#   retry_count      INT NOT NULL DEFAULT 0
#   last_error       TEXT                     -- last exception message
#   aggregate_type   VARCHAR(100)             -- e.g. 'ReturnRequest'
#   aggregate_id     VARCHAR(100)             -- e.g. '42'
#
# Usage pattern:
#   ActiveRecord::Base.transaction do
#     return_request.save!                          # business change
#     OutboxMessage.enqueue!(                       # outbox insert — same tx
#       queue_name: "return-decision-requests",
#       payload:    payload.to_json,
#       aggregate_type: "ReturnRequest",
#       aggregate_id:   return_request.id.to_s
#     )
#   end
#
class OutboxMessage < ApplicationRecord
  # The database.yml sets schema_search_path: "ruby", so ActiveRecord
  # resolves this table_name to ruby.outbox_messages automatically.
  self.table_name = "outbox_messages"

  # Enum values mirror the ruby.outbox_status PostgreSQL enum.
  # String-backed so Rails does not need to create its own enum type.
  enum :status, {
    pending: "PENDING",
    sent:    "SENT",
    failed:  "FAILED"
  }, prefix: false

  # Validations
  validates :queue_name, presence: true
  validates :payload,    presence: true
  validates :status,     presence: true

  # Scopes — use string literals to avoid enum lookup on raw DB values
  scope :pending,      -> { where(status: "PENDING") }
  scope :sent,         -> { where(status: "SENT")    }
  scope :failed,       -> { where(status: "FAILED")  }
  scope :oldest_first, -> { order(created_at: :asc)  }

  # Convenience factory — inserts one PENDING row.
  # MUST be called inside an active transaction to preserve atomicity.
  def self.enqueue!(queue_name:, payload:, aggregate_type: nil, aggregate_id: nil)
    create!(
      queue_name:     queue_name,
      payload:        payload,
      aggregate_type: aggregate_type,
      aggregate_id:   aggregate_id
      # status defaults to 'PENDING' via DB DEFAULT
    )
  end
end
