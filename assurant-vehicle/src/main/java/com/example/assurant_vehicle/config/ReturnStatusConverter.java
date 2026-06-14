package com.example.assurant_vehicle.config;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import com.example.assurant_vehicle.entity.ReturnRequest;

@Converter(autoApply = true)
public class ReturnStatusConverter implements AttributeConverter<ReturnRequest.ReturnStatus, String> {

    @Override
    public String convertToDatabaseColumn(ReturnRequest.ReturnStatus status) {
        return status != null ? status.name() : null;
    }

    @Override
    public ReturnRequest.ReturnStatus convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return ReturnRequest.ReturnStatus.valueOf(dbData);
    }
}
