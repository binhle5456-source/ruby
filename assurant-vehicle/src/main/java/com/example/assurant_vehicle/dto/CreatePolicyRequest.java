package com.example.assurant_vehicle.dto;

import lombok.Data;

import java.math.BigDecimal;

/**
 * Request body for POST /api/v1/policies.
 * Creates a new policy linking a user, car, and insurance package.
 */
@Data
public class CreatePolicyRequest {

    /** Logical user ID (references ruby.users — no FK across schemas) */
    private Integer userId;

    /** ID of the car being purchased (main.cars) */
    private Long carId;

    /** ID of the chosen insurance package (main.insurance_packages) */
    private Long packageId;

    /** Total amount paid at checkout (vehicle price + insurance + tax) */
    private BigDecimal totalAmountPaid;
}
