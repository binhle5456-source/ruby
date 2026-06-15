Rails.application.routes.draw do
  if Rails.env.development?
    mount GraphiQL::Rails::Engine, at: "/graphiql", graphql_path: "/graphql"
  end

  # Single GraphQL endpoint — all queries and mutations go through here.
  post "/graphql", to: "graphql#execute"

  # CORS preflight — must remain as REST so browsers can send OPTIONS
  # before the GraphQL POST. GraphQL cannot handle HTTP OPTIONS requests.
  match "*path", to: "api/v1/cors#preflight", via: :options

  # Health check
  get "up" => "rails/health#show", as: :rails_health_check
end
