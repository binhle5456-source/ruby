# frozen_string_literal: true

module Types
  # UserType — backed by ActiveRecord (ruby.users).
  class UserType < Types::BaseObject
    description "A user account (sourced from ruby.users via ActiveRecord)"

    field :id,           ID,     null: false
    field :email,        String, null: false
    field :full_name,    String, null: false
    field :phone_number, String, null: true
    field :role,         String, null: true

    # ruby.users uses user_id as the primary key column.
    # Return it as the GraphQL `id` field.
    def id
      object.respond_to?(:user_id) ? object.user_id.to_s : object.id.to_s
    end
  end
end
