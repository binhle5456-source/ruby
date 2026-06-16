# GraphQL Development Guide: Ruby Backend

This guide explains how GraphQL is configured in the Ruby project (`be-ruby`) and outlines the exact steps needed to develop a new feature from end-to-end.

## 1. Architecture Overview

The Ruby application serves as a **Backend-for-Frontend (BFF)**. It exposes a single GraphQL endpoint that the React frontend consumes.

- **Endpoint**: `POST /graphql`
- **Controller**: `GraphqlController` (handles the requests, disables CSRF session checking, and adds CORS headers).
- **Core Library**: `graphql-ruby` gem.
- **Schema Entry Point**: `app/graphql/be_ruby_schema.rb`. This ties together the `QueryType` and `MutationType`.

When the frontend queries this endpoint, the Ruby resolvers either:
1. Proxy the request to the Java Spring Boot service (`main` schema data) using `Api::SpringBootClient`.
2. Access the database directly using ActiveRecord (`ruby` schema data).

---

## 2. Developing a New Feature: Step-by-Step

If you need to build a new feature (e.g., adding "Promotions"), follow this workflow:

### Step 1: Create the GraphQL Type (Read)

If your feature returns a new entity, create a type for it in `app/graphql/types/`.

```ruby
# app/graphql/types/promotion_type.rb
module Types
  class PromotionType < Types::BaseObject
    description "A discount promotion"

    # Define fields
    field :id, ID, null: false
    field :code, String, null: false
    field :discount_percentage, Integer, null: false

    # If the data comes from Spring Boot (camelCase), map it manually:
    def discount_percentage
      object["discountPercentage"] || object["discount_percentage"]
    end
  end
end
```

> [!IMPORTANT]
> **Naming Convention:** Ruby classes are named with a `Type` suffix (e.g., `PromotionType`), but the `graphql-ruby` gem automatically strips this suffix when exposing the schema. The frontend must query it simply as `Promotion`.

### Step 2: Add Queries to `QueryType`

To allow the frontend to fetch this data, add a query field and resolver to `app/graphql/types/query_type.rb`:

```ruby
# app/graphql/types/query_type.rb
module Types
  class QueryType < Types::BaseObject
    # 1. Define the field and what it returns
    field :promotions, [Types::PromotionType], null: false do
      description "List all active promotions"
      argument :active_only, Boolean, required: false
    end

    # 2. Write the resolver method
    def promotions(active_only: nil)
      params = active_only ? { active: true } : {}
      
      # Example: Fetching from Spring Boot
      raw = spring.get("/api/v1/promotions", params)
      extract_array(raw) 
    end
  end
end
```

### Step 3: Create Input Types (Write)

If your feature accepts data (like creating a promotion), create an Input object in `app/graphql/types/`.

```ruby
# app/graphql/types/create_promotion_input.rb
module Types
  class CreatePromotionInput < Types::BaseInputObject
    argument :code, String, required: true
    argument :discount_percentage, Integer, required: true
  end
end
```

### Step 4: Create a Mutation (Write)

Mutations handle data modifications. Create a dedicated class in `app/graphql/mutations/`.

```ruby
# app/graphql/mutations/create_promotion.rb
module Mutations
  class CreatePromotion < Mutations::BaseMutation
    description "Create a new promotion"

    # What the mutation accepts
    argument :input, Types::CreatePromotionInput, required: true

    # What the mutation returns
    type Types::PromotionType

    # The actual execution logic
    def resolve(input:)
      body = {
        code: input.code,
        discountPercentage: input.discount_percentage
      }

      # Call Spring Boot API
      raw = Api::SpringBootClient.new.post("/api/v1/promotions", body)
      raw["data"] || raw
    end
  end
end
```

> [!WARNING]
> Ensure your mutation inherits from `Mutations::BaseMutation` (which we configured to inherit from standard `GraphQL::Schema::Mutation`, NOT the RelayClassic version) to avoid duplicate Input type errors.

### Step 5: Register the Mutation

Add your new mutation to `app/graphql/types/mutation_type.rb`:

```ruby
# app/graphql/types/mutation_type.rb
module Types
  class MutationType < Types::BaseObject
    # ... existing mutations
    field :create_promotion, mutation: Mutations::CreatePromotion
  end
end
```

---

## 3. Frontend Integration (React / Apollo)

Once the backend is ready, the frontend can consume it using Apollo Client.

### Define the GraphQL Query

In your API file (e.g., `src/api/promotionApi.ts`), use the `gql` tag:

```typescript
import { gql } from '@apollo/client';
import apolloClient from './apolloClient';

const PROMOTION_FIELDS = gql`
  fragment PromotionFields on Promotion {
    id
    code
    discountPercentage
  }
`;

const GET_PROMOTIONS = gql`
  ${PROMOTION_FIELDS}
  query GetPromotions {
    promotions {
      ...PromotionFields
    }
  }
`;
```

### Execute the Query/Mutation

```typescript
export async function fetchPromotions() {
  const { data } = await apolloClient.query({ 
    query: GET_PROMOTIONS 
  });
  return data.promotions;
}
```

> [!TIP]
> If TypeScript complains about `data` being `unknown`, safely cast the Apollo result using `as any` until proper generic types are strictly typed for the response payload.

---

## 4. Key Configuration Files to Know

- `config/routes.rb`: Maps `POST /graphql` to the `GraphqlController#execute` action.
- `app/controllers/graphql_controller.rb`: 
  - `protect_from_forgery with: :null_session` prevents Rails from rejecting the cross-domain API calls via CSRF protection.
  - `before_action :set_cors_headers` injects `Access-Control-Allow-Origin: *` to prevent browser CORS blockages.
- `app/graphql/mutations/base_mutation.rb`: Base class for mutations.
- `app/graphql/types/base_*.rb`: Base classes for inputs, objects, arguments, etc.
