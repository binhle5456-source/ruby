# frozen_string_literal: true

# User maps to the ruby.users table defined in da.sql.
#
# Table structure (ruby schema):
#   user_id       SERIAL PRIMARY KEY
#   email         VARCHAR(255) UNIQUE NOT NULL
#   password_hash VARCHAR(255) NOT NULL
#   full_name     VARCHAR(100) NOT NULL
#   phone_number  VARCHAR(20)
#   role          ruby.user_role  DEFAULT 'CUSTOMER'
#   created_at    TIMESTAMP WITH TIME ZONE
#   updated_at    TIMESTAMP WITH TIME ZONE
#
class User < ApplicationRecord
  self.table_name = "users"

  enum :role, { customer: "CUSTOMER", admin: "ADMIN", underwriter: "UNDERWRITER" }

  validates :email,      presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :full_name,  presence: true
  validates :password_hash, presence: true

  # Never expose password_hash in JSON
  def as_json(options = {})
    super(options.merge(except: [:password_hash]))
  end
end
