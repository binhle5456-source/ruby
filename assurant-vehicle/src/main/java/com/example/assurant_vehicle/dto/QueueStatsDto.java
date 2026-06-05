package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QueueStatsDto {
    private int pendingReviews;
    private int urgentExpiringSoon;
    private int totalRefundsThisMonth;
    private int totalRefundValueThisMonth;
}
