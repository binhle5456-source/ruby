package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import com.example.assurant_vehicle.sqs.ReturnDecisionMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReturnDecisionProcessorService {

    private final ReturnRequestRepository returnRequestRepository;
    private final ReturnDecisionBackgroundService backgroundService;

    /**
     * Step 1 — synchronous, fast.
     *
     * Loads the entity, immediately commits UNDER_REVIEW to the DB, then delegates
     * the long-running work (Lambda + final status) to a background thread via
     * ReturnDecisionBackgroundService#processInBackground (a separate Spring bean).
     *
     * Calling backgroundService.processInBackground() goes through Spring's AOP proxy,
     * so @Async is properly honoured and the method runs in a separate thread pool thread.
     * If processInBackground() lived in THIS class and was called via "this.", the proxy
     * would be bypassed, @Async would be silently ignored, and everything would still
     * run synchronously — which was the original bug.
     *
     * @return false if the ReturnRequest was not found, true if background processing
     *         has been kicked off.
     */
    @Transactional
    public boolean markUnderReviewAndProcess(ReturnDecisionMessage message) {
        Optional<ReturnRequest> optionalRr = returnRequestRepository.findById(message.getRequestId());

        if (optionalRr.isEmpty()) {
            log.warn("ReturnRequest {} not found", message.getRequestId());
            return false;
        }

        ReturnRequest rr = optionalRr.get();

        // Persist UNDER_REVIEW — committed when this @Transactional method returns,
        // BEFORE the background thread begins, so the user sees it immediately.
        rr.setStatus(ReturnRequest.ReturnStatus.UNDER_REVIEW);
        returnRequestRepository.saveAndFlush(rr);
        log.info("Set status to UNDER_REVIEW for request {}", rr.getRequestId());

        // Eagerly initialize lazy associations so the detached entity can be
        // safely read by the background thread without LazyInitializationException.
        if (rr.getPolicy() != null) {
            Hibernate.initialize(rr.getPolicy());
            Hibernate.initialize(rr.getPolicy().getCar());
            Hibernate.initialize(rr.getPolicy().getInsurancePackage());
        }

        // Delegate to a SEPARATE bean so @Async proxy is respected.
        backgroundService.processInBackground(rr, message);

        return true;
    }
}
