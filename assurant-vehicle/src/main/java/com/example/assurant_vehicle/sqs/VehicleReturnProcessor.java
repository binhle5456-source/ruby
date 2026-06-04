package com.example.assurant_vehicle.sqs;

import lombok.extern.slf4j.Slf4j;
import org.apache.camel.Exchange;
import org.apache.camel.Processor;
import org.springframework.stereotype.Component;

/**
 * Mock processor for incoming vehicle-return SQS messages.
 *
 * TODO: Replace the mock logic with real business processing:
 *  1. Validate the return request against main.policies and main.cars
 *  2. Determine eligibility (within return window, odometer check, etc.)
 *  3. Persist an audit record to ruby.user_return_history (call be-ruby REST API
 *     or write directly if schemas share the same DB instance)
 *  4. Publish a follow-up event / notification if needed
 */
@Slf4j
@Component
public class VehicleReturnProcessor implements Processor {

    @Override
    public void process(Exchange exchange) throws Exception {
        VehicleReturnMessage message = exchange.getIn().getBody(VehicleReturnMessage.class);

        if (message == null) {
            log.warn("[VehicleReturnProcessor] Received null or unparseable message — skipping.");
            return;
        }

        log.info("[VehicleReturnProcessor] ── Processing vehicle return request ──────────────");
        log.info("[VehicleReturnProcessor]   userId          : {}", message.getUserId());
        log.info("[VehicleReturnProcessor]   policyId        : {}", message.getPolicyId());
        log.info("[VehicleReturnProcessor]   carVin          : {}", message.getCarVin());
        log.info("[VehicleReturnProcessor]   customerReason  : {}", message.getCustomerReason());
        log.info("[VehicleReturnProcessor]   currentOdometer : {} km", message.getCurrentOdometer());
        log.info("[VehicleReturnProcessor] ── Mock processing complete (no real action taken) ─");

        // Signal success so Camel deletes the message from SQS
        exchange.getIn().setHeader("processingStatus", "MOCK_OK");
    }
}
