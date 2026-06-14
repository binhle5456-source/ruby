package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.CreatePolicyRequest;
import com.example.assurant_vehicle.dto.PolicyDto;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.entity.Policy;
import com.example.assurant_vehicle.repository.CarRepository;
import com.example.assurant_vehicle.repository.InsurancePackageRepository;
import com.example.assurant_vehicle.repository.PolicyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Service for main.policies.
 * Reads real data from the database and maps to DTOs.
 * Also handles real policy creation (checkout flow).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PolicyService {

    private final PolicyRepository policyRepository;
    private final CarRepository carRepository;
    private final InsurancePackageRepository packageRepository;

    public List<PolicyDto> listAll() {
        return policyRepository.findAll().stream().map(this::toDto).toList();
    }

    public List<PolicyDto> listByUserId(Integer userId) {
        return policyRepository.findByUserId(userId).stream().map(this::toDto).toList();
    }

    public Optional<PolicyDto> findById(Long id) {
        return policyRepository.findById(id).map(this::toDto);
    }

    /**
     * Creates a new policy for a customer checkout.
     * Validates that the car and insurance package exist, then persists the policy.
     * Also marks the car as SOLD.
     */
    @Transactional
    public PolicyDto createPolicy(CreatePolicyRequest req) {
        Car car = carRepository.findById(req.getCarId())
                .orElseThrow(() -> new IllegalArgumentException("Car not found: " + req.getCarId()));

        InsurancePackage pkg = packageRepository.findById(req.getPackageId())
                .orElseThrow(() -> new IllegalArgumentException("Insurance package not found: " + req.getPackageId()));

        // Generate a unique policy number
        String policyNumber = "POL-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        OffsetDateTime now = OffsetDateTime.now();

        Policy policy = new Policy();
        policy.setPolicyNumber(policyNumber);
        policy.setUserId(req.getUserId());
        policy.setCar(car);
        policy.setInsurancePackage(pkg);
        policy.setTotalAmountPaid(req.getTotalAmountPaid());
        policy.setCoverageStartDate(now);
        policy.setCoverageEndDate(now.plusYears(1));
        policy.setStatus(Policy.PolicyStatus.ACTIVE);
        policy.setCreatedAt(now);
        policy.setUpdatedAt(now);

        Policy saved = policyRepository.save(policy);

        // Mark car as SOLD
        car.setStatus(Car.CarStatus.SOLD);
        car.setUpdatedAt(now);
        carRepository.save(car);

        return toDto(saved);
    }

    private PolicyDto toDto(Policy p) {
        return PolicyDto.builder()
                .policyId(p.getPolicyId())
                .policyNumber(p.getPolicyNumber())
                .userId(p.getUserId())
                .carId(p.getCar() != null ? p.getCar().getCarId() : null)
                .packageId(p.getInsurancePackage() != null ? p.getInsurancePackage().getPackageId() : null)
                .totalAmountPaid(p.getTotalAmountPaid() != null ? p.getTotalAmountPaid().toPlainString() : "0.00")
                .coverageStartDate(p.getCoverageStartDate() != null ? p.getCoverageStartDate().toString() : null)
                .coverageEndDate(p.getCoverageEndDate() != null ? p.getCoverageEndDate().toString() : null)
                .status(p.getStatus() != null ? p.getStatus().name() : "ACTIVE")
                .createdAt(p.getCreatedAt() != null ? p.getCreatedAt().toString() : null)
                .updatedAt(p.getUpdatedAt() != null ? p.getUpdatedAt().toString() : null)
                .build();
    }
}

