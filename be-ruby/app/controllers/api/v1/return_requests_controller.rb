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

      # POST /api/v1/return_requests — proxies to Spring Boot (real persistence)
      def create
        body = {
          policyId:        rr_params[:policy_id].to_i,
          customerReason:  rr_params[:customer_reason],
          returnOdometer:  rr_params[:return_odometer].to_i,
          photoUrls:       rr_params[:photo_urls] || []
        }.compact

        data = spring.post("/api/v1/return_requests", body)
        render json: data, status: :created
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # PATCH /api/v1/return_requests/:id/decision
      #
      # Transactional Outbox Pattern:
      #   The SQS message is NOT sent directly here. Instead, a PENDING row is
      #   inserted into ruby.outbox_messages inside a DB transaction. OutboxRelayJob
      #   (Sidekiq) picks it up and dispatches it to SQS, guaranteeing no message
      #   is lost even if the process crashes between the DB write and the SQS call.
      def decision
        payload = {
          requestId:  params[:id].to_i,
          status:     rr_params[:status] || "APPROVED",
          adminNotes: rr_params[:admin_notes]
        }.to_json

        ActiveRecord::Base.transaction do
          OutboxMessage.enqueue!(
            queue_name:     "return-decision-requests",
            payload:        payload,
            aggregate_type: "ReturnRequest",
            aggregate_id:   params[:id].to_s
          )
        end

        render json: {
          data: {
            request_id: params[:id],
            status:     "UNDER_REVIEW",
            message:    "Decision queued for processing"
          }
        }, status: :accepted
      rescue => e
        render json: { error: e.message }, status: :internal_server_error
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end

      def rr_params
        # Use `fetch` or `require` on the automatically wrapped `:return_request` key
        # to avoid triggering "unpermitted parameters" warnings for root keys like `:id`.
        params.fetch(:return_request, params).permit(
          :policy_id, :customer_reason, :return_odometer,
          :status, :admin_notes, photo_urls: []
        )
      end
    end
  end
end
