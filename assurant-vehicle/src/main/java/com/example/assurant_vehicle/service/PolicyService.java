package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.PolicyDto;
import com.example.assurant_vehicle.entity.Policy;
import com.example.assurant_vehicle.repository.PolicyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Service for main.policies.
 * Reads real data from the database and maps to DTOs.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PolicyService {

    private final PolicyRepository policyRepository;

    public List<PolicyDto> listAll() {
        return policyRepository.findAll().stream().map(this::toDto).toList();
    }

    public List<PolicyDto> listByUserId(Integer userId) {
        return policyRepository.findByUserId(userId).stream().map(this::toDto).toList();
    }

    public Optional<PolicyDto> findById(Long id) {
        return policyRepository.findById(id).map(this::toDto);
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
