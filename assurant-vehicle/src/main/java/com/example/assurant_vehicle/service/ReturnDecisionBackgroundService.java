package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import com.example.assurant_vehicle.sqs.ReturnDecisionMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

/**
 * Handles the long-running background portion of a return decision:
 * Lambda invocation, final status persistence, and result publishing.
 *
 * IMPORTANT: This must be a SEPARATE Spring bean from ReturnDecisionProcessorService.
 * Spring's @Async proxy only intercepts calls made from OUTSIDE the class.
 * If processInBackground() lived in the same class as markUnderReviewAndProcess(),
 * calling it via "this." would bypass the proxy and @Async would be silently ignored,
 * causing everything to run synchronously in one transaction.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReturnDecisionBackgroundService {

    private final ReturnRequestRepository returnRequestRepository;
    private final LambdaInvokerService lambdaInvokerService;
    private final ResultPublisherService resultPublisherService;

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

            // Persist final decision in its own transaction
            applyFinalDecision(rr.getRequestId(), result);

            // Publish result to the return-decision-results SQS queue
            resultPublisherService.publishResult(result);

        } catch (Exception e) {
            log.error("Background processing failed for request {}", rr.getRequestId(), e);
        }
    }

    /**
     * Saves the final APPROVED/REJECTED status. Runs in its own @Transactional scope,
     * re-fetching the entity so we are not working with a stale detached instance.
     */
    @Transactional
    public void applyFinalDecision(Long requestId, LambdaValidationResult result) {
        ReturnRequest finalRr = returnRequestRepository.findById(requestId).orElseThrow(
                () -> new IllegalStateException("ReturnRequest " + requestId + " disappeared during processing")
        );

        if (result.getValidationPassed()) {
            finalRr.setStatus(ReturnRequest.ReturnStatus.valueOf(result.getFinalStatus()));
        } else {
            finalRr.setStatus(ReturnRequest.ReturnStatus.REJECTED);
            finalRr.setAdminNotes(result.getRejectionReason());
        }
        finalRr.setProcessedAt(OffsetDateTime.now());
        returnRequestRepository.saveAndFlush(finalRr);

        log.info("Final decision for request {}: {}", finalRr.getRequestId(), finalRr.getStatus());
    }
}
