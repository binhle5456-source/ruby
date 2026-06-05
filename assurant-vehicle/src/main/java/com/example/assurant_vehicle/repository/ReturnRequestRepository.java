package com.example.assurant_vehicle.repository;

import com.example.assurant_vehicle.entity.ReturnRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReturnRequestRepository extends JpaRepository<ReturnRequest, Long> {

    /** Filter by status */
    List<ReturnRequest> findByStatus(ReturnRequest.ReturnStatus status);

    /** Count of PENDING requests */
    long countByStatus(ReturnRequest.ReturnStatus status);

    /** Count of APPROVED requests in the current calendar month */
    @Query("""
        SELECT COUNT(r) FROM ReturnRequest r
        WHERE r.status = 'APPROVED'
          AND FUNCTION('DATE_TRUNC', 'month', r.updatedAt) = FUNCTION('DATE_TRUNC', 'month', CURRENT_TIMESTAMP)
        """)
    long countApprovedThisMonth();

    /** Total refund value = SUM(policy.totalAmountPaid) for APPROVED requests this month */
    @Query("""
        SELECT COALESCE(SUM(r.policy.totalAmountPaid), 0) FROM ReturnRequest r
        WHERE r.status = 'APPROVED'
          AND FUNCTION('DATE_TRUNC', 'month', r.updatedAt) = FUNCTION('DATE_TRUNC', 'month', CURRENT_TIMESTAMP)
        """)
    java.math.BigDecimal sumApprovedRefundValueThisMonth();
}
