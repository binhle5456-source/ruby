package com.example.assurant_vehicle.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.example.assurant_vehicle.config.PackageTierConverter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * JPA entity for main.insurance_packages
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "insurance_packages", schema = "main",
       uniqueConstraints = @UniqueConstraint(columnNames = {"car_id", "tier"}))
public class InsurancePackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "package_id")
    private Long packageId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "car_id")
    private Car car;

    @Convert(converter = PackageTierConverter.class)
    @Column(name = "tier", nullable = false)
    private PackageTier tier;

    @Column(name = "premium_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal premiumPrice;

    @Column(name = "coverage_limit", nullable = false, precision = 12, scale = 2)
    private BigDecimal coverageLimit;

    @Column(name = "has_return_policy_benefit")
    private Boolean hasReturnPolicyBenefit = false;

    @Column(name = "allowed_return_days")
    private Integer allowedReturnDays = 0;

    @Column(name = "allowed_return_max_km")
    private Integer allowedReturnMaxKm = 0;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    public enum PackageTier {
        BASIC, COMPREHENSIVE, PREMIUM
    }
}
