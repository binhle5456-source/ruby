package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReturnRequestDto {

    private String   id;
    private String   policyId;
    private String   userId;
    private String   vehicleVin;
    private String   vehicleLabel;
    private String   comments;
    private int      returnOdometer;
    private String   status;
    private int      urgencyScore;
    private int      daysElapsed;
    private String   submittedAt;
    private String   adminNotes;
    private String   resolvedAt;
    private String[] photoUrls;

    private OdometerAudit      odometerAudit;
    private RefundCalculation  refundCalculation;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OdometerAudit {
        private int     intakeOdometer;
        private int     returnOdometer;
        private int     kilometersDriven;
        private boolean withinLimit;
        private int     limitKm;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RefundCalculation {
        private int vehicleCost;
        private int restockingFee;
        private int proRataInsuranceRefund;
        private int totalRefund;
    }
}
