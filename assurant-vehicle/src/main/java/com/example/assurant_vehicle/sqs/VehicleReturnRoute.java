package com.example.assurant_vehicle.sqs;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.camel.builder.RouteBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Camel route that consumes messages from the AWS SQS queue
 * "vehicle-return-requests" and forwards them to {@link VehicleReturnProcessor}.
 *
 * Route flow:
 *   SQS queue (vehicle-return-requests)
 *     → unmarshal JSON → VehicleReturnMessage
 *     → VehicleReturnProcessor (mock / real logic)
 *     → on exception: log & continue (dead-letter optional)
 *
 * The SQS URI uses the custom SqsClient configured in AwsSqsConfig, so
 * no extra credentials need to be embedded in the URI string.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class VehicleReturnRoute extends RouteBuilder {

    private final VehicleReturnProcessor vehicleReturnProcessor;

    @Value("${sqs.queue.vehicle-return-requests:vehicle-return-requests}")
    private String queueName;

    @Override
    public void configure() {

        // ── Global error handler ─────────────────────────────────────────────
        onException(Exception.class)
                .handled(true)
                .log("ERROR processing SQS message: ${exception.message}")
                .log("Offending body: ${body}");

        // ── Main route ───────────────────────────────────────────────────────
        from("aws2-sqs://" + queueName
                + "?deleteAfterRead=true"          // ACK by deleting after success
                + "&maxMessagesPerPoll=10"          // batch size
                + "&delay=5000"                    // poll every 5 seconds
                + "&greedy=false")
            .routeId("vehicle-return-sqs-consumer")
            .log("Received SQS message from queue [" + queueName + "]: ${body}")

            // Deserialize JSON body → VehicleReturnMessage
            .unmarshal().json(VehicleReturnMessage.class)

            // Hand off to the processor (mock for now)
            .process(vehicleReturnProcessor)

            .log("Finished processing message for VIN: ${body.carVin}");
    }
}
