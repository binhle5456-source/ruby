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

      # POST /api/v1/policies — proxies to Spring Boot (real checkout persistence)
      def create
        body = {
          userId:          policy_params[:user_id].to_i,
          carId:           policy_params[:car_id].to_i,
          packageId:       policy_params[:package_id].to_i,
          totalAmountPaid: policy_params[:total_amount_paid].to_f
        }.compact

        data = spring.post("/api/v1/policies", body)
        render json: data, status: :created
      rescue => e
        render json: { error: e.message }, status: :bad_gateway
      end

      private

      def spring
        @spring ||= Api::SpringBootClient.new
      end

      def policy_params
        params.fetch(:policy, params).permit(:user_id, :car_id, :package_id, :total_amount_paid)
      end
    end
  end
end
