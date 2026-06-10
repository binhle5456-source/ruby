package com.example.assurant_vehicle.sqs;

import com.example.assurant_vehicle.service.ReturnDecisionProcessorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.camel.builder.RouteBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReturnDecisionRoute extends RouteBuilder {

    private final ReturnDecisionProcessorService processorService;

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
            .process(exchange -> {
                ReturnDecisionMessage message = exchange.getIn().getBody(ReturnDecisionMessage.class);

                // Immediately sets UNDER_REVIEW and commits, then fires background processing.
                // Returns fast — the Lambda validation + final status update happen asynchronously.
                boolean found = processorService.markUnderReviewAndProcess(message);

                if (!found) {
                    log.warn("ReturnRequest {} not found, skipping.", message.getRequestId());
                    exchange.setRouteStop(true);
                }
            });
        // Result is now published to return-decision-results from the async background thread
        // via ResultPublisherService, so no .marshal().json().to(...) needed here.
    }
}
