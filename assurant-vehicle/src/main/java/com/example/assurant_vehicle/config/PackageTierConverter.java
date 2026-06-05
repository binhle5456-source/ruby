package com.example.assurant_vehicle.config;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import com.example.assurant_vehicle.entity.InsurancePackage;

@Converter(autoApply = true)
public class PackageTierConverter implements AttributeConverter<InsurancePackage.PackageTier, String> {

    @Override
    public String convertToDatabaseColumn(InsurancePackage.PackageTier tier) {
        return tier != null ? tier.name() : null;
    }

    @Override
    public InsurancePackage.PackageTier convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return InsurancePackage.PackageTier.valueOf(dbData);
    }
}
