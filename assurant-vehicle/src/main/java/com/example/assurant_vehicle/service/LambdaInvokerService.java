package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.LambdaValidationResult;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.entity.Policy;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class LambdaInvokerService {

    private final LambdaClient lambdaClient;
    private final ObjectMapper objectMapper;

    @Value("${aws.lambda.function-name:return-decision-validator}")
    private String functionName;

    public LambdaValidationResult invokeDecisionValidator(ReturnRequest request, String status, String adminNotes) {
        try {
            Thread.sleep(10000); // sleep for 4s to demonstrate the polling of sqs
            Policy policy = request.getPolicy();
            Car car = policy != null ? policy.getCar() : null;
            InsurancePackage pkg = policy != null ? policy.getInsurancePackage() : null;

            Map<String, Object> payload = new HashMap<>();
            payload.put("requestId", request.getRequestId());
            payload.put("adminIntentStatus", status);
            payload.put("adminNotes", adminNotes);
            payload.put("policyId", policy != null ? policy.getPolicyId() : null);
            payload.put("policyStatus", policy != null ? policy.getStatus().name() : null);
            payload.put("policyStartDate", policy != null && policy.getCoverageStartDate() != null ? policy.getCoverageStartDate().toString() : null);
            payload.put("allowedReturnDays", pkg != null && pkg.getAllowedReturnDays() != null ? pkg.getAllowedReturnDays() : 0);
            payload.put("returnOdometer", request.getReturnOdometerReading() != null ? request.getReturnOdometerReading() : 0);
            payload.put("intakeOdometer", car != null && car.getOdometerReading() != null ? car.getOdometerReading() : 0);
            payload.put("allowedMaxKm", pkg != null && pkg.getAllowedReturnMaxKm() != null ? pkg.getAllowedReturnMaxKm() : 0);
            payload.put("carVin", car != null ? car.getVin() : null);
            payload.put("userId", policy != null ? policy.getUserId() : null);
            payload.put("customerReason", request.getCustomerReason());

            String jsonPayload = objectMapper.writeValueAsString(payload);
            log.info("Invoking Lambda {} with payload: {}", functionName, jsonPayload);

            InvokeRequest invokeRequest = InvokeRequest.builder()
                    .functionName(functionName)
                    .payload(SdkBytes.fromUtf8String(jsonPayload))
                    .build();

            InvokeResponse invokeResponse = lambdaClient.invoke(invokeRequest);

            String responsePayload = invokeResponse.payload().asUtf8String();
            log.info("Lambda response: {}", responsePayload);

            // The Lambda returns { statusCode: 200, body: "..." }
            Map<String, Object> responseMap = objectMapper.readValue(responsePayload, Map.class);
            String bodyString = (String) responseMap.get("body");

            return objectMapper.readValue(bodyString, LambdaValidationResult.class);
        } catch (Exception e) {
            log.error("Failed to invoke Lambda", e);
            throw new RuntimeException("Failed to invoke Lambda for decision validation", e);
        }
    }
}
