package com.example.assurant_vehicle.service;

import com.example.assurant_vehicle.dto.CreateReturnRequestRequest;
import com.example.assurant_vehicle.dto.ReturnRequestDto;
import com.example.assurant_vehicle.dto.QueueStatsDto;
import com.example.assurant_vehicle.entity.Car;
import com.example.assurant_vehicle.entity.InsurancePackage;
import com.example.assurant_vehicle.entity.Policy;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.repository.CarRepository;
import com.example.assurant_vehicle.repository.PolicyRepository;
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
 * Also handles real creation and decision recording.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReturnRequestService {

    private final ReturnRequestRepository returnRequestRepository;
    private final PolicyRepository policyRepository;
    private final CarRepository carRepository;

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

        // Urgent = PENDING requests older than 3 days (urgency >= 8)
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

    /**
     * Creates a new return request from a customer submission.
     * Validates the policy exists, then persists the request and marks the car as PENDING_RETURN.
     */
    @Transactional
    public ReturnRequestDto createReturnRequest(CreateReturnRequestRequest req) {
        Policy policy = policyRepository.findById(req.getPolicyId())
                .orElseThrow(() -> new IllegalArgumentException("Policy not found: " + req.getPolicyId()));

        if (policy.getStatus() != Policy.PolicyStatus.ACTIVE) {
            throw new IllegalStateException("Policy is not active — status: " + policy.getStatus());
        }

        OffsetDateTime now = OffsetDateTime.now();

        ReturnRequest rr = new ReturnRequest();
        rr.setPolicy(policy);
        rr.setCustomerReason(req.getCustomerReason());
        rr.setReturnOdometerReading(req.getReturnOdometer());
        rr.setPhotoUrls(req.getPhotoUrls());
        rr.setStatus(ReturnRequest.ReturnStatus.PENDING);
        rr.setCreatedAt(now);
        rr.setUpdatedAt(now);

        ReturnRequest saved = returnRequestRepository.save(rr);

        // Mark car as PENDING_RETURN
        Car car = policy.getCar();
        if (car != null) {
            car.setStatus(Car.CarStatus.PENDING_RETURN);
            car.setUpdatedAt(now);
            carRepository.save(car);
        }

        return toDto(saved);
    }

    /**
     * Records an admin decision (APPROVED or REJECTED) on a return request.
     * On APPROVED: terminates the policy and marks the car as RETURNED.
     * On REJECTED: reverts the car to SOLD status.
     */
    @Transactional
    public ReturnRequestDto recordDecision(Long requestId, String status, String adminNotes) {
        ReturnRequest rr = returnRequestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Return request not found: " + requestId));

        ReturnRequest.ReturnStatus newStatus;
        try {
            newStatus = ReturnRequest.ReturnStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid status: " + status);
        }

        OffsetDateTime now = OffsetDateTime.now();
        rr.setStatus(newStatus);
        rr.setAdminNotes(adminNotes);
        rr.setProcessedAt(now);
        rr.setUpdatedAt(now);

        ReturnRequest saved = returnRequestRepository.save(rr);

        Policy policy = rr.getPolicy();
        Car car = policy != null ? policy.getCar() : null;

        if (newStatus == ReturnRequest.ReturnStatus.APPROVED) {
            // Terminate the policy
            if (policy != null) {
                policy.setStatus(Policy.PolicyStatus.TERMINATED_BY_RETURN);
                policy.setUpdatedAt(now);
                policyRepository.save(policy);
            }
            // Mark car as RETURNED
            if (car != null) {
                car.setStatus(Car.CarStatus.RETURNED);
                car.setUpdatedAt(now);
                carRepository.save(car);
            }
        } else if (newStatus == ReturnRequest.ReturnStatus.REJECTED) {
            // Revert car to SOLD status
            if (car != null) {
                car.setStatus(Car.CarStatus.SOLD);
                car.setUpdatedAt(now);
                carRepository.save(car);
            }
        }

        return toDto(saved);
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
