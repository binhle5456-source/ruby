package com.example.assurant_vehicle.sqs;

import lombok.Data;

/**
 * Message from Ruby to Spring Boot requesting a return decision
 */
@Data
public class ReturnDecisionMessage {
    private Long   requestId;
    private String status;       // APPROVED or REJECTED (admin's intent)
    private String adminNotes;
}
