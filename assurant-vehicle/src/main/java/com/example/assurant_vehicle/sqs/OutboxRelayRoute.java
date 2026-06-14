package com.example.assurant_vehicle.sqs;

import lombok.RequiredArgsConstructor;
import org.apache.camel.builder.RouteBuilder;
import org.springframework.stereotype.Component;

/**
 * Apache Camel route that periodically scans main.outbox_messages for
 * PENDING rows and dispatches each one to its target SQS queue.
 *
 * Flow:
 *   timer (every 3 s)
 *     → OutboxRelayProcessor
 *         → for each PENDING row:
 *               SqsClient.sendMessage(queueName, payload, idempotencyKey)
 *               → success: status=SENT, sent_at=now()
 *               → failure: retry_count++, last_error=...
 *                           if retry_count >= max_retries → status=FAILED
 */
@Component
@RequiredArgsConstructor
public class OutboxRelayRoute extends RouteBuilder {

    private final OutboxRelayProcessor outboxRelayProcessor;

    @Override
    public void configure() {

        onException(Exception.class)
                .handled(true)
                .log("OutboxRelayRoute unexpected error: ${exception.message}");

        from("timer://outbox-relay?period=3000&fixedRate=true")
                .routeId("outbox-relay-route")
                .log("OutboxRelayRoute: scanning for PENDING outbox messages")
                .process(outboxRelayProcessor);
    }
}
