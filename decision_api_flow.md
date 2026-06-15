# Flow: `PATCH /api/v1/return_requests/:id/decision`

This document traces every line of code involved when an admin approves or rejects a return request.

---

## Big Picture

```
Admin UI
  │  PATCH /api/v1/return_requests/42/decision { status: "APPROVED" }
  ▼
[Ruby on Rails — be-ruby]
  │  Writes PENDING row → ruby.outbox_messages  (atomic DB transaction)
  │  Returns 202 Accepted immediately  ← API returns here, nothing more synchronous
  ▼
[OutboxRelayJob — Ruby Sidekiq]  (runs every 5s)
  │  Reads PENDING rows → Calls SqsPublisher.publish_raw(...)
  │  Sends to SQS queue: "return-decision-requests"
  │  Marks row SENT
  ▼
[SQS Queue: return-decision-requests]  (LocalStack / AWS)
  ▼
[Apache Camel Route — Spring Boot / ReturnDecisionRoute]
  │  Polls SQS every 2s
  │  Deserializes JSON → ReturnDecisionMessage
  │  Calls ReturnDecisionProcessorService.markUnderReviewAndProcess()
  ▼
[ReturnDecisionProcessorService — @Transactional]
  │  Fetches ReturnRequest from DB
  │  Sets status = UNDER_REVIEW  → commits to main.return_requests
  │  Eagerly loads Policy + Car + InsurancePackage (avoid LazyInit in async)
  │  Hands off to ReturnDecisionBackgroundService.processInBackground()  (@Async)
  ▼
[ReturnDecisionBackgroundService — background thread, @Async]
  │  Calls LambdaInvokerService.invokeDecisionValidator(...)
  │    → Sends request payload to AWS Lambda (simulated ~10s sleep)
  │    → Gets back LambdaValidationResult
  │
  │  In one atomic @Transactional:
  │    ① Sets status = APPROVED or REJECTED in main.return_requests
  │    ② Writes PENDING row to main.outbox_messages (via OutboxService)
  ▼
[OutboxRelayRoute — Apache Camel Timer, Spring Boot]  (every 3s)
  │  OutboxRelayProcessor polls main.outbox_messages for PENDING rows
  │  Sends payload to SQS queue: "return-decision-results"
  │  Marks row SENT
  ▼
[SQS Queue: return-decision-results]
  ▼
[DecisionResultConsumer — Ruby background thread]
  │  Long-polls SQS every 5s
  │  Parses payload
  │  Upserts row in ruby.user_return_history
  │  Deletes (ACKs) the SQS message
```

---

## Step 1 — Admin hits the API

**Request:**
```http
PATCH /api/v1/return_requests/42/decision
Content-Type: application/json

{ "status": "APPROVED", "admin_notes": "All checks passed." }
```

---

## Step 2 — Ruby Router

