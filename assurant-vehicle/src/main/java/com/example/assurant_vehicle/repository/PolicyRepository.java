package com.example.assurant_vehicle.repository;

import com.example.assurant_vehicle.entity.Policy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PolicyRepository extends JpaRepository<Policy, Long> {

    /** All policies owned by a specific user (logical reference, not FK) */
    List<Policy> findByUserId(Integer userId);
}
