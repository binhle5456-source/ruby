package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.entity.OutboxMessage;
import com.example.assurant_vehicle.repository.OutboxMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes a PENDING row into main.outbox_messages.
 *
 * IMPORTANT: Propagation.MANDATORY ensures this method ALWAYS runs inside
 * an already-open transaction. If the caller forgets to open one, Spring
 * throws an exception immediately — preventing a silent partial write where
 * the business row commits but the outbox row doesn't (or vice-versa).
 *
 * Correct usage pattern:
 *
 *   @Transactional
 *   public void someBusinessMethod(...) {
 *       repository.save(businessEntity);          // business change
 *       outboxService.enqueue("my-queue", json,   // outbox row — same tx
 *                             "EntityType", id);
 *   }   // ← both committed atomically here
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OutboxService {

    private final OutboxMessageRepository outboxMessageRepository;

    /**
     * Inserts one PENDING outbox row. Must be called within an active transaction.
     *
     * @param queueName     Target SQS queue name (e.g. "return-decision-results")
     * @param payload       JSON string exactly as it will be sent to SQS
     * @param aggregateType Business entity type for traceability (nullable)
     * @param aggregateId   Business entity ID for traceability (nullable)
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public OutboxMessage enqueue(String queueName,
                                 String payload,
                                 String aggregateType,
                                 String aggregateId) {
        OutboxMessage msg = new OutboxMessage();
        msg.setQueueName(queueName);
        msg.setPayload(payload);
        msg.setAggregateType(aggregateType);
        msg.setAggregateId(aggregateId);
        OutboxMessage saved = outboxMessageRepository.save(msg);
        log.debug("Outbox row {} enqueued for queue '{}' (aggregate={}:{})",
                saved.getId(), queueName, aggregateType, aggregateId);
        return saved;
    }
}
