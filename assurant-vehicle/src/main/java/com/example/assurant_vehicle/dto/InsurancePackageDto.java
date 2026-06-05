package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InsurancePackageDto {
    private Long    packageId;
    private Long    carId;
    private String  tier;
    private String  premiumPrice;
    private String  coverageLimit;
    private Boolean hasReturnPolicyBenefit;
    private Integer allowedReturnDays;
    private Integer allowedReturnMaxKm;
    private Boolean isActive;
}
