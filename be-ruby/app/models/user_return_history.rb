# frozen_string_literal: true

# UserReturnHistory maps to the ruby.user_return_history table defined in da.sql.
#
# Table structure (ruby schema):
#   history_id       SERIAL PRIMARY KEY
#   user_id          INT NOT NULL
#   policy_id        INT NOT NULL
#   car_vin          VARCHAR(17) NOT NULL
#   customer_reason  TEXT NOT NULL
#   current_odometer INT NOT NULL
#   status           ruby.return_status  DEFAULT 'PENDING'
#   created_at       TIMESTAMP WITH TIME ZONE
#
class UserReturnHistory < ApplicationRecord
  self.table_name = "user_return_history"

  # Enum values mirror the ruby.return_status PostgreSQL enum
  # Using string-backed enum so Rails does not need to create its own enum type
  enum :status, { pending: "PENDING", under_review: "UNDER_REVIEW", approved: "APPROVED", rejected: "REJECTED" }

  # Validations
  validates :user_id,          presence: true
  validates :policy_id,        presence: true
  validates :request_id,       presence: true
  validates :car_vin,          presence: true, length: { maximum: 17 }
  validates :customer_reason,  presence: true
  validates :current_odometer, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :status,           presence: true

  # Scopes
  scope :pending,  -> { where(status: "PENDING")   }
  scope :approved, -> { where(status: "APPROVED")  }
  scope :rejected, -> { where(status: "REJECTED")  }
  scope :recent,   -> { order(created_at: :desc)   }

  # Convenience
  def approved?
    status == "APPROVED"
  end

  def rejected?
    status == "REJECTED"
  end
end
