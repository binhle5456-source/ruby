package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import com.example.assurant_vehicle.sqs.ReturnDecisionMessage;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

/**
 * Handles the long-running background portion of a return decision:
 * Lambda invocation, final status persistence, and outbox message enqueue.
 *
 * IMPORTANT: This must be a SEPARATE Spring bean from ReturnDecisionProcessorService.
 * Spring's @Async proxy only intercepts calls made from OUTSIDE the class.
 * If processInBackground() lived in the same class as markUnderReviewAndProcess(),
 * calling it via "this." would bypass the proxy and @Async would be silently ignored,
 * causing everything to run synchronously in one transaction.
 *
 * Outbox pattern:
 *   applyFinalDecision() persists the APPROVED/REJECTED status AND inserts a
 *   PENDING row into main.outbox_messages within the SAME @Transactional boundary.
 *   OutboxRelayRoute (Apache Camel) then picks up the PENDING row and dispatches
 *   it to the SQS queue asynchronously — guaranteeing no message is ever lost.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReturnDecisionBackgroundService {

    private final ReturnRequestRepository returnRequestRepository;
    private final LambdaInvokerService lambdaInvokerService;
    private final OutboxService outboxService;
    private final ObjectMapper objectMapper;

    private static final String RESULT_QUEUE = "return-decision-results";

    /**
     * Runs in a Spring-managed background thread (via @Async).
     * Called AFTER UNDER_REVIEW has already been committed to the DB.
     */
    @Async
    public void processInBackground(ReturnRequest rr, ReturnDecisionMessage message) {
        log.info("Background processing started for request {}", rr.getRequestId());

        try {
            // Lambda invocation (runs for several seconds)
            LambdaValidationResult result = lambdaInvokerService.invokeDecisionValidator(
                    rr, message.getStatus(), message.getAdminNotes()
            );

            // Persist final decision AND enqueue outbox message in ONE transaction.
            // If either the DB write or the outbox insert fails, both roll back —
            // the relay will never miss a result.
            applyFinalDecisionAndEnqueue(rr.getRequestId(), result);

        } catch (Exception e) {
            log.error("Background processing failed for request {}", rr.getRequestId(), e);
        }
    }

    /**
     * Saves the final APPROVED/REJECTED status AND inserts a PENDING outbox
     * row for the return-decision-results queue — all in one atomic transaction.
     *
     * The outbox row is picked up by OutboxRelayRoute and forwarded to SQS.
     */
    @Transactional
    public void applyFinalDecisionAndEnqueue(Long requestId, LambdaValidationResult result) {
        // 1. Re-fetch entity (avoid working with a stale detached instance)
        ReturnRequest finalRr = returnRequestRepository.findById(requestId).orElseThrow(
                () -> new IllegalStateException("ReturnRequest " + requestId + " disappeared during processing")
        );

        // 2. Apply decision
        if (result.getValidationPassed()) {
            finalRr.setStatus(ReturnRequest.ReturnStatus.valueOf(result.getFinalStatus()));
        } else {
            finalRr.setStatus(ReturnRequest.ReturnStatus.REJECTED);
            finalRr.setAdminNotes(result.getRejectionReason());
        }
        finalRr.setProcessedAt(OffsetDateTime.now());
        returnRequestRepository.saveAndFlush(finalRr);
        log.info("Final decision for request {}: {}", finalRr.getRequestId(), finalRr.getStatus());

        // 3. Enqueue outbox message — SAME transaction, so atomic with step 2.
        //    OutboxService.enqueue() uses Propagation.MANDATORY and will throw
        //    if no transaction is active (safety net).
        try {
            String payload = objectMapper.writeValueAsString(result);
            outboxService.enqueue(
                    RESULT_QUEUE,
                    payload,
                    "ReturnRequest",
                    String.valueOf(requestId)
            );
            log.info("Outbox message enqueued for request {} → queue '{}'", requestId, RESULT_QUEUE);
        } catch (Exception e) {
            // Serialization failure is a programming error — propagate to roll back both writes
            throw new RuntimeException("Failed to serialize LambdaValidationResult for outbox", e);
        }
    }
}
