Rails.application.routes.draw do
  if Rails.env.development?
    mount GraphiQL::Rails::Engine, at: "/graphiql", graphql_path: "/graphql"
  end
  post "/graphql", to: "graphql#execute"

  # ── CORS preflight ─────────────────────────────────────────────
  match "*path", to: "api/v1/cors#preflight", via: :options

  # ── REST API v1 ─────────────────────────────────────────────────
  namespace :api do
    namespace :v1 do
      # ── Vehicles (main schema — proxied to Spring Boot) ────────
      resources :vehicles, only: [:index, :create, :show, :update] do
        resources :packages, only: [:index], controller: "vehicle_packages"
      end

      # ── Policies (main schema — proxied to Spring Boot) ────────
      resources :policies, only: [:index, :show, :create]

      # ── Return Requests (main schema — proxied to Spring Boot) ──
      resources :return_requests, only: [:index, :show, :create] do
        collection { get :stats }
      end
      patch "return_requests/:id/decision", to: "return_requests#decision"

      # ── Return Histories (ruby schema — ActiveRecord) ───────────
      resources :return_histories, only: [:index, :show, :create]

      # ── Users (ruby schema — ActiveRecord) ──────────────────────
      resources :users, only: [:show, :create]
      post "users/login", to: "users#login"
    end
  end

  # Health check
  get "up" => "rails/health#show", as: :rails_health_check
end
