package com.example.assurant_vehicle.sqs;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import com.example.assurant_vehicle.service.LambdaInvokerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.camel.Exchange;
import org.apache.camel.Processor;
import org.apache.camel.builder.RouteBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReturnDecisionRoute extends RouteBuilder {

    private final ReturnRequestRepository returnRequestRepository;
    private final LambdaInvokerService lambdaInvokerService;

    @Value("${sqs.queue.return-decision-requests:return-decision-requests}")
    private String requestQueueName;

    @Override
    public void configure() {
        onException(Exception.class)
                .handled(true)
                .log("ERROR processing return decision request: ${exception.message}");

        from("aws2-sqs://" + requestQueueName
                + "?deleteAfterRead=true"
                + "&maxMessagesPerPoll=10"
                + "&delay=2000"
                + "&greedy=false")
            .routeId("return-decision-sqs-consumer")
            .log("Received SQS decision request: ${body}")
            .unmarshal().json(ReturnDecisionMessage.class)
            .process(new Processor() {
                @Override
                public void process(Exchange exchange) throws Exception {
                    ReturnDecisionMessage message = exchange.getIn().getBody(ReturnDecisionMessage.class);

                    // Step 1: Update status to UNDER_REVIEW immediately
                    Optional<ReturnRequest> optionalRr = returnRequestRepository.findById(message.getRequestId());
                    if (optionalRr.isEmpty()) {
                        log.warn("ReturnRequest {} not found", message.getRequestId());
                        return;
                    }

                    ReturnRequest rr = optionalRr.get();
                    rr.setStatus(ReturnRequest.ReturnStatus.UNDER_REVIEW);
                    returnRequestRepository.saveAndFlush(rr); // Ensure it's committed

                    log.info("Set status to UNDER_REVIEW for request {}", rr.getRequestId());

                    // Step 2: Invoke Lambda (which sleeps for 4s)
                    LambdaValidationResult result = lambdaInvokerService.invokeDecisionValidator(
                            rr, message.getStatus(), message.getAdminNotes()
                    );

                    // Step 3: Update status to APPROVED/REJECTED
                    if (result.getValidationPassed()) {
                        rr.setStatus(ReturnRequest.ReturnStatus.valueOf(result.getFinalStatus()));
                    } else {
                        rr.setStatus(ReturnRequest.ReturnStatus.REJECTED);
                        rr.setAdminNotes(result.getRejectionReason());
                    }
                    rr.setProcessedAt(OffsetDateTime.now());
                    returnRequestRepository.saveAndFlush(rr);

                    log.info("Final decision for request {}: {}", rr.getRequestId(), rr.getStatus());

                    // Step 4: Prepare result for SQS (Ruby consumer)
                    exchange.getIn().setBody(result);
                }
            })
            // Serialize to JSON and send to results queue
            .marshal().json()
            .to("aws2-sqs://return-decision-results")
            .log("Successfully published result to return-decision-results queue");
    }
}
