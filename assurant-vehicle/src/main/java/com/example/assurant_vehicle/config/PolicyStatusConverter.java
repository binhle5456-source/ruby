package com.example.assurant_vehicle.config;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import com.example.assurant_vehicle.entity.Policy;

@Converter(autoApply = true)
public class PolicyStatusConverter implements AttributeConverter<Policy.PolicyStatus, String> {

    @Override
    public String convertToDatabaseColumn(Policy.PolicyStatus status) {
        return status != null ? status.name() : null;
    }

    @Override
    public Policy.PolicyStatus convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return Policy.PolicyStatus.valueOf(dbData);
    }
}
