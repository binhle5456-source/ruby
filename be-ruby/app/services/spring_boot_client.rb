# frozen_string_literal: true

require "net/http"
require "json"
require "uri"

module Api
  # HTTP client that proxies requests to the Spring Boot / assurant-vehicle service.
  # assurant-vehicle owns the "main" schema (cars, insurance_packages, policies, return_requests).
  #
  # Usage:
  #   client = Api::SpringBootClient.new
  #   body   = client.get("/api/v1/vehicles")          # => Hash / Array (parsed JSON)
  #   body   = client.get("/api/v1/vehicles/1")
  #
  class SpringBootClient
    BASE_URL = ENV.fetch("SPRING_BOOT_URL", "http://localhost:8081")
    TIMEOUT  = 10 # seconds

    # ── GET ─────────────────────────────────────────────────────────────────
    def get(path, query_params = {})
      uri        = build_uri(path, query_params)
      request    = Net::HTTP::Get.new(uri)
      execute(uri, request)
    end

    # ── POST ────────────────────────────────────────────────────────────────
    def post(path, body = {})
      uri        = build_uri(path)
      request    = Net::HTTP::Post.new(uri)
      request.body = body.to_json
      execute(uri, request)
    end

    # ── PUT ─────────────────────────────────────────────────────────────────
    def put(path, body = {})
      uri        = build_uri(path)
      request    = Net::HTTP::Put.new(uri)
      request.body = body.to_json
      execute(uri, request)
    end

    # ── PATCH ───────────────────────────────────────────────────────────────
    def patch(path, body = {})
      uri        = build_uri(path)
      request    = Net::HTTP::Patch.new(uri)
      request.body = body.to_json
      execute(uri, request)
    end

    private

    def build_uri(path, query_params = {})
      uri = URI.parse("#{BASE_URL}#{path}")
      uri.query = URI.encode_www_form(query_params) if query_params.present?
      uri
    end

    def execute(uri, request)
      request["Content-Type"] = "application/json"
      request["Accept"]       = "application/json"

      http = Net::HTTP.new(uri.host, uri.port)
      http.open_timeout = TIMEOUT
      http.read_timeout = TIMEOUT

      response = http.start { |h| h.request(request) }

      case response
      when Net::HTTPSuccess
        JSON.parse(response.body)
      else
        raise "Spring Boot returned #{response.code}: #{response.body}"
      end
    rescue Errno::ECONNREFUSED => e
      raise "Cannot reach Spring Boot service at #{BASE_URL}: #{e.message}"
    end
  end
end
