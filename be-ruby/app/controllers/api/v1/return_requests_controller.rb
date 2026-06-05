# frozen_string_literal: true

module Api
  module V1
    # Return Requests controller — proxies to Spring Boot for reads; mocks mutations.
    # Spring Boot owns main.return_requests.
    class ReturnRequestsController < Api::BaseController
      # GET /api/v1/return_requests
      def index
        data = spring.get("/api/v1/return_requests", request.query_parameters)
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # GET /api/v1/return_requests/stats
      def stats
        data = spring.get("/api/v1/return_requests/stats")
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # GET /api/v1/return_requests/:id
      def show
        data = spring.get("/api/v1/return_requests/#{params[:id]}")
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # POST /api/v1/return_requests  — mock (customer submits return)
      # TODO: real logic in Spring Boot: validates policy, creates main.return_requests row
      def create
        render json: {
          data: {
            request_id:      SecureRandom.uuid,
            policy_id:       rr_params[:policy_id],
            customer_reason: rr_params[:customer_reason],
            return_odometer: rr_params[:return_odometer],
            photo_urls:      rr_params[:photo_urls] || [],
            status:          "PENDING",
            created_at:      Time.current.iso8601
          },
          message: "Return request submitted (mock — real validation in Spring Boot)"
        }, status: :created
      end

      # PATCH /api/v1/return_requests/:id/decision  — mock (admin approve/reject)
      # TODO: real logic updates main.return_requests.status in Spring Boot
      def decision
        render json: {
          data: {
            request_id:  params[:id],
            status:      rr_params[:status] || "APPROVED",
            admin_notes: rr_params[:admin_notes],
            updated_at:  Time.current.iso8601
          },
          message: "Decision recorded (mock — real update in Spring Boot)"
        }
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end

      def rr_params
        params.permit(
          :policy_id, :customer_reason, :return_odometer,
          :status, :admin_notes, photo_urls: []
        )
      end
    end
  end
end
