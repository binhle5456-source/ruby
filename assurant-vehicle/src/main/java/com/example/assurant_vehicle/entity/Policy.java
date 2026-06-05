package com.example.assurant_vehicle.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.example.assurant_vehicle.config.PolicyStatusConverter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * JPA entity for main.policies
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "policies", schema = "main")
public class Policy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "policy_id")
    private Long policyId;

    @Column(name = "policy_number", nullable = false, unique = true, length = 50)
    private String policyNumber;

    /** Logical reference to ruby.users — no physical FK across schemas */
    @Column(name = "user_id", nullable = false)
    private Integer userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "car_id", nullable = false)
    private Car car;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "package_id", nullable = false)
    private InsurancePackage insurancePackage;

    @Column(name = "total_amount_paid", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmountPaid;

    @Column(name = "coverage_start_date", nullable = false)
    private OffsetDateTime coverageStartDate;

    @Column(name = "coverage_end_date", nullable = false)
    private OffsetDateTime coverageEndDate;

    @Convert(converter = PolicyStatusConverter.class)
    @Column(name = "status", nullable = false)
    private PolicyStatus status = PolicyStatus.ACTIVE;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    public enum PolicyStatus {
        ACTIVE, EXPIRED, TERMINATED_BY_RETURN
    }
}
