package com.example.assurant_vehicle.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * Request body for POST /api/v1/vehicles.
 * Carries the car details plus optional insurance package configs.
 */
@Data
public class CreateVehicleRequest {

    // ── Core vehicle fields ─────────────────────────────────────────────────
    private String  vin;
    private String  make;
    private String  model;
    private Integer year;              // maps to manufacture_year
    private Integer odometer;          // maps to odometer_reading
    private BigDecimal salePrice;      // maps to base_price
    private Integer accidentHistoryCount = 0;
    private Boolean hasFloodDamage       = false;
    private String  inspectionNotes;
    /** "AVAILABLE" (default) or "SOLD" */
    private String  status               = "AVAILABLE";

    // ── Insurance packages ──────────────────────────────────────────────────
    /** Optional list of packages to create together with the vehicle. */
    private List<PackageConfig> packages;

    @Data
    public static class PackageConfig {
        /** BASIC | COMPREHENSIVE | PREMIUM */
        private String  tier;
        private BigDecimal premiumPrice;
        private BigDecimal coverageLimit;
        private Boolean hasReturnPolicyBenefit = false;
        private Integer allowedReturnDays      = 0;
        private Integer allowedReturnMaxKm     = 0;
        private Boolean isActive               = true;
    }
}
