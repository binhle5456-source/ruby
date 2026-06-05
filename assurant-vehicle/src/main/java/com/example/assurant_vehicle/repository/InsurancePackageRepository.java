package com.example.assurant_vehicle.repository;

import com.example.assurant_vehicle.entity.InsurancePackage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InsurancePackageRepository extends JpaRepository<InsurancePackage, Long> {

    /** All packages for a given car */
    List<InsurancePackage> findByCarCarId(Long carId);
}
