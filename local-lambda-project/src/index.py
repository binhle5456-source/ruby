import json
import time
import os
import boto3
from datetime import datetime, timezone, timedelta

# ── SQS client (points to LocalStack inside Docker network) ───────────────────
SQS_ENDPOINT_URL  = os.environ.get("SQS_ENDPOINT_URL", "http://localhost:4566")
RESULT_QUEUE_NAME = os.environ.get("RESULT_QUEUE_NAME", "return-decision-results")
AWS_REGION        = os.environ.get("AWS_DEFAULT_REGION", "us-east-1")

sqs = boto3.client(
    "sqs",
    endpoint_url          = SQS_ENDPOINT_URL,
    region_name           = AWS_REGION,
    aws_access_key_id     = os.environ.get("AWS_ACCESS_KEY_ID", "mock_key"),
    aws_secret_access_key = os.environ.get("AWS_SECRET_ACCESS_KEY", "mock_key"),
)


def handler(event, context):
    """
    Return Decision Validator Lambda.

    Input event (from Spring Boot):
    {
        "requestId":         1,
        "adminIntentStatus": "APPROVED",   # admin's intent: APPROVED or REJECTED
        "adminNotes":        "All good",
        "policyId":          5001,
        "policyStatus":      "ACTIVE",
        "policyStartDate":   "2026-01-01T00:00:00Z",  # ISO-8601
        "allowedReturnDays": 7,
        "returnOdometer":    42750,
        "intakeOdometer":    42300,
        "allowedMaxKm":      500,
        "carVin":            "1HGBH41JXMN109186",
        "userId":            101,
        "customerReason":    "Engine noise"
    }

    Validation Rules:
        1. Odometer delta (returnOdometer - intakeOdometer) <= allowedMaxKm
        2. Days since policyStartDate <= allowedReturnDays
        3. policyStatus == "ACTIVE"

    Returns:
    {
        "requestId":        1,
        "validationPassed": true,
        "finalStatus":      "APPROVED",   # the real final status after validation
        "rejectionReason":  null,
        ...echo of all input fields for Ruby consumer...
    }
    """
    print(f"[Lambda] Received event: {json.dumps(event)}")

    # ── Simulate processing time (4 seconds) ──────────────────────────────────
    print("[Lambda] Starting validation processing... (sleeping 4s to simulate work)")
    time.sleep(4)
    print("[Lambda] Processing complete.")

    # ── Extract fields ─────────────────────────────────────────────────────────
    request_id          = event.get("requestId")
    admin_intent_status = event.get("adminIntentStatus", "APPROVED")
    admin_notes         = event.get("adminNotes", "")
    policy_id           = event.get("policyId")
    policy_status       = event.get("policyStatus", "ACTIVE")
    policy_start_date   = event.get("policyStartDate", "")
    allowed_return_days = int(event.get("allowedReturnDays", 7))
    return_odometer     = int(event.get("returnOdometer", 0))
    intake_odometer     = int(event.get("intakeOdometer", 0))
    allowed_max_km      = int(event.get("allowedMaxKm", 500))
    car_vin             = event.get("carVin", "")
    user_id             = event.get("userId")
    customer_reason     = event.get("customerReason", "")

    # ── Validation Rules ───────────────────────────────────────────────────────
    validation_passed = True
    rejection_reason  = None

    # Rule 1: Odometer check
    km_driven = return_odometer - intake_odometer
    if km_driven > allowed_max_km:
        validation_passed = False
        rejection_reason  = (
            f"Odometer limit exceeded: driven {km_driven} km, "
            f"allowed maximum is {allowed_max_km} km."
        )
        print(f"[Lambda] RULE 1 FAILED: {rejection_reason}")
    else:
        print(f"[Lambda] Rule 1 PASSED: km_driven={km_driven} <= allowed={allowed_max_km}")

    # Rule 2: Return window check
    if validation_passed and policy_start_date:
        try:
            start = datetime.fromisoformat(policy_start_date.replace("Z", "+00:00"))
            days_elapsed = (datetime.now(timezone.utc) - start).days
            if days_elapsed > allowed_return_days:
                validation_passed = False
                rejection_reason  = (
                    f"Return window expired: {days_elapsed} days elapsed, "
                    f"allowed window is {allowed_return_days} days."
                )
                print(f"[Lambda] RULE 2 FAILED: {rejection_reason}")
            else:
                print(f"[Lambda] Rule 2 PASSED: days_elapsed={days_elapsed} <= allowed={allowed_return_days}")
        except Exception as e:
            print(f"[Lambda] WARNING: Could not parse policyStartDate '{policy_start_date}': {e}")

    # Rule 3: Policy must be ACTIVE
    if validation_passed and policy_status != "ACTIVE":
        validation_passed = False
        rejection_reason  = f"Policy is not active (current status: {policy_status})."
        print(f"[Lambda] RULE 3 FAILED: {rejection_reason}")
    else:
        print(f"[Lambda] Rule 3 PASSED: policy_status={policy_status}")

    # ── Determine final status ─────────────────────────────────────────────────
    # If admin intended REJECTED → always REJECTED (regardless of validation)
    # If admin intended APPROVED but validation fails → REJECTED with reason
    if admin_intent_status == "REJECTED":
        final_status = "REJECTED"
        if not rejection_reason:
            rejection_reason = admin_notes or "Rejected by administrator."
    elif validation_passed:
        final_status = "APPROVED"
    else:
        final_status = "REJECTED"

    print(f"[Lambda] Final decision: {final_status} (validationPassed={validation_passed})")

    # ── Build result payload ───────────────────────────────────────────────────
    result = {
        "requestId":        request_id,
        "validationPassed": validation_passed,
        "finalStatus":      final_status,
        "rejectionReason":  rejection_reason,
        "adminNotes":       admin_notes,
        "policyId":         policy_id,
        "carVin":           car_vin,
        "userId":           user_id,
        "customerReason":   customer_reason,
        "returnOdometer":   return_odometer,
        "processedAt":      datetime.now(timezone.utc).isoformat(),
    }

    # ── Return result back to Spring Boot ───────────────────────────────────────
    return {
        "statusCode": 200,
        "body": json.dumps(result),
    }