# frozen_string_literal: true

module Api
  module V1
    # Return Histories controller — reads from ruby.user_return_history via ActiveRecord.
    # be-ruby owns this table. create is mocked (real writes come from SQS consumer).
    class ReturnHistoriesController < Api::BaseController
      # GET /api/v1/return_histories
      def index
        records = UserReturnHistory.recent.all
        render json: {
          data: records.as_json,
          meta: { total: records.size, page: 1, per_page: 50 }
        }
      rescue => e
        render json: { error: e.message }, status: :internal_server_error
      end

      # GET /api/v1/return_histories/:id
      def show
        record = UserReturnHistory.find(params[:id])
        render json: { data: record.as_json }
      rescue ActiveRecord::RecordNotFound
        render json: { error: "Return history not found" }, status: :not_found
      rescue => e
        render json: { error: e.message }, status: :internal_server_error
      end

      # POST /api/v1/return_histories  — mock
      # Real writes are triggered by the Camel SQS consumer in assurant-vehicle.
      def create
        render json: {
          data: {
            history_id:       SecureRandom.uuid,
            user_id:          rh_params[:user_id],
            policy_id:        rh_params[:policy_id],
            car_vin:          rh_params[:car_vin],
            customer_reason:  rh_params[:customer_reason],
            current_odometer: rh_params[:current_odometer],
            status:           "PENDING",
            created_at:       Time.current.iso8601
          },
          message: "Return history recorded (mock — real writes from SQS consumer)"
        }, status: :created
      end

      private

      def rh_params
        params.fetch(:return_history, params).permit(:user_id, :policy_id, :car_vin, :customer_reason, :current_odometer)
      end
    end
  end
end
