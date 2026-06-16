# Understanding the Transactional Outbox Pattern in Ruby

Your project uses a messaging pattern called the **Transactional Outbox**. This pattern is crucial for reliable messaging in microservice architectures.

## Why Do We Need It?

When your Ruby backend needs to make a database change (e.g., approving a vehicle return) and also send a message to SQS to notify the Java Spring Boot service, a common problem occurs:
- If Ruby saves to the DB but crashes *before* sending to SQS, Java never knows about the return.
- If Ruby sends to SQS first, but the DB save fails, Java thinks a return was approved when it wasn't.

The **Transactional Outbox** guarantees that both actions succeed together, or fail together.

---

## 1. How It Works (The Approach)

Instead of sending the SQS message directly during the API request, your API request only writes to the PostgreSQL database.

Inside a single database transaction, you:
1. Save your business data (e.g., `ReturnRequest.update!(status: 'APPROVED')`).
2. Insert a new row into the `outbox_messages` table containing the exact JSON payload you want to send to SQS.

Because both inserts happen in the same Postgres transaction, they are guaranteed to either fully commit or fully rollback.

Later, a background worker (`OutboxRelayJob`) constantly scans the `outbox_messages` table and reliably forwards the pending messages to SQS.

---

## 2. Code Breakdown

### A. The Database Model: `OutboxMessage`
File: `app/models/outbox_message.rb`

This model maps to the `ruby.outbox_messages` table. 
- It has a `status` column that can be `PENDING`, `SENT`, or `FAILED`.
- It has a helper method `OutboxMessage.enqueue!` to easily create a new message.

### B. Enqueueing a Message
File: `app/graphql/mutations/record_decision.rb`

When you want to send a message, wrap your business logic and the outbox insertion in `ActiveRecord::Base.transaction do`:

```ruby
# Example usage in a GraphQL Mutation or Controller
ActiveRecord::Base.transaction do
  # 1. Update your domain tables (if any)
  # my_model.save!
  
  # 2. Enqueue the SQS payload
  OutboxMessage.enqueue!(
    queue_name:     "return-decision-requests",
    payload:        { requestId: id, status: status }.to_json,
    aggregate_type: "ReturnRequest",
    aggregate_id:   id.to_s
  )
end
```

### C. The Worker: `OutboxRelayJob`
File: `app/jobs/outbox_relay_job.rb`

This is a **Sidekiq background job** that runs continuously.
- **Polling:** It uses a "self-rescheduling" pattern. At the end of the job, it tells Sidekiq to run it again in 5 seconds (`self.class.set(wait: 5.seconds).perform_later`). This ensures almost real-time delivery without needing a strict cron schedule.
- **Fetching:** It grabs the 50 oldest messages where `status = 'PENDING'`.
- **Sending:** For each message, it calls `Sqs::SqsPublisher` to actually push the message to AWS SQS.
- **Error Handling:** 
  - If SQS accepts the message, it updates the DB row to `SENT`.
  - If SQS is down or throws an error, it increments `retry_count`.
  - If it fails 5 times (`MAX_RETRIES`), it marks the row as `FAILED` permanently so administrators can investigate.

---

## 3. How to Use It For New Features

If you build a new feature that needs to send an event to SQS:

1. **Do not call `SqsPublisher` directly in your GraphQL mutations or API controllers.**
2. **Format your JSON payload** as a standard Ruby hash and call `.to_json`.
3. Wrap your database save and the `OutboxMessage.enqueue!` in an `ActiveRecord::Base.transaction`.
4. The `OutboxRelayJob` is completely queue-agnostic. By passing `queue_name: "my-new-queue"`, the relay job will automatically route your message to that specific SQS queue without needing any code changes in the worker!
