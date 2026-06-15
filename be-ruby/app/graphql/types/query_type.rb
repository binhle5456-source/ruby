# frozen_string_literal: true

module Types
  class QueryType < Types::BaseObject

    # ── Vehicles ──────────────────────────────────────────────────────────────
    field :vehicles, [Types::VehicleType], null: false do
      description "List all vehicles. Optionally filter by status (e.g. AVAILABLE)."
      argument :status, String, required: false
    end

    def vehicles(status: nil)
      params = status ? { status: status } : {}
      raw = spring.get("/api/v1/vehicles", params)
      extract_array(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    field :vehicle, Types::VehicleType, null: true do
      description "Fetch a single vehicle by ID."
      argument :id, ID, required: true
    end

    def vehicle(id:)
      raw = spring.get("/api/v1/vehicles/#{id}")
      extract_single(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    field :vehicle_packages, [Types::InsurancePackageType], null: false do
      description "List insurance packages available for a specific vehicle."
      argument :vehicle_id, ID, required: true
    end

    def vehicle_packages(vehicle_id:)
      raw = spring.get("/api/v1/vehicles/#{vehicle_id}/packages")
      extract_array(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    # ── Policies ──────────────────────────────────────────────────────────────
    field :policies, [Types::PolicyType], null: false do
      description "List policies. Optionally filter by user ID."
      argument :user_id, ID, required: false
    end

    def policies(user_id: nil)
      params = user_id ? { user_id: user_id } : {}
      raw = spring.get("/api/v1/policies", params)
      extract_array(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    field :policy, Types::PolicyType, null: true do
      description "Fetch a single policy by ID."
      argument :id, ID, required: true
    end

    def policy(id:)
      raw = spring.get("/api/v1/policies/#{id}")
      extract_single(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    # ── Return Requests ───────────────────────────────────────────────────────
    field :return_requests, [Types::ReturnRequestType], null: false do
      description "List all return requests. Optionally filter by status."
      argument :status, String, required: false
    end

    def return_requests(status: nil)
      params = status ? { status: status } : {}
      raw = spring.get("/api/v1/return_requests", params)
      extract_array(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    field :return_request, Types::ReturnRequestType, null: true do
      description "Fetch a single return request by ID."
      argument :id, ID, required: true
    end

    def return_request(id:)
      raw = spring.get("/api/v1/return_requests/#{id}")
      extract_single(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    field :return_request_stats, Types::QueueStatsType, null: false do
      description "Admin queue statistics for return requests."
    end

    def return_request_stats
      raw = spring.get("/api/v1/return_requests/stats")
      extract_single(raw)
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    # ── Return Histories ──────────────────────────────────────────────────────
    field :return_histories, [Types::ReturnHistoryType], null: false do
      description "List all finalised return history records (from ruby.user_return_history)."
    end

    def return_histories
      UserReturnHistory.recent.all
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    # ── Users ─────────────────────────────────────────────────────────────────
    field :user, Types::UserType, null: true do
      description "Fetch a single user by ID (from ruby.users)."
      argument :id, ID, required: true
    end

    def user(id:)
      User.find(id)
    rescue ActiveRecord::RecordNotFound
      nil
    rescue => e
      raise GraphQL::ExecutionError, e.message
    end

    private

    def spring
      @spring ||= Api::SpringBootClient.new
    end

    # Spring Boot responses may be wrapped in { "data": [...] } or bare arrays.
    def extract_array(raw)
      return raw if raw.is_a?(Array)
      data = raw["data"]
      data.is_a?(Array) ? data : []
    end

    # Spring Boot single-object responses may be wrapped in { "data": {...} } or bare hashes.
    def extract_single(raw)
      return raw unless raw.is_a?(Hash) && raw.key?("data")
      raw["data"]
    end
  end
end
