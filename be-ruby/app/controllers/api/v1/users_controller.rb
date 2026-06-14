# frozen_string_literal: true

module Api
  module V1
    # Users controller — reads from ruby.users via ActiveRecord.
    # Login + registration are mocked (real auth will be added later).
    class UsersController < Api::BaseController
      # GET /api/v1/users/:id
      def show
        user = User.find(params[:id])
        render json: { data: user.as_json(except: :password_hash) }
      rescue ActiveRecord::RecordNotFound
        render json: { error: "User not found" }, status: :not_found
      rescue => e
        render json: { error: e.message }, status: :internal_server_error
      end

      # POST /api/v1/users  — mock registration
      def create
        render json: {
          data: {
            user_id:    SecureRandom.uuid,
            email:      user_params[:email],
            full_name:  user_params[:full_name],
            phone_number: user_params[:phone_number],
            role:       "CUSTOMER",
            created_at: Time.current.iso8601
          },
          message: "User registered (mock — real auth pending)"
        }, status: :created
      end

      # POST /api/v1/users/login  — mock login
      def login
        render json: {
          data: {
            user_id:   1,
            email:     user_params[:email],
            full_name: "Alex Morgan",
            role:      "CUSTOMER",
            token:     "mock-jwt-token-#{SecureRandom.hex(16)}"
          },
          message: "Login successful (mock)"
        }
      end

      private

      def user_params
        params.fetch(:user, params).permit(:email, :password, :full_name, :phone_number)
      end
    end
  end
end
