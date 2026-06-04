package com.example.assurant_vehicle.sqs;

import lombok.Data;

/**
 * Represents the JSON payload that arrives on the SQS queue.
 *
 * Expected message body (JSON):
 * {
 *   "userId":          101,
 *   "policyId":        5001,
 *   "carVin":          "1HGBH41JXMN109186",
 *   "customerReason":  "Transmission noise after purchase",
 *   "currentOdometer": 42750
 * }
 */
@Data
public class VehicleReturnMessage {
    private Long   userId;
    private Long   policyId;
    private String carVin;
    private String customerReason;
    private int    currentOdometer;
}
