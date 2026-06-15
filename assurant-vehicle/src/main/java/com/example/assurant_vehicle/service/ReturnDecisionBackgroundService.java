package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.sqs.ReturnDecisionMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Handles the long-running background portion of a return decision:
 * Lambda invocation → final status persistence → outbox message enqueue.
 *
 * @Async ensures this runs in a Spring-managed thread pool, AFTER
 * UNDER_REVIEW has already been committed by ReturnDecisionProcessorService.
 *
 * The actual DB writes (status + outbox row) are delegated to ApplyDecisionService,
 * a SEPARATE bean, so that @Transactional is honoured through Spring's AOP proxy.
 * (Calling a @Transactional method on "this." bypasses the proxy and silently
 * ignores the annotation — that was the original bug causing main.outbox_messages
 * to remain empty even after the status was correctly saved as APPROVED.)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReturnDecisionBackgroundService {

    private final LambdaInvokerService lambdaInvokerService;

    /**
     * Injected as a separate Spring bean so that applyAndEnqueue()'s
     * @Transactional annotation is intercepted by the AOP proxy correctly.
     */
    private final ApplyDecisionService applyDecisionService;

    /**
     * Runs in a Spring async thread pool (via @Async).
     * Called AFTER UNDER_REVIEW has already been committed to the DB.
     *
     * Steps:
     *  1. Invoke the Lambda validator (takes a few seconds).
     *  2. Delegate to ApplyDecisionService.applyAndEnqueue() which:
     *       a. Persists APPROVED / REJECTED in main.return_requests.
     *       b. Inserts a PENDING row in main.outbox_messages.
     *     Both writes are atomic — OutboxRelayRoute picks up the row and
     *     forwards it to the return-decision-results SQS queue.
     */
    @Async
    public void processInBackground(ReturnRequest rr, ReturnDecisionMessage message) {
        log.info("Background processing started for request {}", rr.getRequestId());

        try {
            // Step 1 — Lambda validation (runs for a few seconds in dev)
            LambdaValidationResult result = lambdaInvokerService.invokeDecisionValidator(
                    rr, message.getStatus(), message.getAdminNotes()
            );

            // Step 2 — Persist decision + enqueue outbox row (one atomic @Transactional)
            //
            // IMPORTANT: We call applyDecisionService (a SEPARATE bean), NOT a method
            // on "this.".  Calling "this.someMethod()" bypasses Spring's proxy and
            // silently ignores @Transactional — which was the original bug.
            applyDecisionService.applyAndEnqueue(rr.getRequestId(), result);

        } catch (Exception e) {
            log.error("Background processing FAILED for request {} — {}", rr.getRequestId(), e.getMessage(), e);
        }
    }
}
