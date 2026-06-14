package com.example.assurant_vehicle.config;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import com.example.assurant_vehicle.entity.Car;

/**
 * Converts Car.CarStatus enum to/from the PostgreSQL main.car_status enum string.
 * Needed because Hibernate @Enumerated(EnumType.STRING) uses varchar by default,
 * but our column type is a custom PostgreSQL enum.
 */
@Converter(autoApply = true)
public class CarStatusConverter implements AttributeConverter<Car.CarStatus, String> {

    @Override
    public String convertToDatabaseColumn(Car.CarStatus status) {
        return status != null ? status.name() : null;
    }

    @Override
    public Car.CarStatus convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return Car.CarStatus.valueOf(dbData);
    }
}