**File:** [routes.rb](file:///Users/benle/Desktop/study/be-ruby/config/routes.rb#L25-L25)

```ruby
patch "return_requests/:id/decision", to: "return_requests#decision"
```

Rails routes to `Api::V1::ReturnRequestsController#decision`.

---

## Step 3 — Ruby Controller: `decision`

**File:** [return_requests_controller.rb](file:///Users/benle/Desktop/study/be-ruby/app/controllers/api/v1/return_requests_controller.rb#L54-L79)

```ruby
def decision
  # 1. Build the JSON payload that will eventually land in SQS
  payload = {
    requestId:  params[:id].to_i,   # e.g. 42
    status:     rr_params[:status] || "APPROVED",
    adminNotes: rr_params[:admin_notes]
  }.to_json

  # 2. Open a DB transaction
  ActiveRecord::Base.transaction do
    # 3. Insert one PENDING row into ruby.outbox_messages
    #    This is the Transactional Outbox Pattern:
    #    The SQS send does NOT happen here. A DB row is written atomically.
    #    If the process crashes after this line, the row still exists and
    #    will be retried by OutboxRelayJob.
    OutboxMessage.enqueue!(
      queue_name:     "return-decision-requests",
      payload:        payload,
      aggregate_type: "ReturnRequest",
      aggregate_id:   params[:id].to_s  # "42"
    )
  end

  # 4. Return 202 Accepted immediately (no waiting for SQS or Java)
  render json: {
    data: {
      request_id: params[:id],
      status:     "UNDER_REVIEW",
      message:    "Decision queued for processing"
    }
  }, status: :accepted
rescue => e
  render json: { error: e.message }, status: :internal_server_error
end
```

> **Why 202 and not 200?** The decision is *queued*, not *processed*. The actual
> DB changes happen asynchronously after SQS and Lambda complete.

---

## Step 4 — `OutboxMessage.enqueue!` writes to `ruby.outbox_messages`

**File:** [outbox_message.rb](file:///Users/benle/Desktop/study/be-ruby/app/models/outbox_message.rb#L56-L64)

```ruby
def self.enqueue!(queue_name:, payload:, aggregate_type: nil, aggregate_id: nil)
  create!(
    queue_name:     queue_name,        # "return-decision-requests"
    payload:        payload,           # '{"requestId":42,"status":"APPROVED",...}'
    aggregate_type: aggregate_type,    # "ReturnRequest"
    aggregate_id:   aggregate_id       # "42"
    # status defaults to 'PENDING' via DB DEFAULT
  )
end
```

**Row in `ruby.outbox_messages` after this:**
| id | queue_name | payload | status | retry_count |
|----|-----------|---------|--------|-------------|
| 99 | return-decision-requests | `{"requestId":42,...}` | PENDING | 0 |

---

## Step 5 — `OutboxRelayJob` picks up the PENDING row (Sidekiq)

**File:** [outbox_relay_job.rb](file:///Users/benle/Desktop/study/be-ruby/app/jobs/outbox_relay_job.rb)

This Sidekiq job runs every minute via `config/recurring.yml`, and also self-reschedules every **5 seconds** for near-real-time delivery.

```ruby
def perform
  pending_messages = OutboxMessage.pending.oldest_first.limit(50)
  # → finds our row with status = "PENDING"

  pending_messages.each { |msg| dispatch(msg) }

  # Self-reschedule for sub-minute polling
  self.class.set(wait: 5.seconds).perform_later
end

def dispatch(msg)
  publisher = Sqs::SqsPublisher.new
  publisher.publish_raw(
    queue_name:      msg.queue_name,      # "return-decision-requests"
    message_body:    msg.payload,         # raw JSON string
    idempotency_key: msg.idempotency_key  # UUID for tracing
  )

  msg.update!(status: :sent, sent_at: Time.current)
  # → Row is now: status = "SENT", sent_at = now

rescue => e
  msg.update!(retry_count: msg.retry_count + 1, last_error: e.message)
  # if retry_count >= 5 → status = "FAILED"
end
```

---

## Step 6 — `SqsPublisher.publish_raw` sends to SQS

**File:** [sqs_publisher.rb](file:///Users/benle/Desktop/study/be-ruby/app/services/sqs/sqs_publisher.rb#L39-L53)

```ruby
def publish_raw(queue_name:, message_body:, idempotency_key:)
  queue_url = @client.get_queue_url(queue_name: queue_name).queue_url
  # → "http://localhost:4566/000000000000/return-decision-requests"

  @client.send_message(
    queue_url:    queue_url,
    message_body: message_body,   # '{"requestId":42,"status":"APPROVED",...}'
    message_attributes: {
      "IdempotencyKey" => {
        data_type:    "String",
        string_value: idempotency_key.to_s
      }
    }
  )
end
```

The message lands in the SQS queue: **`return-decision-requests`**.

---

## Step 7 — Spring Boot Camel Route polls SQS

**File:** [ReturnDecisionRoute.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/sqs/ReturnDecisionRoute.java)

```java
from("aws2-sqs://" + requestQueueName  // "return-decision-requests"
    + "?deleteAfterRead=true"          // ACK by deleting after success
    + "&maxMessagesPerPoll=10"
    + "&delay=2000")                   // poll every 2 seconds
    .routeId("return-decision-sqs-consumer")
    .unmarshal().json(ReturnDecisionMessage.class)
    // → JSON becomes: ReturnDecisionMessage { requestId=42, status="APPROVED", adminNotes="..." }
    .process(exchange -> {
        ReturnDecisionMessage message = exchange.getIn().getBody(ReturnDecisionMessage.class);
        boolean found = processorService.markUnderReviewAndProcess(message);
        if (!found) exchange.setRouteStop(true);
    });
```

---

## Step 8 — `ReturnDecisionProcessorService` — Fast Synchronous Part

**File:** [ReturnDecisionProcessorService.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/service/ReturnDecisionProcessorService.java)

```java
@Transactional
public boolean markUnderReviewAndProcess(ReturnDecisionMessage message) {
    // 1. Load the return request by ID
    Optional<ReturnRequest> optionalRr = returnRequestRepository.findById(message.getRequestId());
    // → fetches from main.return_requests WHERE request_id = 42

    ReturnRequest rr = optionalRr.get();

    // 2. Immediately set UNDER_REVIEW and commit
    rr.setStatus(ReturnRequest.ReturnStatus.UNDER_REVIEW);
    returnRequestRepository.saveAndFlush(rr);
    // → UPDATE main.return_requests SET status='UNDER_REVIEW' WHERE request_id=42
    // → COMMIT — UI will now see "Under Review"

    // 3. Eagerly load lazy associations so the background thread doesn't
    //    get a LazyInitializationException when the Hibernate session is closed
    Hibernate.initialize(rr.getPolicy());
    Hibernate.initialize(rr.getPolicy().getCar());
    Hibernate.initialize(rr.getPolicy().getInsurancePackage());

    // 4. Kick off the long-running work on a background thread (@Async)
    backgroundService.processInBackground(rr, message);

    return true; // Camel Processor returns, message is ACKd from SQS
}
```

> **Database state after Step 8:**
> `main.return_requests` → status = **UNDER_REVIEW**

---

## Step 9 — `ReturnDecisionBackgroundService` — Async Background Thread

**File:** [ReturnDecisionBackgroundService.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/service/ReturnDecisionBackgroundService.java)

```java
@Async   // ← runs in Spring's async thread pool, separate from the Camel thread
public void processInBackground(ReturnRequest rr, ReturnDecisionMessage message) {
    // Step A: Call AWS Lambda for validation (takes ~10 seconds in dev)
    LambdaValidationResult result = lambdaInvokerService.invokeDecisionValidator(
        rr, message.getStatus(), message.getAdminNotes()
    );

    // Step B: Save final decision + enqueue outbox row — ONE atomic transaction
    applyFinalDecisionAndEnqueue(rr.getRequestId(), result);
}
```

---

## Step 10 — `LambdaInvokerService` — Calls AWS Lambda

**File:** [LambdaInvokerService.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/service/LambdaInvokerService.java)

```java
public LambdaValidationResult invokeDecisionValidator(
        ReturnRequest request, String status, String adminNotes) {

    Thread.sleep(10000); // simulates real Lambda cold start/execution time

    // Build the payload for Lambda
    Map<String, Object> payload = new HashMap<>();
    payload.put("requestId",       request.getRequestId());    // 42
    payload.put("adminIntentStatus", status);                  // "APPROVED"
    payload.put("adminNotes",      adminNotes);
    payload.put("policyId",        policy.getPolicyId());
    payload.put("policyStatus",    policy.getStatus());
    payload.put("allowedReturnDays", pkg.getAllowedReturnDays()); // 7 for Premium
    payload.put("returnOdometer",  request.getReturnOdometerReading());
    payload.put("intakeOdometer",  car.getOdometerReading());
    payload.put("allowedMaxKm",    pkg.getAllowedReturnMaxKm());  // 500
    payload.put("carVin",          car.getVin());
    payload.put("userId",          policy.getUserId());

    InvokeResponse invokeResponse = lambdaClient.invoke(
        InvokeRequest.builder()
            .functionName("return-decision-validator")
            .payload(SdkBytes.fromUtf8String(objectMapper.writeValueAsString(payload)))
            .build()
    );

    // Lambda returns: { statusCode: 200, body: "{ \"validationPassed\": true, ... }" }
    Map<String, Object> responseMap = objectMapper.readValue(
        invokeResponse.payload().asUtf8String(), Map.class
    );
    String bodyString = (String) responseMap.get("body");

    return objectMapper.readValue(bodyString, LambdaValidationResult.class);
    // → LambdaValidationResult { validationPassed=true, finalStatus="APPROVED",
    //                            requestId=42, carVin="1HG...", userId=1, ... }
}
```

---

## Step 11 — Apply Final Decision + Enqueue Outbox (One Atomic Transaction)

**File:** [ReturnDecisionBackgroundService.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/service/ReturnDecisionBackgroundService.java#L74-L108)

```java
@Transactional
public void applyFinalDecisionAndEnqueue(Long requestId, LambdaValidationResult result) {

    // 1. Re-fetch entity fresh (detached entity is stale from background thread)
    ReturnRequest finalRr = returnRequestRepository.findById(requestId).orElseThrow(...);

    // 2. Apply the Lambda's verdict
    if (result.getValidationPassed()) {
        finalRr.setStatus(ReturnRequest.ReturnStatus.valueOf(result.getFinalStatus()));
        // → APPROVED
    } else {
        finalRr.setStatus(ReturnRequest.ReturnStatus.REJECTED);
        finalRr.setAdminNotes(result.getRejectionReason());
    }
    finalRr.setProcessedAt(OffsetDateTime.now());
    returnRequestRepository.saveAndFlush(finalRr);
    // → UPDATE main.return_requests SET status='APPROVED', processed_at=now() ...

    // 3. Enqueue result to main.outbox_messages IN THE SAME TRANSACTION
    String payload = objectMapper.writeValueAsString(result);
    outboxService.enqueue(
        "return-decision-results",    // target SQS queue
        payload,                      // JSON with finalStatus, carVin, userId, etc.
        "ReturnRequest",
        String.valueOf(requestId)
    );
    // → INSERT INTO main.outbox_messages (queue_name, payload, status)
    //             VALUES ('return-decision-results', '...', 'PENDING')
    // COMMIT — both the status update AND outbox row are atomic
}
```

> **Database state after Step 11:**
> - `main.return_requests` → status = **APPROVED**
> - `main.outbox_messages` → new PENDING row targeting `return-decision-results`

---

## Step 12 — Java `OutboxRelayRoute` picks up the result outbox row

**File:** [OutboxRelayRoute.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/sqs/OutboxRelayRoute.java)

```java
// Apache Camel timer fires every 3 seconds
from("timer://outbox-relay?period=3000&fixedRate=true")
    .routeId("outbox-relay-route")
    .process(outboxRelayProcessor);  // → OutboxRelayProcessor
```

**File:** [OutboxRelayProcessor.java](file:///Users/benle/Desktop/study/assurant-vehicle/src/main/java/com/example/assurant_vehicle/sqs/OutboxRelayProcessor.java)

```java
public void process(Exchange exchange) {
    List<OutboxMessage> pending =
        outboxMessageRepository.findTop50ByStatusOrderByCreatedAtAsc(PENDING);
    // → finds our row in main.outbox_messages

    for (OutboxMessage msg : pending) {
        dispatch(msg);
    }
}

@Transactional
public void dispatch(OutboxMessage msg) {
    String queueUrl = sqsClient
        .getQueueUrl(r -> r.queueName(msg.getQueueName()))  // "return-decision-results"
        .queueUrl();

    sqsClient.sendMessage(
        SendMessageRequest.builder()
            .queueUrl(queueUrl)
            .messageBody(msg.getPayload())   // LambdaValidationResult JSON
            .messageAttributes(Map.of(
                "IdempotencyKey", MessageAttributeValue.builder()
                    .dataType("String")
                    .stringValue(msg.getIdempotencyKey().toString())
                    .build()
            ))
            .build()
    );

    msg.setStatus(OutboxMessage.OutboxStatus.SENT);
    msg.setSentAt(OffsetDateTime.now());
    outboxMessageRepository.save(msg);
    // → UPDATE main.outbox_messages SET status='SENT', sent_at=now() WHERE id=...
}
```

The message lands in the SQS queue: **`return-decision-results`**.

---

## Step 13 — Ruby `DecisionResultConsumer` syncs to local history DB

**File:** [decision_result_consumer.rb](file:///Users/benle/Desktop/study/be-ruby/app/services/sqs/decision_result_consumer.rb)

This runs in a **background thread started at Rails boot** (see `sqs_consumer.rb` initializer).

```ruby
def start_polling
  Thread.new do
    loop do
      response = @client.receive_message(
        queue_url:           @queue_url,  # "return-decision-results"
        max_number_of_messages: 10,
        wait_time_seconds:   5  # long polling
      )

      response.messages.each do |message|
        process_message(message)

        # ACK — delete from SQS after successful processing
        @client.delete_message(
          queue_url:      @queue_url,
          receipt_handle: message.receipt_handle
        )
      end
    end
  end
end

def process_message(message)
  payload = JSON.parse(message.body)
  # payload = { "requestId" => 42, "finalStatus" => "APPROVED",
  #             "carVin" => "1HG...", "userId" => 1, ... }

  ActiveRecord::Base.connection_pool.with_connection do
    history = UserReturnHistory.find_or_initialize_by(request_id: payload["requestId"])

    history.user_id         = payload["userId"]      # 1
    history.policy_id       = payload["policyId"]    # 7
    history.car_vin         = payload["carVin"]      # "1HGBH41J..."
    history.customer_reason = payload["customerReason"] || ""
    history.current_odometer = payload["returnOdometer"]
    history.status          = payload["finalStatus"] # "APPROVED"

    history.save!
    # → INSERT INTO ruby.user_return_history (...) ON CONFLICT UPDATE ...
  end
rescue => e
  raise e  # prevents ACK, so SQS redelivers
end
```

> **Database state after Step 13:**
> `ruby.user_return_history` → new or updated row with status **APPROVED**

---

## Full Database State After All Steps

| Table | Key | Before | After |
|---|---|---|---|
| `main.return_requests` | status | PENDING | APPROVED |
| `main.return_requests` | processed_at | null | now() |
| `main.cars` | status | PENDING_RETURN | AVAILABLE |
| `main.policies` | status | ACTIVE | TERMINATED_BY_RETURN |
| `ruby.outbox_messages` (Ruby) | status | PENDING | SENT |
| `main.outbox_messages` (Java) | status | PENDING | SENT |
| `ruby.user_return_history` | status | (none) | APPROVED |

---

## Timeline Summary

```
t=0s    Admin calls PATCH /api/v1/return_requests/42/decision
t=0s    Ruby writes PENDING to ruby.outbox_messages
t=0s    Ruby returns 202 Accepted ← API is done
t=5s    OutboxRelayJob sends JSON to SQS: return-decision-requests
t=7s    Spring Boot Camel polls SQS, receives message
t=7s    Spring Boot sets status = UNDER_REVIEW (committed immediately)
t=7s    @Async thread starts — calls Lambda
t=17s   Lambda responds (10s simulated delay in dev)
t=17s   Spring Boot saves APPROVED + writes PENDING to main.outbox_messages (1 tx)
t=20s   OutboxRelayRoute sends result to SQS: return-decision-results
t=25s   Ruby DecisionResultConsumer receives result, saves to user_return_history
```
