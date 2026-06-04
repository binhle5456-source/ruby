package com.example.assurant_vehicle.config;

import org.apache.camel.component.aws2.sqs.Sqs2Component;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sqs.SqsClient;

import java.net.URI;

/**
 * Configures the AWS SQS client to point at LocalStack (or real AWS in production).
 * Credentials and endpoint are read from application.properties.
 */
@Configuration
public class AwsSqsConfig {

    @Value("${aws.region:us-east-1}")
    private String region;

    @Value("${aws.endpoint-url:http://localhost:4566}")
    private String endpointUrl;

    @Value("${aws.access-key:test}")
    private String accessKey;

    @Value("${aws.secret-key:test}")
    private String secretKey;

    /**
     * SqsClient bean pointing to LocalStack.
     * Overriding the default endpoint allows the same code to work
     * with LocalStack in dev and real AWS in production (via env vars).
     */
    @Bean
    public SqsClient sqsClient() {
        return SqsClient.builder()
                .region(Region.of(region))
                .endpointOverride(URI.create(endpointUrl))
                .credentialsProvider(
                        StaticCredentialsProvider.create(
                                AwsBasicCredentials.create(accessKey, secretKey)
                        )
                )
                .build();
    }

    /**
     * Wire the custom SqsClient into the Camel aws2-sqs component.
     */
    @Bean
    public Sqs2Component aws2SqsComponent(SqsClient sqsClient) {
        Sqs2Component component = new Sqs2Component();
        component.getConfiguration().setAmazonSQSClient(sqsClient);
        return component;
    }
}
