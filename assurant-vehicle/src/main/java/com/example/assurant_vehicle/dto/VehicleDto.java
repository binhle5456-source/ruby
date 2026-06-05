package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleDto {
    private Long    carId;
    private String  vin;
    private String  make;
    private String  model;
    private Integer manufactureYear;
    private Integer odometerReading;
    private String  basePrice;
    private Integer accidentHistoryCount;
    private Boolean hasFloodDamage;
    private String  inspectionNotes;
    private String  status;
    private String  riskLevel;
    private String  thumbnailUrl;
    private String  createdAt;
    private String  updatedAt;
}
