package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.ReturnRequestDto;
import com.example.assurant_vehicle.dto.QueueStatsDto;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.entity.Policy;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.repository.ReturnRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

/**
 * Service for main.return_requests.
 * Reads real data, computes derived fields (urgency score, days elapsed,
 * odometer audit, refund calculation) and maps to DTOs.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReturnRequestService {

    private final ReturnRequestRepository returnRequestRepository;

    // ── RESTOCKING_FEE_PERCENT: 3% of vehicle price ──────────────────────────
    private static final BigDecimal RESTOCKING_RATE = new BigDecimal("0.03");
    // ── TAX_RATE: 10% for pro-rata insurance refund estimation ───────────────
    private static final BigDecimal TAX_RATE = new BigDecimal("0.10");

    public List<ReturnRequestDto> listAll() {
        return returnRequestRepository.findAll().stream().map(this::toDto).toList();
    }

    public List<ReturnRequestDto> listByStatus(ReturnRequest.ReturnStatus status) {
        return returnRequestRepository.findByStatus(status).stream().map(this::toDto).toList();
    }

    public Optional<ReturnRequestDto> findById(Long id) {
        return returnRequestRepository.findById(id).map(this::toDto);
    }

    public QueueStatsDto getStats() {
        long pending = returnRequestRepository.countByStatus(ReturnRequest.ReturnStatus.PENDING);
        long approvedThisMonth = returnRequestRepository.countApprovedThisMonth();
        BigDecimal refundValue = returnRequestRepository.sumApprovedRefundValueThisMonth();
        if (refundValue == null) refundValue = BigDecimal.ZERO;

        // Urgent = PENDING requests older than 3 days (urgency ≥ 8)
        long urgent = returnRequestRepository.findByStatus(ReturnRequest.ReturnStatus.PENDING).stream()
                .filter(r -> daysElapsed(r.getCreatedAt()) >= 3)
                .count();

        return QueueStatsDto.builder()
                .pendingReviews((int) pending)
                .urgentExpiringSoon((int) urgent)
                .totalRefundsThisMonth((int) approvedThisMonth)
                .totalRefundValueThisMonth(refundValue.intValue())
                .build();
    }

    // ── Entity → DTO mapper ──────────────────────────────────────────────────

    private ReturnRequestDto toDto(ReturnRequest rr) {
        Policy policy     = rr.getPolicy();
        Car    car        = policy != null ? policy.getCar() : null;
        InsurancePackage pkg = policy != null ? policy.getInsurancePackage() : null;

        int intakeOdometer = car != null && car.getOdometerReading() != null ? car.getOdometerReading() : 0;
        int returnOdometer = rr.getReturnOdometerReading() != null ? rr.getReturnOdometerReading() : 0;
        int kmDriven       = Math.max(0, returnOdometer - intakeOdometer);
        int limitKm        = pkg != null && pkg.getAllowedReturnMaxKm() != null ? pkg.getAllowedReturnMaxKm() : 500;
        boolean withinLimit = kmDriven <= limitKm;

        int daysElapsed = daysElapsed(rr.getCreatedAt());
        int urgencyScore = computeUrgency(daysElapsed, withinLimit, rr.getStatus());

        BigDecimal vehicleCost   = car != null && car.getBasePrice() != null ? car.getBasePrice() : BigDecimal.ZERO;
        BigDecimal restocking    = vehicleCost.multiply(RESTOCKING_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal insuranceRefund = pkg != null && pkg.getPremiumPrice() != null ? pkg.getPremiumPrice() : BigDecimal.ZERO;
        BigDecimal totalRefund   = vehicleCost.subtract(restocking).add(insuranceRefund);

        String carLabel = car != null
                ? car.getManufactureYear() + " " + car.getMake() + " " + car.getModel()
                : "";

        return ReturnRequestDto.builder()
                .id(String.valueOf(rr.getRequestId()))
                .policyId(policy != null ? String.valueOf(policy.getPolicyId()) : null)
                .userId(policy != null ? String.valueOf(policy.getUserId()) : null)
                .vehicleVin(car != null ? car.getVin() : null)
                .vehicleLabel(carLabel)
                .comments(rr.getCustomerReason())
                .returnOdometer(returnOdometer)
                .status(rr.getStatus().name())
                .urgencyScore(urgencyScore)
                .daysElapsed(daysElapsed)
                .submittedAt(rr.getCreatedAt() != null ? rr.getCreatedAt().toString() : null)
                .adminNotes(rr.getAdminNotes())
                .resolvedAt(rr.getProcessedAt() != null ? rr.getProcessedAt().toString() : null)
                .photoUrls(rr.getPhotoUrls())
                .odometerAudit(ReturnRequestDto.OdometerAudit.builder()
                        .intakeOdometer(intakeOdometer)
                        .returnOdometer(returnOdometer)
                        .kilometersDriven(kmDriven)
                        .withinLimit(withinLimit)
                        .limitKm(limitKm)
                        .build())
                .refundCalculation(ReturnRequestDto.RefundCalculation.builder()
                        .vehicleCost(vehicleCost.intValue())
                        .restockingFee(restocking.intValue())
                        .proRataInsuranceRefund(insuranceRefund.intValue())
                        .totalRefund(totalRefund.intValue())
                        .build())
                .build();
    }

    private int daysElapsed(OffsetDateTime createdAt) {
        if (createdAt == null) return 0;
        return (int) ChronoUnit.DAYS.between(createdAt.toLocalDate(), OffsetDateTime.now().toLocalDate());
    }

    /**
     * Urgency scoring:
     *   Base score: 5
     *   +3 if daysElapsed >= 5 (overdue)
     *   +2 if daysElapsed >= 3
     *   +1 if odometer limit exceeded
     *   -2 if already resolved (APPROVED/REJECTED)
     */
    private int computeUrgency(int days, boolean withinLimit, ReturnRequest.ReturnStatus status) {
        if (status != ReturnRequest.ReturnStatus.PENDING) return 2;
        int score = 5;
        if (days >= 5) score += 3;
        else if (days >= 3) score += 2;
        if (!withinLimit) score += 1;
        return Math.min(score, 10);
    }
}
