package com.example.assurant_vehicle.controller;

import com.example.assurant_vehicle.dto.ApiResponse;
import com.example.assurant_vehicle.dto.InsurancePackageDto;
import com.example.assurant_vehicle.dto.VehicleDto;
import com.example.assurant_vehicle.service.VehicleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for main.cars and main.insurance_packages.
 * GET operations read real data via VehicleService (JPA + PostgreSQL main schema).
 * POST/PUT operations are mocked — real persistence will be added later.
 */
@RestController
@RequestMapping("/api/v1/vehicles")
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    // ── GET /api/v1/vehicles ───────────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<ApiResponse<List<VehicleDto>>> listVehicles() {
        return ResponseEntity.ok(ApiResponse.ok(vehicleService.listAll()));
    }

    // ── GET /api/v1/vehicles/{id} ──────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleDto>> getVehicle(@PathVariable Long id) {
        return vehicleService.findById(id)
                .map(dto -> ResponseEntity.ok(ApiResponse.ok(dto)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── GET /api/v1/vehicles/{id}/packages ────────────────────────────────────
    @GetMapping("/{id}/packages")
    public ResponseEntity<ApiResponse<List<InsurancePackageDto>>> getPackages(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(vehicleService.listPackagesForCar(id)));
    }

    // ── POST /api/v1/vehicles — mock ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<Map<String, Object>> createVehicle(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(201).body(Map.of(
                "message", "Vehicle created (mock — real persistence pending)",
                "data", body
        ));
    }

    // ── PUT /api/v1/vehicles/{id} — mock ─────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateVehicle(@PathVariable Long id,
                                                              @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(Map.of(
                "message", "Vehicle updated (mock — real persistence pending)",
                "data", Map.of("car_id", id, "updated", true)
        ));
    }
}
