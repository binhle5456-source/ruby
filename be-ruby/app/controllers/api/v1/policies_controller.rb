# frozen_string_literal: true

module Api
  module V1
    # Policies controller — proxies to Spring Boot for reads; mocks create.
    # Spring Boot owns main.policies (linked to main.cars + main.insurance_packages).
    class PoliciesController < Api::BaseController
      # GET /api/v1/policies?user_id=1
      def index
        data = spring.get("/api/v1/policies", request.query_parameters)
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # GET /api/v1/policies/:id
      def show
        data = spring.get("/api/v1/policies/#{params[:id]}")
        render json: data
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      # POST /api/v1/policies  — mock (checkout flow)
      # TODO: real logic creates main.policies record in Spring Boot
      def create
        render json: {
          data: {
            policy_id:            SecureRandom.uuid,
            policy_number:        "POL-#{SecureRandom.hex(4).upcase}",
            user_id:              policy_params[:user_id],
            car_id:               policy_params[:car_id],
            package_id:           policy_params[:package_id],
            total_amount_paid:    policy_params[:total_amount_paid],
            coverage_start_date:  Time.current.iso8601,
            coverage_end_date:    (Time.current + 1.year).iso8601,
            status:               "ACTIVE",
            created_at:           Time.current.iso8601
          },
          message: "Policy created (mock — real checkout logic pending)"
        }, status: :created
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end

      def policy_params
        params.permit(:user_id, :car_id, :package_id, :total_amount_paid)
      end
    end
  end
end
