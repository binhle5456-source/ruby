package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResultPublisherService {

    private final SqsClient sqsClient;
    private final ObjectMapper objectMapper;

    @Value("${sqs.queue.return-decision-results:return-decision-results}")
    private String resultQueueName;

    @Value("${aws.endpoint-url:http://localhost:4566}")
    private String endpointUrl;

    @Value("${aws.region:us-east-1}")
    private String region;

    /**
     * Publishes a LambdaValidationResult to the return-decision-results SQS queue.
     * Called from the async background thread after the final status is saved.
     */
    public void publishResult(LambdaValidationResult result) {
        try {
            String queueUrl = sqsClient.getQueueUrl(r -> r.queueName(resultQueueName)).queueUrl();
            String body = objectMapper.writeValueAsString(result);

            sqsClient.sendMessage(SendMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .messageBody(body)
                    .build());

            log.info("Successfully published result to return-decision-results queue");
        } catch (Exception e) {
            log.error("Failed to publish result to return-decision-results queue", e);
            throw new RuntimeException("Failed to publish result to SQS", e);
        }
    }
}
