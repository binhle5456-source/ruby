package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

/**
 * Applies the final APPROVED/REJECTED decision to main.return_requests AND
 * inserts a PENDING row into main.outbox_messages — all inside ONE @Transactional.
 *
 * WHY A SEPARATE BEAN?
 * ─────────────────────
 * Spring's @Transactional (and @Async) work via AOP proxies.  A proxy is only
 * intercepted when a call comes from OUTSIDE the bean.  When
 * ReturnDecisionBackgroundService called applyFinalDecisionAndEnqueue() on itself
 * via "this.", the proxy was bypassed, @Transactional was silently ignored, and
 * every repository call ran in its own auto-commit transaction.
 *
 * The result:
 *   1. saveAndFlush() auto-committed the APPROVED status ✓
 *   2. outboxService.enqueue() (Propagation.MANDATORY) threw
 *      IllegalTransactionStateException because there was no active transaction ✗
 *   3. The exception was swallowed by the outer catch in processInBackground()
 *   4. No row ever landed in main.outbox_messages
 *
 * The fix: move applyFinalDecisionAndEnqueue() into THIS separate bean so that
 * ReturnDecisionBackgroundService calls it through the Spring proxy and
 * @Transactional is honoured correctly.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ApplyDecisionService {

    private final ReturnRequestRepository returnRequestRepository;
    private final OutboxService outboxService;
    private final ObjectMapper objectMapper;

    private static final String RESULT_QUEUE = "return-decision-results";

    /**
     * Saves the final APPROVED/REJECTED status AND inserts a PENDING outbox row
     * for the return-decision-results SQS queue — all in ONE atomic transaction.
     *
     * Because this method is on a SEPARATE bean from its caller, Spring's
     * @Transactional AOP proxy is properly intercepted.
     *
     * @param requestId  The ID of the ReturnRequest to update
     * @param result     The validation result returned by the Lambda function
     */
    @Transactional
    public void applyAndEnqueue(Long requestId, LambdaValidationResult result) {
        // 1. Re-fetch entity fresh (the caller's detached instance may be stale)
        ReturnRequest finalRr = returnRequestRepository.findById(requestId).orElseThrow(
                () -> new IllegalStateException("ReturnRequest " + requestId + " disappeared during processing")
        );

        // 2. Apply the Lambda's verdict
        if (result.getValidationPassed()) {
            finalRr.setStatus(ReturnRequest.ReturnStatus.valueOf(result.getFinalStatus()));
        } else {
            finalRr.setStatus(ReturnRequest.ReturnStatus.REJECTED);
            finalRr.setAdminNotes(result.getRejectionReason());
        }
        finalRr.setProcessedAt(OffsetDateTime.now());
        returnRequestRepository.saveAndFlush(finalRr);
        log.info("Final decision persisted for request {}: {}", finalRr.getRequestId(), finalRr.getStatus());

        // 3. Enqueue the result payload into main.outbox_messages.
        //    outboxService.enqueue() uses Propagation.MANDATORY — it will throw an
        //    IllegalTransactionStateException if no transaction is active, making the
        //    missing-transaction bug immediately visible instead of silently swallowed.
        //
        //    Both the status update (step 2) and this outbox insert commit atomically
        //    when this @Transactional method returns.  If anything here fails, both
        //    writes roll back — the OutboxRelayRoute will never miss a result message.
        try {
            String payload = objectMapper.writeValueAsString(result);
            outboxService.enqueue(
                    RESULT_QUEUE,
                    payload,
                    "ReturnRequest",
                    String.valueOf(requestId)
            );
            log.info("Outbox row enqueued for request {} → queue '{}'", requestId, RESULT_QUEUE);
        } catch (Exception e) {
            // Serialization failure is a programming error — propagate to roll back both writes.
            throw new RuntimeException("Failed to serialize LambdaValidationResult for outbox", e);
        }
    }
}
