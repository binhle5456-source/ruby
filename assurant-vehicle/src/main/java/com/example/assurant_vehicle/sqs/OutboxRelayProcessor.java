package com.example.assurant_vehicle.sqs;

import com.example.assurant_vehicle.entity.OutboxMessage;
import com.example.assurant_vehicle.repository.OutboxMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.camel.Exchange;
import org.apache.camel.Processor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.MessageAttributeValue;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/**
 * Camel Processor invoked by OutboxRelayRoute every 3 seconds.
 *
 * For each PENDING outbox row:
 *   1. Sends the payload to the target SQS queue.
 *   2. Uses idempotency_key as MessageDeduplicationId (FIFO queues) and
 *      as a custom message attribute (standard queues) for end-to-end tracing.
 *   3. Marks the row SENT on success, or increments retry_count on failure.
 *      When retry_count reaches outbox.relay.max-retries the row is marked FAILED.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxRelayProcessor implements Processor {

    private final OutboxMessageRepository outboxMessageRepository;
    private final SqsClient sqsClient;

    @Value("${aws.endpoint-url:http://localhost:4566}")
    private String endpointUrl;

    @Value("${aws.region:us-east-1}")
    private String region;

    @Value("${outbox.relay.max-retries:5}")
    private int maxRetries;

    @Override
    public void process(Exchange exchange) {
        List<OutboxMessage> pending =
                outboxMessageRepository.findTop50ByStatusOrderByCreatedAtAsc(
                        OutboxMessage.OutboxStatus.PENDING);

        if (pending.isEmpty()) {
            log.debug("OutboxRelayProcessor: no PENDING messages found");
            return;
        }

        log.info("OutboxRelayProcessor: dispatching {} PENDING message(s)", pending.size());

        for (OutboxMessage msg : pending) {
            dispatch(msg);
        }
    }

    /**
     * Dispatches a single outbox row to SQS and updates its status.
     * Each dispatch runs in its own transaction so one failure does not
     * roll back a batch of successful sends.
     */
    @Transactional
    public void dispatch(OutboxMessage msg) {
        try {
            String queueUrl = sqsClient
                    .getQueueUrl(r -> r.queueName(msg.getQueueName()))
                    .queueUrl();

            SendMessageRequest.Builder requestBuilder = SendMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .messageBody(msg.getPayload())
                    // idempotency_key as custom attribute for standard queues
                    .messageAttributes(Map.of(
                            "IdempotencyKey", MessageAttributeValue.builder()
                                    .dataType("String")
                                    .stringValue(msg.getIdempotencyKey().toString())
                                    .build()
                    ))
                    // MessageDeduplicationId for FIFO queues
                    .messageDeduplicationId(msg.getIdempotencyKey().toString())
                    // MessageGroupId required by FIFO — use queue-level grouping
                    .messageGroupId(msg.getQueueName());

            sqsClient.sendMessage(requestBuilder.build());

            // ── Success ──────────────────────────────────────────────────────
            msg.setStatus(OutboxMessage.OutboxStatus.SENT);
            msg.setSentAt(OffsetDateTime.now());
            outboxMessageRepository.save(msg);
            log.info("OutboxRelayProcessor: message {} SENT to '{}'",
                    msg.getId(), msg.getQueueName());

        } catch (Exception e) {
            // ── Failure ──────────────────────────────────────────────────────
            msg.setRetryCount(msg.getRetryCount() + 1);
            msg.setLastError(e.getMessage());

            if (msg.getRetryCount() >= maxRetries) {
                msg.setStatus(OutboxMessage.OutboxStatus.FAILED);
                msg.setFailedAt(OffsetDateTime.now());
                log.error("OutboxRelayProcessor: message {} FAILED permanently after {} retries (queue='{}') — {}",
                        msg.getId(), msg.getRetryCount(), msg.getQueueName(), e.getMessage());
            } else {
                log.warn("OutboxRelayProcessor: message {} dispatch failed (attempt {}/{}) — {}",
                        msg.getId(), msg.getRetryCount(), maxRetries, e.getMessage());
            }

            outboxMessageRepository.save(msg);
        }
    }
}
