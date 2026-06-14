package com.example.assurant_vehicle.repository;

import com.example.assurant_vehicle.entity.OutboxMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OutboxMessageRepository extends JpaRepository<OutboxMessage, Long> {

    /**
     * Fetches the next batch of messages the relay should dispatch.
     * Ordered by created_at ascending (FIFO delivery order).
     * The partial index idx_main_outbox_pending in da.sql makes this query fast
     * even as the table accumulates historical SENT/FAILED rows.
     */
    List<OutboxMessage> findTop50ByStatusOrderByCreatedAtAsc(OutboxMessage.OutboxStatus status);
}
