-- main schema 



CREATE TYPE main.car_status AS ENUM ('AVAILABLE', 'SOLD', 'PENDING_RETURN', 'RETURNED');

CREATE TABLE main.cars (
    car_id SERIAL PRIMARY KEY,
    vin VARCHAR(17) UNIQUE NOT NULL,
    make VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    manufacture_year INT NOT NULL,
    odometer_reading INT NOT NULL,     -- Mileage in km or miles
    base_price NUMERIC(12, 2) NOT NULL, -- Retail price of the car itself
    accident_history_count INT DEFAULT 0,
    has_flood_damage BOOLEAN DEFAULT FALSE,
    inspection_notes TEXT,
    status car_status NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE main.package_tier AS ENUM ('BASIC', 'COMPREHENSIVE', 'PREMIUM');

CREATE TABLE main.insurance_packages (
    package_id SERIAL PRIMARY KEY,
    car_id INT REFERENCES cars(car_id) ON DELETE CASCADE,
    tier package_tier NOT NULL,
    premium_price NUMERIC(10, 2) NOT NULL,     -- Cost of insurance package
    coverage_limit NUMERIC(12, 2) NOT NULL,    -- Max payout amount
    has_return_policy_benefit BOOLEAN DEFAULT FALSE, -- Premium tier toggle
    allowed_return_days INT DEFAULT 0,         -- e.g., 7 days
    allowed_return_max_km INT DEFAULT 0,       -- e.g., 500 km limit
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensures a car cannot have duplicate identical tiers configured
    UNIQUE (car_id, tier) 
);


CREATE TYPE main.policy_status AS ENUM ('ACTIVE', 'EXPIRED', 'TERMINATED_BY_RETURN');

CREATE TABLE main.policies (
    policy_id SERIAL PRIMARY KEY,
    policy_number VARCHAR(50) UNIQUE NOT NULL, -- Public reference string
    user_id INT REFERENCES users(user_id) ON DELETE RESTRICT,
    car_id INT REFERENCES cars(car_id) ON DELETE RESTRICT,
    package_id INT REFERENCES insurance_packages(package_id) ON DELETE RESTRICT,
    
    total_amount_paid NUMERIC(12, 2) NOT NULL, -- Car price + Insurance premium
    coverage_start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    coverage_end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    
    status policy_status NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


CREATE TYPE main.return_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

CREATE TABLE main.return_requests (
    request_id SERIAL PRIMARY KEY,
    policy_id INT REFERENCES policies(policy_id) ON DELETE RESTRICT,
    customer_reason TEXT NOT NULL,
    
    return_odometer_reading INT NOT NULL,       -- Odometer reading at return time
    photo_urls TEXT[],                          -- Array of uploaded image URLs
    
    status return_status NOT NULL DEFAULT 'PENDING',
    admin_notes TEXT,                           -- Auditing/rejection reasoning
    processed_by INT REFERENCES users(user_id), -- Admin/Underwriter user ID
    processed_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- ruby schema

-- Table 2: User Return History (The New Feature Audit Log)

CREATE TYPE ruby.return_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- Table 2: User Return History (The New Feature Audit Log)
CREATE TABLE ruby.user_return_history (
    history_id SERIAL PRIMARY KEY,
    user_id INT not null ,
    
    -- Logical Cross-Domain References (No physical FKs to Spring Boot)
    policy_id INT NOT NULL,
    car_vin VARCHAR(17) NOT NULL,
    
    -- References main.return_requests(request_id)
    request_id INT UNIQUE NOT NULL,

    -- Audit details captured from the SQS queue message payload
    customer_reason TEXT NOT NULL,
    current_odometer INT NOT NULL,
    status return_status NOT NULL DEFAULT 'PENDING',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE ruby.user_role AS ENUM ('CUSTOMER', 'ADMIN', 'UNDERWRITER');

CREATE TABLE ruby.users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    role user_role NOT NULL DEFAULT 'CUSTOMER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- ── Transactional Outbox: main schema (Java producer) ───────────────────────
--
-- Every SQS message published by the Java service is first written here
-- inside the same DB transaction as the business change.
-- Apache Camel OutboxRelayRoute polls PENDING rows and dispatches to SQS.

CREATE TYPE main.outbox_status AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE main.outbox_messages (
    id               BIGSERIAL           PRIMARY KEY,

    -- Target SQS queue (e.g. 'return-decision-results')
    queue_name       VARCHAR(255)        NOT NULL,

    -- Raw JSON body to send to SQS, exactly as serialized
    payload          TEXT                NOT NULL,

    -- Used as MessageDeduplicationId on FIFO queues to prevent
    -- double-delivery when the relay retries a failed row
    idempotency_key  UUID                NOT NULL DEFAULT gen_random_uuid(),

    -- Lifecycle status (audit trail — rows are never deleted)
    status           main.outbox_status  NOT NULL DEFAULT 'PENDING',

    created_at       TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    sent_at          TIMESTAMPTZ,            -- set when relay delivers to SQS
    failed_at        TIMESTAMPTZ,            -- set when retry_count >= max_retries

    -- Retry tracking
    retry_count      INT                 NOT NULL DEFAULT 0,
    last_error       TEXT,                   -- last exception message

    -- Optional traceability (which business entity triggered this message)
    aggregate_type   VARCHAR(100),           -- e.g. 'ReturnRequest'
    aggregate_id     VARCHAR(100)            -- e.g. '42'
);

-- Relay polling index: fast lookup of PENDING rows in insertion order
CREATE INDEX idx_main_outbox_pending
    ON main.outbox_messages (status, created_at)
    WHERE status = 'PENDING';

-- Enforce idempotency_key uniqueness across all rows
CREATE UNIQUE INDEX idx_main_outbox_idem
    ON main.outbox_messages (idempotency_key);


-- ── Transactional Outbox: ruby schema (Ruby producer) ───────────────────────
--
-- Every SQS message published by the Ruby service is first written here
-- inside the same ActiveRecord transaction as the business change.
-- Sidekiq OutboxRelayJob polls PENDING rows and dispatches to SQS.

CREATE TYPE ruby.outbox_status AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE ruby.outbox_messages (
    id               BIGSERIAL           PRIMARY KEY,

    queue_name       VARCHAR(255)        NOT NULL,
    payload          TEXT                NOT NULL,
    idempotency_key  UUID                NOT NULL DEFAULT gen_random_uuid(),

    status           ruby.outbox_status  NOT NULL DEFAULT 'PENDING',

    created_at       TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    sent_at          TIMESTAMPTZ,
    failed_at        TIMESTAMPTZ,

    retry_count      INT                 NOT NULL DEFAULT 0,
    last_error       TEXT,

    aggregate_type   VARCHAR(100),
    aggregate_id     VARCHAR(100)
);

CREATE INDEX idx_ruby_outbox_pending
    ON ruby.outbox_messages (status, created_at)
    WHERE status = 'PENDING';

CREATE UNIQUE INDEX idx_ruby_outbox_idem
    ON ruby.outbox_messages (idempotency_key);