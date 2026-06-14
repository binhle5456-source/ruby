package com.example.assurant_vehicle.config;

import com.example.assurant_vehicle.entity.OutboxMessage;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Converts OutboxMessage.OutboxStatus ↔ VARCHAR so that Postgres stores
 * the string values ('PENDING', 'SENT', 'FAILED') matching the
 * main.outbox_status ENUM type in da.sql.
 */
@Converter(autoApply = true)
public class OutboxStatusConverter
        implements AttributeConverter<OutboxMessage.OutboxStatus, String> {

    @Override
    public String convertToDatabaseColumn(OutboxMessage.OutboxStatus status) {
        return status != null ? status.name() : null;
    }

    @Override
    public OutboxMessage.OutboxStatus convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return OutboxMessage.OutboxStatus.valueOf(dbData);
    }
}
