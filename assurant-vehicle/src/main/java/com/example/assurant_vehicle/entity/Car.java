package com.example.assurant_vehicle.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.example.assurant_vehicle.config.CarStatusConverter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * JPA entity for main.cars
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "cars", schema = "main")
public class Car {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "car_id")
    private Long carId;

    @Column(name = "vin", nullable = false, unique = true, length = 17)
    private String vin;

    @Column(name = "make", nullable = false, length = 50)
    private String make;

    @Column(name = "model", nullable = false, length = 50)
    private String model;

    @Column(name = "manufacture_year", nullable = false)
    private Integer manufactureYear;

    @Column(name = "odometer_reading", nullable = false)
    private Integer odometerReading;

    @Column(name = "base_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "accident_history_count")
    private Integer accidentHistoryCount = 0;

    @Column(name = "has_flood_damage")
    private Boolean hasFloodDamage = false;

    @Column(name = "inspection_notes", columnDefinition = "TEXT")
    private String inspectionNotes;

    @Convert(converter = CarStatusConverter.class)
    @Column(name = "status", nullable = false)
    private CarStatus status = CarStatus.AVAILABLE;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    public enum CarStatus {
        AVAILABLE, SOLD, PENDING_RETURN, RETURNED
    }
}
