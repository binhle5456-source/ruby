package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.CreateVehicleRequest;
import com.example.assurant_vehicle.dto.InsurancePackageDto;
import com.example.assurant_vehicle.dto.VehicleDto;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.entity.InsurancePackage.PackageTier;
import com.example.assurant_vehicle.repository.CarRepository;
import com.example.assurant_vehicle.repository.InsurancePackageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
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

    // ── Create vehicle (with optional packages) ──────────────────────────────

    @Transactional
    public VehicleDto createVehicle(CreateVehicleRequest req) {
        Car car = new Car();
        car.setVin(req.getVin());
        car.setMake(req.getMake());
        car.setModel(req.getModel());
        car.setManufactureYear(req.getYear());
        car.setOdometerReading(req.getOdometer());
        car.setBasePrice(req.getSalePrice());
        car.setAccidentHistoryCount(req.getAccidentHistoryCount() != null ? req.getAccidentHistoryCount() : 0);
        car.setHasFloodDamage(req.getHasFloodDamage() != null ? req.getHasFloodDamage() : false);
        car.setInspectionNotes(req.getInspectionNotes());
        car.setStatus(Car.CarStatus.AVAILABLE);
        car.setCreatedAt(OffsetDateTime.now());
        car.setUpdatedAt(OffsetDateTime.now());

        Car saved = carRepository.save(car);

        // Create packages if provided, otherwise create default three-tier packages
        if (req.getPackages() != null && !req.getPackages().isEmpty()) {
            req.getPackages().forEach(pc -> createPackageFromConfig(saved, pc));
        } else {
            createDefaultPackages(saved);
        }

        return toDto(saved);
    }

    private void createPackageFromConfig(Car car, CreateVehicleRequest.PackageConfig pc) {
        InsurancePackage pkg = new InsurancePackage();
        pkg.setCar(car);
        pkg.setTier(PackageTier.valueOf(pc.getTier().toUpperCase()));
        pkg.setPremiumPrice(pc.getPremiumPrice() != null ? pc.getPremiumPrice() : BigDecimal.ZERO);
        pkg.setCoverageLimit(pc.getCoverageLimit() != null ? pc.getCoverageLimit() : BigDecimal.ZERO);
        pkg.setHasReturnPolicyBenefit(pc.getHasReturnPolicyBenefit() != null ? pc.getHasReturnPolicyBenefit() : false);
        pkg.setAllowedReturnDays(pc.getAllowedReturnDays() != null ? pc.getAllowedReturnDays() : 0);
        pkg.setAllowedReturnMaxKm(pc.getAllowedReturnMaxKm() != null ? pc.getAllowedReturnMaxKm() : 0);
        pkg.setIsActive(pc.getIsActive() != null ? pc.getIsActive() : true);
        pkg.setCreatedAt(OffsetDateTime.now());
        packageRepository.save(pkg);
    }

    private void createDefaultPackages(Car car) {
        String riskLevel = deriveRiskLevel(car);

        // BASIC – always available
        InsurancePackage basic = new InsurancePackage();
        basic.setCar(car);
        basic.setTier(PackageTier.BASIC);
        basic.setPremiumPrice(new BigDecimal("89.00"));
        basic.setCoverageLimit(new BigDecimal("50000.00"));
        basic.setHasReturnPolicyBenefit(false);
        basic.setAllowedReturnDays(0);
        basic.setAllowedReturnMaxKm(0);
        basic.setIsActive(true);
        basic.setCreatedAt(OffsetDateTime.now());
        packageRepository.save(basic);

        // COMPREHENSIVE – always available
        InsurancePackage comp = new InsurancePackage();
        comp.setCar(car);
        comp.setTier(PackageTier.COMPREHENSIVE);
        comp.setPremiumPrice(new BigDecimal("149.00"));
        comp.setCoverageLimit(new BigDecimal("150000.00"));
        comp.setHasReturnPolicyBenefit(false);
        comp.setAllowedReturnDays(0);
        comp.setAllowedReturnMaxKm(0);
        comp.setIsActive(true);
        comp.setCreatedAt(OffsetDateTime.now());
        packageRepository.save(comp);

        // PREMIUM – disabled for high-risk vehicles
        InsurancePackage premium = new InsurancePackage();
        premium.setCar(car);
        premium.setTier(PackageTier.PREMIUM);
        boolean highRisk = "HIGH".equals(riskLevel);
        premium.setPremiumPrice(highRisk ? BigDecimal.ZERO : new BigDecimal("199.00"));
        premium.setCoverageLimit(highRisk ? BigDecimal.ZERO : new BigDecimal("300000.00"));
        premium.setHasReturnPolicyBenefit(!highRisk);
        premium.setAllowedReturnDays(highRisk ? 0 : 7);
        premium.setAllowedReturnMaxKm(highRisk ? 0 : 500);
        premium.setIsActive(!highRisk);
        premium.setCreatedAt(OffsetDateTime.now());
        packageRepository.save(premium);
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
