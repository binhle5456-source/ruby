package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PolicyDto {
    private Long   policyId;
    private String policyNumber;
    private Integer userId;
    private Long   carId;
    private Long   packageId;
    private String totalAmountPaid;
    private String coverageStartDate;
    private String coverageEndDate;
    private String status;
    private String createdAt;
    private String updatedAt;
}
