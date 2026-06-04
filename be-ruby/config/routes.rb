Rails.application.routes.draw do
  if Rails.env.development?
    mount GraphiQL::Rails::Engine, at: "/graphiql", graphql_path: "/graphql"
  end
  post "/graphql", to: "graphql#execute"

  # ── REST API v1 ──────────────────────────────────────────────
  namespace :api do
    namespace :v1 do
      # Vehicles → mirrors main.cars
      resources :vehicles, only: [:index, :create, :show, :update]

      # Return histories → mirrors ruby.user_return_history
      resources :return_histories, only: [:index, :create, :show]
    end
  end

  # Health check
  get "up" => "rails/health#show", as: :rails_health_check
end
