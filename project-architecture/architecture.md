```mermaid
graph TD
    %% Frontend Layer
    subgraph Frontend [Client Layer]
        A[React JS User App]
        B[React JS Admin Dashboard]
    end

    %% Ruby Island
    subgraph Ruby_Domain [Domain A: Engagement & Accounts]
        C[Ruby Middleware]
        E_Ruby[(Ruby Database)]
    end

    %% Cloud Messaging Layer (The Bridge)
    subgraph Messaging [Shared Event Cloud Layer]
        F[AWS SQS Dual-Queue Ecosystem<br>Inbound & Outbound]
    end

    %% Spring Boot Island
    subgraph Spring_Domain [Domain B: Insurance & Assets]
        D[Spring Boot Core Service]
        E_Spring[(Spring Boot Database)]
        G[AWS Lambda / Apache Camel]
    end

    %% Connections
    A & B -- GraphQL Requests --> C
    
    %% Internal Ruby Flow
    C -- Read/Write Profile Data --> E_Ruby
    
    %% PATH 1: Ruby Pushes to Queue
    C -- 1. Publishes messages --> F
    
    %% PATH 2: Queue to Spring Boot
    F -- 2. Event Consumer Listener --> G
    D -- 3. Strict ACID Transactions --> E_Spring
    
    %% PATH 3: Spring Boot Pushes Back to Queue
    D -- 4. Publishes message --> F
    
    %% PATH 4: Queue Back to Ruby (The missing link!)
    F -- 5. Consumes messages --> C
    F -- 6. Consumes messages --> D
    
    
    %% Styling
    style A fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style B fill:#61DAFB,stroke:#333,stroke-width:2px,color:#000
    style C fill:#CC0000,stroke:#333,stroke-width:2px,color:#FFF
    style D fill:#6DB33F,stroke:#333,stroke-width:2px,color:#FFF
    style E_Ruby fill:#00a3a6,stroke:#333,stroke-width:2px,color:#FFF
    style E_Spring fill:#336791,stroke:#333,stroke-width:2px,color:#FFF
    style F fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
    style G fill:#FF9900,stroke:#333,stroke-width:2px,color:#000
```