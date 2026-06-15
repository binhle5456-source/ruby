# frozen_string_literal: true

module Types
  class QueueStatsType < Types::BaseObject
    description "Admin queue statistics for return requests (sourced from Spring Boot)"

    field :pending_reviews,              Integer, null: false
    field :urgent_expiring_soon,         Integer, null: false
    field :total_refunds_this_month,     Integer, null: false
    field :total_refund_value_this_month, Float,  null: false

    def pending_reviews;              pick("pending_reviews",               "pendingReviews")&.to_i || 0             end
    def urgent_expiring_soon;         pick("urgent_expiring_soon",          "urgentExpiringSoon")&.to_i || 0         end
    def total_refunds_this_month;     pick("total_refunds_this_month",      "totalRefundsThisMonth")&.to_i || 0     end
    def total_refund_value_this_month; pick("total_refund_value_this_month","totalRefundValueThisMonth")&.to_f || 0.0 end

    private

    def pick(*keys)
      keys.lazy.map { |k| object[k] }.find { |v| !v.nil? }
    end
  end
end
