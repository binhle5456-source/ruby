package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.InsurancePackageDto;
import com.example.assurant_vehicle.dto.VehicleDto;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.repository.CarRepository;
import com.example.assurant_vehicle.repository.InsurancePackageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Service for main.cars and main.insurance_packages.
 * Maps entities to DTOs and applies derived fields (e.g. riskLevel, thumbnailUrl).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VehicleService {

    private final CarRepository carRepository;
    private final InsurancePackageRepository packageRepository;

    // ── thumbnail images keyed by VIN (stored in Spring Boot until a media service exists) ──
    private static final Map<String, String> THUMBNAIL_BY_VIN = Map.of(
        "1HGBH41JXMN109186", "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600&q=80",
        "2T1BURHE0JC026868", "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=600&q=80",
        "3VWF17AT5FM010981", "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&q=80",
        "5XXGN4A79FG437669", "https://images.unsplash.com/photo-1581650107963-3e8c1f48241b?w=600&q=80",
        "7FARBH41JXMN109ZZ", "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=600&q=80",
        "9BWZZZ377VT004251", "https://images.unsplash.com/photo-1546614042-7df3c24c9e5d?w=600&q=80"
    );

    public List<VehicleDto> listAll() {
        return carRepository.findAll().stream().map(this::toDto).toList();
    }

    public Optional<VehicleDto> findById(Long id) {
        return carRepository.findById(id).map(this::toDto);
    }

    public List<InsurancePackageDto> listPackagesForCar(Long carId) {
        return packageRepository.findByCarCarId(carId).stream().map(this::toPackageDto).toList();
    }

    // ── Entity → DTO mappers ─────────────────────────────────────────────────

    private VehicleDto toDto(Car car) {
        String riskLevel = deriveRiskLevel(car);
        return VehicleDto.builder()
                .carId(car.getCarId())
                .vin(car.getVin())
                .make(car.getMake())
                .model(car.getModel())
                .manufactureYear(car.getManufactureYear())
                .odometerReading(car.getOdometerReading())
                .basePrice(car.getBasePrice() != null ? car.getBasePrice().toPlainString() : "0.00")
                .accidentHistoryCount(car.getAccidentHistoryCount())
                .hasFloodDamage(car.getHasFloodDamage())
                .inspectionNotes(car.getInspectionNotes())
                .status(car.getStatus() != null ? car.getStatus().name() : "AVAILABLE")
                .riskLevel(riskLevel)
                .thumbnailUrl(THUMBNAIL_BY_VIN.getOrDefault(car.getVin(), ""))
                .createdAt(car.getCreatedAt() != null ? car.getCreatedAt().toString() : null)
                .updatedAt(car.getUpdatedAt() != null ? car.getUpdatedAt().toString() : null)
                .build();
    }

    private InsurancePackageDto toPackageDto(InsurancePackage pkg) {
        return InsurancePackageDto.builder()
                .packageId(pkg.getPackageId())
                .carId(pkg.getCar() != null ? pkg.getCar().getCarId() : null)
                .tier(pkg.getTier() != null ? pkg.getTier().name() : null)
                .premiumPrice(pkg.getPremiumPrice() != null ? pkg.getPremiumPrice().toPlainString() : "0.00")
                .coverageLimit(pkg.getCoverageLimit() != null ? pkg.getCoverageLimit().toPlainString() : "0.00")
                .hasReturnPolicyBenefit(pkg.getHasReturnPolicyBenefit())
                .allowedReturnDays(pkg.getAllowedReturnDays())
                .allowedReturnMaxKm(pkg.getAllowedReturnMaxKm())
                .isActive(pkg.getIsActive())
                .build();
    }

    /**
     * Derives a risk level from the car's data:
     * HIGH  → accident_history_count >= 2, or has_flood_damage, or odometer > 120,000
     * MEDIUM → accident_history_count == 1 or odometer between 70,000 and 120,000
     * LOW   → everything else
     */
    private String deriveRiskLevel(Car car) {
        int accidents = car.getAccidentHistoryCount() != null ? car.getAccidentHistoryCount() : 0;
        boolean flood = Boolean.TRUE.equals(car.getHasFloodDamage());
        int odometer  = car.getOdometerReading() != null ? car.getOdometerReading() : 0;

        if (accidents >= 2 || flood || odometer > 120_000) return "HIGH";
        if (accidents == 1 || odometer > 70_000) return "MEDIUM";
        return "LOW";
    }
}
