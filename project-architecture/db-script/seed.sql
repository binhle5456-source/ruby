-- =============================================================================
-- SEED DATA  —  Based on frontend mock data
-- Run against: my_database_dev (PostgreSQL, docker-compose)
-- Schemas: main (Spring Boot / assurant-vehicle) & ruby (be-ruby)
-- =============================================================================

-- ──────────────────────────────────────────────────────────────────────────────
-- 0. Schema setup  (run once if schemas don't exist yet)
-- ──────────────────────────────────────────────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS main;
CREATE SCHEMA IF NOT EXISTS ruby;

-- Enum types (CREATE TYPE is idempotent-safe via DO block)
DO $$ BEGIN
    CREATE TYPE main.user_role      AS ENUM ('CUSTOMER', 'ADMIN', 'UNDERWRITER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE main.car_status     AS ENUM ('AVAILABLE', 'SOLD', 'PENDING_RETURN', 'RETURNED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE main.package_tier   AS ENUM ('BASIC', 'COMPREHENSIVE', 'PREMIUM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE main.policy_status  AS ENUM ('ACTIVE', 'EXPIRED', 'TERMINATED_BY_RETURN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE main.return_status  AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE ruby.return_status  AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- =============================================================================
-- MAIN SCHEMA
-- =============================================================================

-- ──────────────────────────────────────────────────────────────────────────────



-- ──────────────────────────────────────────────────────────────────────────────
-- 2. main.cars
--    Mirrors MOCK_VEHICLES (vehicles.ts)  &  vehicles_controller.rb mock data
--    6 vehicles from frontend + same 5 first in controller (same VINs)
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO main.cars (
  car_id, vin, make, model, manufacture_year, odometer_reading,
  base_price, accident_history_count, has_flood_damage, inspection_notes,
  status, created_at, updated_at
)
VALUES
  -- v001 / car_id=1 : Toyota Camry 2021  (LOW risk)
  (1, '1HGBH41JXMN109186', 'Toyota',        'Camry',   2021, 42300,
   23900.00, 0, FALSE,
   'One-owner vehicle with full dealer service history. Non-smoker, accident-free record verified.',
   'AVAILABLE', '2025-11-01T09:00:00Z', '2025-11-01T09:00:00Z'),

  -- v002 / car_id=2 : Honda Civic 2020  (LOW risk)
  (2, '2T1BURHE0JC026868', 'Honda',          'Civic',   2020, 67500,
   17500.00, 0, FALSE,
   'Reliable and fuel-efficient commuter. Regularly maintained with stamped service book.',
   'AVAILABLE', '2025-10-12T11:00:00Z', '2025-10-12T11:00:00Z'),

  -- v003 / car_id=3 : BMW 3 Series 2019  (MEDIUM risk)
  (3, '3VWF17AT5FM010981', 'BMW',            '3 Series',2019, 89200,
   29800.00, 1, FALSE,
   'Premium executive sedan with sport package. Minor wear on driver seat, otherwise excellent.',
   'AVAILABLE', '2025-09-20T14:00:00Z', '2025-09-20T14:00:00Z'),

  -- v004 / car_id=4 : Ford F-150 2017  (HIGH risk — no premium tier)
  (4, '5XXGN4A79FG437669', 'Ford',           'F-150',   2017, 142800,
   21500.00, 0, FALSE,
   'High-mileage work truck in functional condition. Engine recently serviced. Not eligible for 7-Day Return.',
   'AVAILABLE', '2025-08-05T08:00:00Z', '2025-08-05T08:00:00Z'),

  -- v005 / car_id=5 : Mercedes-Benz C-Class 2022  (LOW risk)
  (5, '7FARBH41JXMN109ZZ', 'Mercedes-Benz', 'C-Class', 2022, 28900,
   41500.00, 0, FALSE,
   'Nearly-new luxury sedan with full AMG Sport package. Single owner, dealer maintained. Eligible for 7-Day Return.',
   'PENDING_RETURN', '2025-11-15T10:00:00Z', '2025-11-15T10:00:00Z'),

  -- v006 / car_id=6 : Hyundai Tucson 2021  (LOW risk)
  (6, '9BWZZZ377VT004251', 'Hyundai',        'Tucson',  2021, 55100,
   20900.00, 0, FALSE,
   'Family SUV with panoramic sunroof and BOSE sound system. Clean history, second owner.',
   'PENDING_RETURN', '2025-10-28T09:30:00Z', '2025-10-28T09:30:00Z')

ON CONFLICT (car_id) DO NOTHING;

SELECT setval('main.cars_car_id_seq', 100);


-- ──────────────────────────────────────────────────────────────────────────────
-- 3. main.insurance_packages
--    18 packages mirroring MOCK_INSURANCE_PACKAGES (vehicles.ts)
--    v004 (HIGH risk) has no premium tier → is_active = FALSE, premium_price=0
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO main.insurance_packages (
  package_id, car_id, tier, premium_price, coverage_limit,
  has_return_policy_benefit, allowed_return_days, allowed_return_max_km, is_active
)
VALUES
  -- ── v001 (Toyota Camry) ────────────────────────────────────────────────────
  (1,  1, 'BASIC',         89.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (2,  1, 'COMPREHENSIVE',149.00, 150000.00,  FALSE, 0, 0,   TRUE),
  (3,  1, 'PREMIUM',      199.00, 300000.00,  TRUE,  7, 500, TRUE),

  -- ── v002 (Honda Civic) ─────────────────────────────────────────────────────
  (4,  2, 'BASIC',         72.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (5,  2, 'COMPREHENSIVE',119.00, 120000.00,  FALSE, 0, 0,   TRUE),
  (6,  2, 'PREMIUM',      159.00, 250000.00,  TRUE,  7, 500, TRUE),

  -- ── v003 (BMW 3 Series) ────────────────────────────────────────────────────
  (7,  3, 'BASIC',        118.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (8,  3, 'COMPREHENSIVE',189.00, 180000.00,  FALSE, 0, 0,   TRUE),
  (9,  3, 'PREMIUM',      249.00, 350000.00,  TRUE,  7, 500, TRUE),

  -- ── v004 (Ford F-150 — HIGH RISK, no premium) ─────────────────────────────
  (10, 4, 'BASIC',        142.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (11, 4, 'COMPREHENSIVE',218.00, 120000.00,  FALSE, 0, 0,   TRUE),
  (12, 4, 'PREMIUM',        0.00,      0.00,  FALSE, 0, 0,   FALSE),  -- disabled

  -- ── v005 (Mercedes-Benz C-Class) ──────────────────────────────────────────
  (13, 5, 'BASIC',        159.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (14, 5, 'COMPREHENSIVE',248.00, 250000.00,  FALSE, 0, 0,   TRUE),
  (15, 5, 'PREMIUM',      319.00, 500000.00,  TRUE,  7, 500, TRUE),

  -- ── v006 (Hyundai Tucson) ─────────────────────────────────────────────────
  (16, 6, 'BASIC',         84.00,  50000.00,  FALSE, 0, 0,   TRUE),
  (17, 6, 'COMPREHENSIVE',134.00, 140000.00,  FALSE, 0, 0,   TRUE),
  (18, 6, 'PREMIUM',      179.00, 280000.00,  TRUE,  7, 500, TRUE)

ON CONFLICT (car_id, tier) DO NOTHING;

SELECT setval('main.insurance_packages_package_id_seq', 100);


-- ──────────────────────────────────────────────────────────────────────────────
-- 4. main.policies
--    pol-001 → Alex Morgan   buys v001 with PREMIUM package
--    pol-002 → Alex Morgan   buys v002 with COMPREHENSIVE package
--    pol-003 → Sarah Johnson buys v005 with PREMIUM package  (return rr-001)
--    pol-004 → Michael Chen  buys v001 with PREMIUM package  (return rr-002)
--    pol-005 → Emily Rodriguez buys v006 with PREMIUM package(return rr-003)
--    pol-006 → David Park    buys v003 with PREMIUM package  (return rr-004)
--
--    Note: pol-003 and pol-004 reference the same car (v001/v005) in different
--          states — in a real system the status would be updated after return.
--          Dates use fixed values representative of the mock (5 days ago / 3 days ago etc.)
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO main.policies (
  policy_id, policy_number, user_id, car_id, package_id,
  total_amount_paid, coverage_start_date, coverage_end_date,
  status, created_at, updated_at
)
VALUES
  -- pol-001 : Alex Morgan → Toyota Camry (PREMIUM)
  -- totalPaid = vehicleCost(23900) + insurancePremium(199) + tax(2409) = 26508
  (1, 'POL-2025-001', 1, 1, 3,
   26508.00,
   NOW() - INTERVAL '5 days',
   NOW() - INTERVAL '5 days' + INTERVAL '1 year',
   'ACTIVE',
   NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'),

  -- pol-002 : Alex Morgan → Honda Civic (COMPREHENSIVE)
  -- totalPaid = 17500 + 119 + 1762 = 19381
  (2, 'POL-2025-002', 1, 2, 5,
   19381.00,
   NOW() - INTERVAL '30 days',
   NOW() - INTERVAL '30 days' + INTERVAL '1 year',
   'ACTIVE',
   NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days'),

  -- pol-003 : Sarah Johnson → Mercedes-Benz C-Class (PREMIUM) — return submitted
  -- totalPaid = 41500 + 319 + 4165 = 45984  (estimated tax ~10%)
  (3, 'POL-2025-003', 2, 5, 15,
   45984.00,
   NOW() - INTERVAL '1 day',
   NOW() - INTERVAL '1 day' + INTERVAL '1 year',
   'ACTIVE',
   NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),

  -- pol-004 : Michael Chen → Toyota Camry (PREMIUM) — return under review
  -- totalPaid = 23900 + 199 + 2409 = 26508
  (4, 'POL-2025-004', 3, 1, 3,
   26508.00,
   NOW() - INTERVAL '3 days',
   NOW() - INTERVAL '3 days' + INTERVAL '1 year',
   'ACTIVE',
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),

  -- pol-005 : Emily Rodriguez → Hyundai Tucson (PREMIUM) — return approved
  -- totalPaid = 20900 + 179 + 2098 = 23177  (estimated tax ~10%)
  (5, 'POL-2025-005', 4, 6, 18,
   23177.00,
   NOW() - INTERVAL '5 days',
   NOW() - INTERVAL '5 days' + INTERVAL '1 year',
   'TERMINATED_BY_RETURN',
   NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day'),

  -- pol-006 : David Park → BMW 3 Series (PREMIUM) — return submitted
  -- totalPaid = 29800 + 249 + 2994 = 33043  (estimated tax ~10%)
  (6, 'POL-2025-006', 5, 3, 9,
   33043.00,
   NOW() - INTERVAL '2 days',
   NOW() - INTERVAL '2 days' + INTERVAL '1 year',
   'ACTIVE',
   NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days')

ON CONFLICT (policy_id) DO NOTHING;

SELECT setval('main.policies_policy_id_seq', 100);


-- ──────────────────────────────────────────────────────────────────────────────
-- 5. main.return_requests
--    4 requests from MOCK_RETURN_REQUESTS (return-requests.ts)
--    processed_by → user_id=100 (James Donovan, Underwriter) for resolved ones
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO main.return_requests (
  request_id, policy_id, customer_reason,
  return_odometer_reading, photo_urls,
  status, admin_notes, processed_by, processed_at,
  created_at, updated_at
)
VALUES
  -- rr-001 : Sarah Johnson → Mercedes C-Class, PENDING (urgency 9)
  (1, 3,
   'Engine making knocking sounds at startup. Took to independent mechanic who said timing chain may be loose. This is unacceptable for a nearly-new vehicle.',
   29180,
   ARRAY[
     'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&q=80',
     'https://images.unsplash.com/photo-1503736334544-29f27754b43a?w=600&q=80',
     'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=600&q=80',
     'https://images.unsplash.com/photo-1506542917970-b07d758b8e5b?w=600&q=80'
   ],
   'PENDING', NULL, NULL, NULL,
   NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),

  -- rr-002 : Michael Chen → Toyota Camry, PENDING (under_review → PENDING in DB)
  (2, 4,
   'My situation has changed and I no longer need this vehicle. The car is in perfect condition.',
   42650,
   ARRAY[
     'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=600&q=80',
     'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80',
     'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
     'https://images.unsplash.com/photo-1542362567-b07e54358753?w=600&q=80'
   ],
   'PENDING', NULL, NULL, NULL,
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),

  -- rr-003 : Emily Rodriguez → Hyundai Tucson, APPROVED
  (3, 5,
   'Vehicle has been stuttering at highway speeds and fuel consumption is much higher than advertised.',
   55720,
   ARRAY[
     'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&q=80',
     'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&q=80',
     'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=600&q=80',
     'https://images.unsplash.com/photo-1581650107963-3e8c1f48241b?w=600&q=80'
   ],
   'APPROVED',
   'Approved despite slight odometer excess due to confirmed mechanical defect verified by our inspection team.',
   100, NOW() - INTERVAL '1 day',
   NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day'),

  -- rr-004 : David Park → BMW 3 Series, PENDING (misrepresentation, urgency 8)
  (4, 6,
   'Carfax shows an accident that was not disclosed at time of sale.',
   89890,
   ARRAY[
     'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=600&q=80',
     'https://images.unsplash.com/photo-1617814076668-67dba1f6b4ea?w=600&q=80',
     'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=600&q=80',
     'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=600&q=80'
   ],
   'PENDING', NULL, NULL, NULL,
   NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days')

ON CONFLICT (request_id) DO NOTHING;

SELECT setval('main.return_requests_request_id_seq', 100);


-- =============================================================================
-- RUBY SCHEMA
-- =============================================================================

-- ──────────────────────────────────────────────────────────────────────────────
-- 6. ruby.user_return_history
--    Audit log — mirrors return_histories_controller.rb mock data (be-ruby).
--    These records are written by be-ruby when it processes SQS messages
--    from assurant-vehicle.
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO ruby.user_return_history (
  history_id, user_id, policy_id, car_vin,
  customer_reason, current_odometer, status, created_at
)
VALUES
  -- history_id=1 : Alex Morgan (user 1) → Toyota Camry pol-001 → PENDING
  (1, 1, 1, '1HGBH41JXMN109186',
   'Transmission noise after purchase',
   42750, 'PENDING', '2025-12-01T08:30:00Z'),

  -- history_id=2 : Sarah Johnson (user 2) → Honda Civic pol-002 → APPROVED
  (2, 1, 2, '2T1BURHE0JC026868',
   'Air conditioning not working properly',
   68100, 'APPROVED', '2025-11-28T14:15:00Z'),

  -- history_id=3 : Michael Chen (user 3) → BMW pol-006 → REJECTED
  (3, 3, 6, '3VWF17AT5FM010981',
   'Changed mind about the vehicle',
   89450, 'REJECTED', '2025-11-20T10:00:00Z'),

  -- history_id=4 : Sarah Johnson (user 2) → Mercedes C-Class pol-003 → PENDING
  --   (corresponds to return request rr-001 / mechanical issue)
  (4, 2, 3, '7FARBH41JXMN109ZZ',
   'Engine making knocking sounds at startup. Timing chain may be loose.',
   29180, 'PENDING', NOW() - INTERVAL '1 day'),

  -- history_id=5 : Emily Rodriguez (user 4) → Hyundai Tucson pol-005 → APPROVED
  --   (corresponds to return request rr-003)
  (5, 4, 5, '9BWZZZ377VT004251',
   'Vehicle stuttering at highway speeds, fuel consumption higher than advertised.',
   55720, 'APPROVED', NOW() - INTERVAL '5 days')

ON CONFLICT (history_id) DO NOTHING;

SELECT setval('ruby.user_return_history_history_id_seq', 100);


-- 1. ruby.users
--    usr-001 → customer who bought v001 (pol-001) and v002 (pol-002)
--    usr-002 → Sarah Johnson   (return rr-001, v005)
--    usr-003 → Michael Chen    (return rr-002, v001)
--    usr-004 → Emily Rodriguez (return rr-003, v006)
--    usr-005 → David Park      (return rr-004, v003)
--    usr-100 → Admin / Underwriter James Donovan
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO ruby.users (user_id, email, password_hash, full_name, phone_number, role, created_at, updated_at)
VALUES
  (1,  'alex.morgan@example.com',   '$2b$12$placeholder_hash_001', 'Alex Morgan',       '+1-555-0101', 'CUSTOMER',    '2025-10-01T00:00:00Z', '2025-10-01T00:00:00Z'),
  (2,  'sarah.johnson@example.com', '$2b$12$placeholder_hash_002', 'Sarah Johnson',     '+1-555-0102', 'CUSTOMER',    '2025-10-05T00:00:00Z', '2025-10-05T00:00:00Z'),
  (3,  'michael.chen@example.com',  '$2b$12$placeholder_hash_003', 'Michael Chen',      '+1-555-0103', 'CUSTOMER',    '2025-10-10T00:00:00Z', '2025-10-10T00:00:00Z'),
  (4,  'emily.rodriguez@example.com','$2b$12$placeholder_hash_004','Emily Rodriguez',   '+1-555-0104', 'CUSTOMER',    '2025-10-15T00:00:00Z', '2025-10-15T00:00:00Z'),
  (5,  'david.park@example.com',    '$2b$12$placeholder_hash_005', 'David Park',        '+1-555-0105', 'CUSTOMER',    '2025-10-20T00:00:00Z', '2025-10-20T00:00:00Z'),
  (100,'james.donovan@insuredrive.com','$2b$12$placeholder_hash_100','James Donovan',  '+1-555-0100', 'UNDERWRITER', '2025-01-01T00:00:00Z', '2025-01-01T00:00:00Z')
ON CONFLICT (user_id) DO NOTHING;

-- Reset sequence so next INSERT auto-increment starts above 100
SELECT setval('ruby.users_user_id_seq', 200);

-- =============================================================================
-- VERIFICATION QUERIES (optional — run to confirm row counts)
-- =============================================================================
-- SELECT 'main.users'              AS tbl, COUNT(*) FROM main.users;
-- SELECT 'main.cars'               AS tbl, COUNT(*) FROM main.cars;
-- SELECT 'main.insurance_packages' AS tbl, COUNT(*) FROM main.insurance_packages;
-- SELECT 'main.policies'           AS tbl, COUNT(*) FROM main.policies;
-- SELECT 'main.return_requests'    AS tbl, COUNT(*) FROM main.return_requests;
-- SELECT 'ruby.user_return_history'AS tbl, COUNT(*) FROM ruby.user_return_history;

