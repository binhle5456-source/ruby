package com.example.assurant_vehicle.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.example.assurant_vehicle.config.ReturnStatusConverter;

import java.time.OffsetDateTime;

/**
 * JPA entity for main.return_requests
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "return_requests", schema = "main")
public class ReturnRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long requestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_id", nullable = false)
    private Policy policy;

    @Column(name = "customer_reason", nullable = false, columnDefinition = "TEXT")
    private String customerReason;

    @Column(name = "return_odometer_reading", nullable = false)
    private Integer returnOdometerReading;

    /** PostgreSQL TEXT[] stored as a simple String array */
    @Column(name = "photo_urls", columnDefinition = "TEXT[]")
    private String[] photoUrls;

    @Convert(converter = ReturnStatusConverter.class)
    @Column(name = "status", nullable = false)
    private ReturnStatus status = ReturnStatus.PENDING;

    @Column(name = "admin_notes", columnDefinition = "TEXT")
    private String adminNotes;

    /** Logical reference to ruby.users — no FK across schemas */
    @Column(name = "processed_by")
    private Integer processedBy;

    @Column(name = "processed_at")
    private OffsetDateTime processedAt;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    public enum ReturnStatus {
        PENDING, UNDER_REVIEW, APPROVED, REJECTED
    }
}
