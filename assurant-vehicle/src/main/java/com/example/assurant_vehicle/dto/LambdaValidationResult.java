package com.example.assurant_vehicle.dto;

import lombok.Data;

@Data
public class LambdaValidationResult {
    private Long    requestId;
    private Boolean validationPassed;
    private String  finalStatus;
    private String  rejectionReason;
    private String  adminNotes;
    private Long    policyId;
    private String  carVin;
    private Long    userId;
    private String  customerReason;
    private Integer returnOdometer;
    private String  processedAt;
}
