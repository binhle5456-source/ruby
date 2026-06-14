package com.example.assurant_vehicle.dto;

import lombok.Data;

/**
 * Request body for POST /api/v1/return_requests.
 * Submitted by the customer when initiating a vehicle return.
 */
@Data
public class CreateReturnRequestRequest {

    /** ID of the policy being returned */
    private Long policyId;

    /** Customer's reason for return (free-text or reason code) */
    private String customerReason;

    /** Current odometer reading at time of return */
    private Integer returnOdometer;

    /** URLs of the uploaded vehicle photos (4 required) */
    private String[] photoUrls;
}
