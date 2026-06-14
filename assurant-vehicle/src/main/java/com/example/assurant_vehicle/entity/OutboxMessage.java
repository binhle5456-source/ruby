package com.example.assurant_vehicle.entity;

import com.example.assurant_vehicle.config.OutboxStatusConverter;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * JPA entity for main.outbox_messages.
 *
 * Every SQS message produced by this service is first inserted here
 * within the same @Transactional method that performs the business DB write.
 * OutboxRelayRoute (Apache Camel) polls PENDING rows and dispatches them
 * to the target SQS queue, then marks each row SENT or FAILED.
 *
 * Rows are never deleted — they serve as an audit trail.
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "outbox_messages", schema = "main")
public class OutboxMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Target SQS queue name, e.g. "return-decision-results". */
    @Column(name = "queue_name", nullable = false, length = 255)
    private String queueName;

    /** Raw JSON body exactly as it will be sent to SQS. */
    @Column(name = "payload", nullable = false, columnDefinition = "TEXT")
    private String payload;

    /**
     * Used as MessageDeduplicationId on FIFO queues so that relay retries
     * never cause double-delivery on the consumer side.
     */
    @Column(name = "idempotency_key", nullable = false, unique = true,
            columnDefinition = "uuid")
    private UUID idempotencyKey = UUID.randomUUID();

    @Convert(converter = OutboxStatusConverter.class)
    @Column(name = "status", nullable = false)
    private OutboxStatus status = OutboxStatus.PENDING;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    /** Set by the relay when SQS accepts the message. */
    @Column(name = "sent_at")
    private OffsetDateTime sentAt;

    /** Set by the relay when retry_count reaches the configured maximum. */
    @Column(name = "failed_at")
    private OffsetDateTime failedAt;

    /** Incremented by the relay on every unsuccessful dispatch attempt. */
    @Column(name = "retry_count", nullable = false)
    private int retryCount = 0;

    /** Last exception message captured by the relay (for debugging). */
    @Column(name = "last_error", columnDefinition = "TEXT")
    private String lastError;

    /** Business entity type that triggered this message, e.g. "ReturnRequest". */
    @Column(name = "aggregate_type", length = 100)
    private String aggregateType;

    /** Business entity ID that triggered this message, e.g. "42". */
    @Column(name = "aggregate_id", length = 100)
    private String aggregateId;

    // ── Status enum ────────────────────────────────────────────────────────────

    public enum OutboxStatus {
        PENDING,  // inserted, waiting for relay
        SENT,     // relay successfully delivered to SQS
        FAILED    // relay exhausted max retries — requires manual intervention
    }
}
