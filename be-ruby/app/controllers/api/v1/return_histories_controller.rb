# frozen_string_literal: true

module Api
  module V1
    # ReturnHistoriesController — mirrors ruby.user_return_history table.
    # This table is owned by be-ruby and receives audit events from the SQS queue
    # consumed by the assurant-vehicle Spring Boot service.
    # All actions currently return mock data; real logic will be added later.
    class ReturnHistoriesController < ApplicationController
      # GET /api/v1/return_histories
      def index
        render json: {
          data: mock_return_histories,
          meta: { total: mock_return_histories.size, page: 1, per_page: 20 }
        }
      end

      # GET /api/v1/return_histories/:id
      def show
        record = mock_return_histories.find { |r| r[:history_id].to_s == params[:id].to_s }
        if record
          render json: { data: record }
        else
          render json: { error: "Return history not found" }, status: :not_found
        end
      end

      # POST /api/v1/return_histories
      # Typically called internally when SQS message arrives and be-ruby writes the audit log.
      def create
        # TODO: persist to ruby.user_return_history via UserReturnHistory model
        new_record = {
          history_id:       SecureRandom.uuid,
          user_id:          return_history_params[:user_id],
          policy_id:        return_history_params[:policy_id],
          car_vin:          return_history_params[:car_vin],
          customer_reason:  return_history_params[:customer_reason],
          current_odometer: return_history_params[:current_odometer],
          status:           "PENDING",
          created_at:       Time.current.iso8601
        }
        render json: { data: new_record, message: "Return history recorded (mock)" }, status: :created
      end

      private

      # ── Mock dataset — shape mirrors ruby.user_return_history columns ──
      def mock_return_histories
        [
          {
            history_id:       1,
            user_id:          101,
            policy_id:        5001,
            car_vin:          "1HGBH41JXMN109186",
            customer_reason:  "Transmission noise after purchase",
            current_odometer: 42750,
            status:           "PENDING",
            created_at:       "2025-12-01T08:30:00Z"
          },
          {
            history_id:       2,
            user_id:          102,
            policy_id:        5002,
            car_vin:          "2T1BURHE0JC026868",
            customer_reason:  "Air conditioning not working properly",
            current_odometer: 68100,
            status:           "APPROVED",
            created_at:       "2025-11-28T14:15:00Z"
          },
          {
            history_id:       3,
            user_id:          103,
            policy_id:        5003,
            car_vin:          "3VWF17AT5FM010981",
            customer_reason:  "Changed mind about the vehicle",
            current_odometer: 89450,
            status:           "REJECTED",
            created_at:       "2025-11-20T10:00:00Z"
          }
        ]
      end

      def return_history_params
        params.require(:return_history).permit(
          :user_id, :policy_id, :car_vin,
          :customer_reason, :current_odometer
        )
      end
    end
  end
end
