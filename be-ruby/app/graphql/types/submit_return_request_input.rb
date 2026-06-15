# frozen_string_literal: true

module Types
  class SubmitReturnRequestInput < Types::BaseInputObject
    description "Fields required to submit a vehicle return request"

    argument :policy_id,       ID,      required: true
    argument :customer_reason, String,  required: true
    argument :return_odometer, Integer, required: true
    argument :photo_urls,      [String], required: false, default_value: []
  end
end
